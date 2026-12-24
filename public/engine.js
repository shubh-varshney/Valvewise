/* Valvewise rules engine. No AI here: the same diagram and failure always give the same result.
   Graph:  { name, nodes:[{id,type,label,x,y,...flags}], edges:[{from,to,role}] }
   Event:  { i, node, param, dir, kind, cause }   cause = index of the event that led to it */
(function (root) {
  'use strict';
  const TYPES = ['source', 'sink', 'valve', 'pump', 'exchanger', 'vessel', 'relief', 'indicator', 'alarm', 'trip'];
  const ROLES = ['process', 'cooling', 'heating', 'relief', 'signal'];
  const PARAMS = ['temp', 'pressure', 'level', 'flow'];
  const INLINE = ['valve', 'pump', 'exchanger'];
  const INSTRUMENTS = ['indicator', 'alarm', 'trip'];
  const FAILURES = { valve: ['shut', 'open'], pump: ['stop'], source: ['lost'], exchanger: ['blocked'] };

  /* Make any outside data (AI output, loaded file) safe and well formed. */
  function normalise(raw) {
    const g = { name: String((raw && raw.name) || 'Untitled').slice(0, 80), nodes: [], edges: [] };
    const seen = new Set();
    const num = (v, max, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.min(max, Math.max(0, +v)) : d);
    const real = v => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1e5, Math.max(-1e3, v)) : null);
    for (const n of (raw && Array.isArray(raw.nodes) ? raw.nodes : []).slice(0, 200)) {
      if (!n || typeof n !== 'object') continue;
      const id = String(n.id || '').trim().slice(0, 24);
      if (!id || seen.has(id) || !TYPES.includes(n.type)) continue;
      seen.add(id);
      const o = { id, type: n.type, label: String(n.label || '').slice(0, 40), x: num(n.x, 1000, 500), y: num(n.y, 640, 320) };
      if (n.type === 'vessel') {
        o.exothermic = n.exothermic === true;
        const ops = {};   // operating limits: { temp: [normal, limit], ... }
        for (const p of ['temp', 'pressure', 'level']) {
          const v = n.ops && n.ops[p], w = Array.isArray(v) ? [real(v[0]), real(v[1])] : [null, null];
          if (w[0] !== null || w[1] !== null) ops[p] = w;
        }
        if (Object.keys(ops).length) o.ops = ops;
      }
      if (INSTRUMENTS.includes(n.type)) {
        o.param = PARAMS.includes(n.param) ? n.param : 'temp';
        o.limit = n.limit === 'low' ? 'low' : 'high';
      }
      if ((n.type === 'relief' || INSTRUMENTS.includes(n.type)) && real(n.set) !== null) o.set = real(n.set);
      if (n.off === true && (n.type === 'relief' || INSTRUMENTS.includes(n.type))) o.off = true;   // out of service
      if (Number.isFinite(n.confidence)) o.confidence = Math.min(1, Math.max(0, n.confidence));
      g.nodes.push(o);
    }
    /* A link to an instrument is always a signal, and a link to a relief valve is always relief. */
    const type = new Map(g.nodes.map(n => [n.id, n.type])), dup = new Set();
    for (const e of (raw && Array.isArray(raw.edges) ? raw.edges : []).slice(0, 400)) {
      if (!e || e.from === e.to || !seen.has(e.from) || !seen.has(e.to)) continue;
      const ends = [type.get(e.from), type.get(e.to)];
      const role = ends.some(k => INSTRUMENTS.includes(k)) ? 'signal' : ends.includes('relief') ? 'relief' : ROLES.includes(e.role) ? e.role : 'process';
      const k = JSON.stringify([e.from, e.to, role]);
      if (dup.has(k)) continue;
      dup.add(k);
      g.edges.push({ from: e.from, to: e.to, role });
    }
    return g;
  }

  /* Things the engineer should look at before confirming. */
  function check(g) {
    const out = [];
    for (const n of g.nodes) {
      const links = g.edges.filter(e => e.from === n.id || e.to === n.id);
      if (!links.length) out.push({ node: n.id, code: 'unconnected' });
      if (n.type === 'vessel' && !g.edges.some(e => e.from === n.id && e.role === 'relief')) out.push({ node: n.id, code: 'norelief' });
      if (n.confidence !== undefined && n.confidence < 0.7) out.push({ node: n.id, code: 'unsure' });
      if (['relief', 'trip', 'alarm'].includes(n.type)) {   // set points against the vessel's operating limits
        const param = n.type === 'relief' ? 'pressure' : n.param, low = n.type !== 'relief' && n.limit === 'low';
        for (const e of links) {
          const v = g.nodes.find(x => x.id === (e.from === n.id ? e.to : e.from)), o = v && v.ops && v.ops[param];
          if (!o || o[0] === null || o[1] === null) continue;
          if (n.set === undefined) out.push({ node: n.id, code: 'noset' });
          else if (low ? n.set >= o[0] : n.set <= o[0] || n.set > o[1]) out.push({ node: n.id, code: 'setpoint' });
        }
      }
    }
    return out;
  }

  function trace(g, nodeId, mode) {
    const by = new Map(g.nodes.map(n => [n.id, n]));
    const start = by.get(nodeId);
    if (!start || !(FAILURES[start.type] || []).includes(mode)) throw new Error('Unknown failure: ' + nodeId + ' ' + mode);
    const out = (id, role) => g.edges.filter(e => e.from === id && e.role !== 'signal' && (!role || e.role === role));
    const inn = (id, role) => g.edges.filter(e => e.to === id && e.role !== 'signal' && (!role || e.role === role));
    const events = [], seen = new Set(), queue = [], later = [];

    const add = (node, param, dir, kind, cause, travel, role) => {
      const key = node + '|' + param;            // the first effect on a parameter wins
      if (seen.has(key)) return;
      seen.add(key);
      const ev = { i: events.length, node, param, dir, kind, cause };
      if (role) ev.role = role;
      events.push(ev);
      queue.push({ ev, travel });
    };

    add(nodeId, 'flow', mode === 'open' ? 'high' : 'low', 'fail-' + mode, null, 'both');

    while (queue.length || later.length) {
      if (!queue.length) { add(...later.shift()); continue; }   // side effects come after the main path
      const { ev, travel } = queue.shift();
      const n = by.get(ev.node), i = ev.i;

      if (ev.param === 'flow') {
        if (travel !== 'up') for (const e of out(n.id)) {
          const t = by.get(e.to);
          if (INLINE.includes(t.type)) {
            if (t.type === 'exchanger' && (e.role === 'cooling' || e.role === 'heating')) {
              const hot = (e.role === 'cooling') === (ev.dir === 'low');
              add(t.id, 'temp', hot ? 'high' : 'low', 'duty', i, 'down', e.role);
            } else add(t.id, 'flow', ev.dir, 'flow', i, 'down', e.role);
          } else if (t.type === 'vessel') {
            if (e.role === 'process') add(t.id, 'level', ev.dir, 'inflow', i, 'down');
            else if (e.role === 'cooling') add(t.id, 'temp', ev.dir === 'low' ? 'high' : 'low', 'cooling', i, 'down');
            else if (e.role === 'heating') add(t.id, 'temp', ev.dir, 'heating', i, 'down');
          }
        }
        if (travel !== 'down') for (const e of inn(n.id, 'process')) {
          const s = by.get(e.from);
          if (s.type === 'vessel') add(s.id, 'level', ev.dir === 'low' ? 'high' : 'low', 'outflow', i, 'none');
          else if (s.type === 'pump') {
            if (ev.dir === 'low') { add(s.id, 'pressure', 'high', 'deadhead', i, 'none'); add(s.id, 'flow', 'low', 'backup', i, 'up'); }
            else add(s.id, 'flow', 'high', 'backup', i, 'up');
          } else if (INLINE.includes(s.type)) add(s.id, 'flow', ev.dir, 'backup', i, 'up');
        }
      }

      if (ev.param === 'temp') {
        if (n.type === 'vessel') add(n.id, 'pressure', ev.dir, 'thermal', i, 'none');
        for (const e of out(n.id, 'process')) {
          const t = by.get(e.to);
          if (INLINE.includes(t.type) || t.type === 'vessel') later.push([t.id, 'temp', ev.dir, 'carry', i, 'down']);
        }
      }

      if (ev.param === 'pressure' && ev.dir === 'high' && n.type === 'vessel')
        for (const e of out(n.id, 'relief')) if (!by.get(e.to).off) add(e.to, 'lift', 'high', 'lift', i, 'none');

      if (ev.param === 'level' && n.type === 'vessel') {
        if (ev.dir === 'high') add(n.id, 'pressure', 'high', 'overfill', i, 'none');
        else for (const e of out(n.id, 'process')) {
          const t = by.get(e.to);
          if (t.type === 'pump') add(t.id, 'dry', 'low', 'dry', i, 'none');
          if (INLINE.includes(t.type)) add(t.id, 'flow', 'low', 'starve', i, 'down');
        }
      }
    }

    /* Safeguards: instruments wired to the part, and the relief path. */
    for (const ev of events) {
      const lim = ev.param === 'dry' ? ['flow', 'low'] : [ev.param, ev.dir];
      ev.safeguards = g.edges.filter(e => e.role === 'signal' && (e.from === ev.node || e.to === ev.node))
        .map(e => by.get(e.from === ev.node ? e.to : e.from))
        .filter(k => INSTRUMENTS.includes(k.type) && !k.off && k.param === lim[0] && (k.type === 'indicator' || k.limit === lim[1]))
        .map(k => ({ id: k.id, type: k.type }));
      if (ev.param === 'pressure' && ev.dir === 'high')
        for (const e of out(ev.node, 'relief')) if (!by.get(e.to).off) ev.safeguards.push({ id: e.to, type: 'relief' });
      ev.hazard = isHazard(ev, by.get(ev.node));
      const parent = ev.cause === null ? null : events[ev.cause];
      ev.trip = ev.safeguards.some(s => s.type === 'trip') || !!(parent && parent.trip);
      const above = parent && parent.gapSeen;
      ev.gap = ev.hazard && !ev.trip && !above;   // report the earliest unprotected hazard on each path
      ev.gapSeen = above || ev.gap;
    }
    events.forEach(ev => { delete ev.gapSeen; });
    return { node: nodeId, mode, events };
  }

  function isHazard(ev, n) {
    if (ev.param === 'dry') return true;
    if (ev.param === 'pressure') return ev.dir === 'high';
    if (n.type !== 'vessel') return false;
    if (ev.param === 'temp') return ev.dir === 'high' && !!n.exothermic;   // others count once pressure rises
    return ev.param === 'level' && ev.dir === 'high';
  }

  const path = (events, i) => { const p = []; for (let e = events[i]; e; e = e.cause === null ? null : events[e.cause]) p.unshift(e); return p; };

  /* Every failure of every part. One row per hazard; failures with no hazard still get a row. */
  function study(g) {
    const rows = [];
    for (const n of g.nodes) for (const mode of FAILURES[n.type] || []) {
      const { events } = trace(g, n.id, mode);
      const hz = events.filter(e => e.hazard);
      for (const e of hz.length ? hz : [events[events.length - 1]])
        rows.push({ node: n.id, mode, event: e, path: path(events, e.i), status: !e.hazard ? 'none' : e.trip ? 'trip' : 'gap' });
    }
    return rows;
  }

  /* HAZOP wording: guide word + parameter. */
  function deviation(ev) {
    if (ev.param === 'dry') return { word: 'no', param: 'flow' };
    return { word: ev.param === 'flow' && ev.dir === 'low' ? 'no' : ev.dir === 'high' ? 'more' : 'less', param: ev.param };
  }
  const key = r => [r.node, r.mode, r.event.node, r.event.param].join('|');
  /* A rating or action belongs to one path and its safeguards. If either changes, the rating must be redone. */
  const signature = r => r.path.map(e => e.node + '.' + e.param + '.' + e.dir + ':' + e.safeguards.map(s => s.type + s.id).sort().join(',')).join('>');
  /* Example 5 x 5 matrix. */
  const risk = (s, l) => { const v = s * l; return v >= 15 ? 'very' : v >= 10 ? 'high' : v >= 5 ? 'medium' : 'low'; };

  /* Layers that stand between a cause and a hazard: every safeguard on the path. */
  const layersOf = r => { const m = new Map(); for (const e of r.path) for (const k of e.safeguards) m.set(k.id, k); return [...m.values()]; };
  /* Simple LOPA in powers of ten. f: cause once in 10^f years. c: a layer fails once in 10^c demands. t: target once in 10^t years.
     Returns null until every value is chosen. SIL bands use the low-demand risk reduction ranges: SIL 1 up to 100, SIL 2 up to 1,000, SIL 3 up to 10,000. */
  function lopa(v, layers) {
    const act = layers.filter(k => k.type !== 'indicator');
    if (!Number.isInteger(v.f) || !Number.isInteger(v.t) || act.some(k => !Number.isInteger(v.c[k.id]))) return null;
    const total = act.reduce((a, k) => a + v.c[k.id], v.f), short = Math.max(0, v.t - total);
    return { total, short, sil: short === 0 ? 0 : short <= 2 ? 1 : short === 3 ? 2 : short === 4 ? 3 : 4 };
  }

  const api = { layersOf, lopa, deviation, key, signature, risk, TYPES, ROLES, PARAMS, FAILURES, INSTRUMENTS, normalise, check, trace, study, path };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
