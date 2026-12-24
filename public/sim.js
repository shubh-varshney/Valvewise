/* Plant builder: simulation and review. No AI here.
   A teaching model: mixed vessels, water-like liquid, one heat-releasing reaction, simple flow limits.
   It is not a design tool. Times are in seconds, flows in m3/h, temperatures in deg C, pressures in bar gauge.

   Plant: { nodes: [{ id, kind, x, y, v: { settings } }], edges: [{ from, to }] } */
(function (root) {
  'use strict';
  /* kind -> [part type used by the rules engine, default settings] */
  const KINDS = {
    feed: ['source', { rate: 10, temp: 25 }], cool: ['source', { rate: 30, temp: 20 }], hot: ['source', { rate: 10, temp: 95 }],
    valve: ['valve', { open: 50, size: 20, auto: 0 }], pump: ['pump', { rate: 10, auto: 0 }], cooler: ['exchanger', { ua: 15 }],
    reactor: ['vessel', { vol: 10, level: 60, temp: 80, tmax: 120, pmax: 4, ua: 20, heat: 110 }], tank: ['vessel', { vol: 20, level: 50, temp: 25, tmax: 60, pmax: 3, ua: 10, heat: 0 }],
    relief: ['relief', { set: 3.5 }], indicator: ['indicator', { param: 'temp' }], alarm: ['alarm', { param: 'temp', limit: 'high', set: 95 }], trip: ['trip', { param: 'temp', limit: 'high', set: 100 }],
    out: ['sink', {}], flare: ['sink', {}]
  };
  const RANGE = { rate: [0, 60], open: [0, 100], size: [1, 60], ua: [0, 80], vol: [1, 100], level: [5, 90], tmax: [20, 300], pmax: [0.5, 20], heat: [0, 250], set: [0, 300], temp: [0, 200], auto: [0, 1] };
  const PARAMS = ['temp', 'pressure', 'level', 'flow'], INLINE = ['valve', 'pump', 'exchanger'], TOOLS = ['indicator', 'alarm', 'trip'];
  const type = n => KINDS[n.kind][0];
  const HEAT = 1.16;        // kW per K for 1 m3/h of water
  const FULL = 95;          // % level treated as overfilled

  function normalise(raw) {
    const g = { name: String((raw && raw.name) || '').slice(0, 80), nodes: [], edges: [] }, ids = new Map(), dup = new Set();
    for (const n of (raw && Array.isArray(raw.nodes) ? raw.nodes : []).slice(0, 60)) {
      if (!n || typeof n !== 'object' || !Object.hasOwn(KINDS, n.kind)) continue;
      const id = String(n.id || '').trim().slice(0, 24); if (!id || ids.has(id)) continue;
      const v = {}, pos = (x, m, d) => (Number.isFinite(x) ? Math.min(m, Math.max(30, x)) : d);
      for (const [k, d] of Object.entries(KINDS[n.kind][1])) {
        const x = n.v && n.v[k];
        if (k === 'param') v[k] = PARAMS.includes(x) ? x : d;
        else if (k === 'limit') v[k] = x === 'low' ? 'low' : 'high';
        else v[k] = typeof x === 'number' && Number.isFinite(x) ? Math.min(RANGE[k][1], Math.max(RANGE[k][0], x)) : d;
      }
      const o = { id, kind: n.kind, x: pos(n.x, 1070, 500), y: pos(n.y, 640, 300), v }; ids.set(id, o); g.nodes.push(o);
    }
    for (const e of (raw && Array.isArray(raw.edges) ? raw.edges : []).slice(0, 150)) {
      if (!e || !link(ids.get(e.from), ids.get(e.to))) continue;
      const k = JSON.stringify([e.from, e.to]), r = JSON.stringify([e.to, e.from]); if (dup.has(k) || dup.has(r)) continue;
      dup.add(k); g.edges.push({ from: e.from, to: e.to });
    }
    return g;
  }
  /* Can a pipe or signal run from a to b? */
  function link(a, b) {
    if (!a || !b || a === b) return false;
    const s = type(a), t = type(b);
    if (TOOLS.includes(t)) return s === 'vessel' || s === 'pump';
    if (TOOLS.includes(s) || s === 'sink' || t === 'source') return false;
    if (t === 'relief') return s === 'vessel';
    if (s === 'relief') return t === 'sink';
    return true;
  }
  /* What each connection carries. Coolant and hot water keep their role through valves and pumps. */
  function roles(g) {
    const by = new Map(g.nodes.map(n => [n.id, n])), memo = new Map();
    const carries = (id, seen) => {
      const n = by.get(id);
      if (n.kind === 'cool') return 'cooling'; if (n.kind === 'hot') return 'heating';
      if (n.kind !== 'valve' && n.kind !== 'pump') return 'process';
      if (memo.has(id)) return memo.get(id); if (seen.has(id)) return null;
      const into = [...new Set(g.edges.filter(e => e.to === id).map(e => carries(e.from, new Set(seen).add(id))).filter(Boolean))];
      const r = into.length === 1 ? into[0] : 'process'; memo.set(id, r); return r;
    };
    return g.edges.map(e => { const t = by.get(e.to), s = by.get(e.from); return TOOLS.includes(type(t)) ? 'signal' : t.kind === 'relief' || s.kind === 'relief' ? 'relief' : carries(e.from, new Set()); });
  }
  /* The same plant for the rules engine, the worksheet and the report. */
  function toStudy(g, name, normal) {
    const r = roles(g);
    return { name, edges: g.edges.map((e, i) => ({ ...e, role: r[i] })), nodes: g.nodes.map(n => {
      const o = { id: n.id, type: type(n), x: n.x * 0.92, y: n.y, label: '' }, v = n.v, now = normal && normal[n.id], one = x => Math.round(x * 10) / 10;
      if (o.type === 'vessel') { o.exothermic = v.heat > 0; o.ops = { temp: [one(now ? now.temp : v.temp), v.tmax], pressure: [one(now ? now.pressure : 0.2), v.pmax], level: [Math.round(now ? now.level : v.level), FULL] }; }
      if (n.kind === 'relief') o.set = v.set;
      if (TOOLS.includes(n.kind)) { o.param = v.param; o.limit = v.limit || 'high'; if (v.set !== undefined) o.set = v.set; }
      return o;
    }) };
  }

  /* ---- simulation ---- */
  const vapour = T => 10 ** (8.07131 - 1730.63 / (233.426 + Math.min(T, 330))) / 750.06;   // water, bar absolute (Antoine)
  const speed = T => 15 * Math.exp(-7000 * (1 / (T + 273) - 1 / 353)) / 3600;               // reaction rate, 1/s, 15 per hour at 80 C
  const BLANKET = 1.2;                                                                       // nitrogen kept in the vessel, bar absolute

  function plan(g) {
    const by = new Map(g.nodes.map(n => [n.id, n])), r = roles(g), E = g.edges.map((e, i) => ({ i, from: e.from, to: e.to, role: r[i], t: by.get(e.to) }));
    const outs = {}, ins = {}; for (const n of g.nodes) { outs[n.id] = []; ins[n.id] = []; }
    for (const e of E) if (e.role !== 'signal' && e.role !== 'relief') { outs[e.from].push(e); ins[e.to].push(e); }
    for (const e of E) e.end = !INLINE.includes(type(e.t)) || (e.t.kind === 'cooler' && e.role !== 'process');   // pipe ends in a vessel, an outlet or the cooling side of a cooler
    const feeders = g.nodes.filter(n => type(n) === 'source' || type(n) === 'vessel').sort((a, b) => (b.kind === 'cool' || b.kind === 'hot') - (a.kind === 'cool' || a.kind === 'hot'));
    /* Level control: an automatic valve or pump holds the level of the vessel it draws from. */
    const holds = {}, up = (id, seen) => { for (const e of ins[id]) { const n = by.get(e.from); if (type(n) === 'vessel') return n; if (INLINE.includes(type(n)) && !seen.has(n.id)) { const v = up(n.id, seen.add(n.id)); if (v) return v; } } return null; };
    for (const n of g.nodes) if (n.v.auto) { const v = up(n.id, new Set([n.id])); if (v) holds[n.id] = v; }
    const reliefs = {}; for (const e of E) if (e.t.kind === 'relief' && E.some(x => x.from === e.to)) (reliefs[e.from] = reliefs[e.from] || []).push(e.t);
    const tools = E.filter(e => e.role === 'signal').map(e => ({ n: e.t, on: by.get(e.from) }));
    return { g, by, E, outs, ins, holds, feeders, reliefs, tools, vessels: g.nodes.filter(n => type(n) === 'vessel'), pumps: g.nodes.filter(n => n.kind === 'pump') };
  }
  function begin(g) {
    const s = { t: 0, flow: g.edges.map(() => 0), fault: {}, tripped: {}, stopFeed: {}, stopOut: {}, stopPump: {}, seen: {}, waits: {}, ves: {}, pump: {}, events: [], done: {} };
    for (const n of g.nodes) if (type(n) === 'vessel') {
      const T = n.v.temp, V = n.v.vol * n.v.level / 100;
      s.ves[n.id] = { V, T, C: n.v.heat ? 0.1 : 1, gas: BLANKET * (n.v.vol - V) / (T + 273), temp: T, level: n.v.level, pressure: 0, relief: false };
    }
    return s;
  }
  /* 0 to 1: how far an automatic valve or pump is open. Null if it is not on level control. */
  const auto = (p, s, n) => { const v = p.holds[n.id]; return v ? Math.min(1, Math.max(0, (s.ves[v.id].level - v.v.level) / 20 + 0.5)) : null; };
  function log(s, code, node, extra) { const k = code + node + ((extra && extra.param) || ''); if (s.done[k]) return; s.done[k] = true; s.events.push({ t: s.t, code, node, ...extra }); }

  function step(p, s, dt) {
    const { by, outs, ins } = p;
    s.flow.fill(0);
    const jacket = {}, input = {}, got = {}, drawn = {};
    const limit = (n, drive) => {
      const f = s.fault[n.id], a = auto(p, s, n);
      if (n.kind === 'valve') return (f === 'shut' ? 0 : f === 'open' ? 1 : a !== null ? a : n.v.open / 100) * n.v.size * drive / Math.max(1, ins[n.id].length);
      if (n.kind === 'pump') return f === 'stop' || s.stopPump[n.id] ? 0 : n.v.rate * (a === null ? 1 : a) / Math.max(1, ins[n.id].length);
      return f === 'blocked' ? 0 : 60;
    };
    const pumped = (e, seen) => !e.end && !seen.has(e.to) && (e.t.kind === 'pump' || outs[e.to].some(x => pumped(x, new Set(seen).add(e.to))));
    const want = (e, drive, seen) => {
      if (e.role !== 'cooling' && s.stopFeed[e.to]) return 0;
      if (e.end) return 60;
      if (seen.has(e.to)) return 0;
      const next = new Set(seen).add(e.to);
      return Math.min(limit(e.t, drive), outs[e.to].reduce((a, x) => a + want(x, drive, next), 0));
    };
    const push = (e, q, T, C, drive, seen) => {
      s.flow[e.i] += q;
      if (e.end) {
        if (e.role === 'cooling' || e.role === 'heating') { if (type(e.t) !== 'sink') { const j = jacket[e.to] = jacket[e.to] || []; j.push([q, T]); } } else (input[e.to] = input[e.to] || []).push([q, T, C]);
        return;
      }
      const n = e.t; got[n.id] = (got[n.id] || 0) + q;
      if (n.kind === 'cooler' && q > 0) for (const [qc, Tc] of jacket[n.id] || []) { const a = q * HEAT, b = qc * HEAT, m = Math.min(a, b); if (m > 0) T -= (1 - Math.exp(-n.v.ua / m)) * m / a * (T - Tc); }
      const next = new Set(seen).add(n.id), w = outs[n.id].map(x => want(x, drive, next)), sum = w.reduce((a, b) => a + b, 0);
      if (sum > 0) outs[n.id].forEach((x, i) => push(x, q * w[i] / sum, T, C, drive, next));
    };
    for (const n of p.feeders) {
      const v = s.ves[n.id], es = outs[n.id]; if (!es.length || s.stopOut[n.id]) continue;
      const seen = new Set([n.id]), head = v ? Math.sqrt(Math.max(0, v.level) / 60) : 1, d = es.map(e => (v && !pumped(e, seen) ? head : 1)), w = es.map((e, i) => want(e, d[i], seen)), sum = w.reduce((a, b) => a + b, 0);
      if (sum <= 0) continue;
      const have = v ? v.V * 0.98 * 3600 / dt : s.fault[n.id] === 'lost' ? 0 : n.v.rate, k = Math.min(1, have / sum);
      es.forEach((e, i) => push(e, w[i] * k, v ? v.T : n.v.temp, v ? v.C : 1, d[i], seen));
      if (v) drawn[n.id] = sum * k;
    }
    for (const n of p.pumps) {
      const off = s.fault[n.id] === 'stop' || s.stopPump[n.id], q = got[n.id] || 0;
      s.pump[n.id] = { flow: q, on: !off };
      if (q > n.v.rate * 0.3) s.seen[n.id] = true;
      const idle = !off && n.v.rate > 0 && (auto(p, s, n) === null || auto(p, s, n) > 0.1) && ins[n.id].length && q < n.v.rate * 0.05 && !upstreamStopped(p, s, n);
      s.waits[n.id] = idle ? (s.waits[n.id] || 0) + dt : 0;
      if (s.waits[n.id] >= 120) { const shut = outs[n.id].reduce((a, e) => a + want(e, 1, new Set([n.id])), 0) <= 0; log(s, shut ? 'deadhead' : 'dry', n.id, { param: shut ? 'deadhead' : 'dry', bad: true }); }
    }
    for (const n of p.vessels) {
      const v = s.ves[n.id], { vol, heat, ua, tmax, pmax } = n.v, h = dt / 3600;
      const inn = input[n.id] || [], F = inn.reduce((a, x) => a + x[0], 0), V0 = Math.max(v.V, vol * 0.005), k = heat ? speed(v.T) : 0;
      const spill = Math.max(0, v.V + (F - (drawn[n.id] || 0)) * h - vol);
      let gain = 0; for (const [q, T] of inn) gain += q * h * (T - v.T);
      const C1 = (v.C + inn.reduce((a, x) => a + x[0] * x[2], 0) * h / V0) / (1 + F * h / V0 + k * dt);
      gain += heat * k * C1 * V0 * dt;
      for (const [q, T] of jacket[n.id] || []) { const m = q * HEAT; if (m > 0) gain += m * (1 - Math.exp(-ua * Math.min(1, V0 / vol * 1.6) / m)) * (T - v.T) * dt / 4180; }
      gain -= 0.05 * (v.T - 25) * dt / 4180;   // small loss to the air
      v.V = Math.min(vol, Math.max(vol * 0.002, v.V + (F - (drawn[n.id] || 0)) * h)); v.C = heat ? Math.min(1, C1) : v.C + (C1 - v.C);
      v.T = Math.min(320, Math.max(0, v.T + gain / V0));
      const room = Math.max(vol * 0.01, vol - v.V), gasP = () => v.gas * (v.T + 273) / room;
      if (gasP() < BLANKET) v.gas = BLANKET * room / (v.T + 273);
      let P = gasP() + vapour(v.T) - vapour(25) - BLANKET; v.relief = v.lifted !== undefined && s.t - v.lifted < 300;   // a relief valve opens and shuts quickly; show it as open for 5 minutes
      const psv = (p.reliefs[n.id] || []).filter(r => !s.fault[r.id]).sort((a, b) => a.v.set - b.v.set)[0];
      if (psv && (P > psv.v.set || spill > 0)) {
        v.relief = true; v.lifted = s.t; log(s, 'relief', psv.id, { on: n.id });
        if (P > psv.v.set) { v.gas *= Math.exp(-dt / 60); const boil = Math.min(3000, 900 * Math.max(0, vapour(v.T) - vapour(25) - BLANKET - psv.v.set)); v.T -= boil * dt / 4180 / V0; P = Math.max(psv.v.set, gasP() + vapour(v.T) - vapour(25) - BLANKET); }
      } else if (spill > 0) P = Math.max(P, 10);   // full of liquid with nowhere to go
      v.temp = v.T; v.pressure = P; v.level = v.V / vol * 100;
      if (v.temp > tmax) log(s, 'temp', n.id, { param: 'temp', bad: true });
      if (v.pressure > pmax) log(s, 'pressure', n.id, { param: 'pressure', bad: true });
      if (v.level < 3) log(s, 'empty', n.id, { param: 'empty' });
      if (v.level >= FULL) log(s, 'level', n.id, { param: 'level', bad: true });
    }
    s.t += dt;
    for (const { n, on } of p.tools) {
      if (n.kind === 'indicator' || s.tripped[n.id] || s.fault[n.id]) continue;
      const x = read(s, on, n.v.param), low = n.v.limit === 'low'; if (x === null) continue;
      if (n.v.param === 'flow' && low && (!s.seen[on.id] || !s.pump[on.id].on)) continue;   // a low-flow trip arms once the pump has run
      if (low ? x >= n.v.set : x <= n.v.set) continue;
      s.tripped[n.id] = true; log(s, n.kind, n.id, { on: on.id });
      if (n.kind === 'trip') act(p, s, on, low);
    }
  }
  function read(s, on, param) {
    if (s.pump[on.id]) return param === 'flow' ? s.pump[on.id].flow : null;
    const v = s.ves[on.id]; return v && param !== 'flow' ? v[param] : null;
  }
  /* A trip stops the pump it watches. On a vessel, "high" stops feed and heating; "low" stops what is drawn out. */
  function act(p, s, on, low) {
    if (on.kind === 'pump') { s.stopPump[on.id] = true; return; }
    if (low) s.stopOut[on.id] = true; else s.stopFeed[on.id] = true;
  }
  /* Idle because a trip closed the line, not because something is wrong. */
  function upstreamStopped(p, s, n) {
    const look = (id, dir, seen) => { if (seen.has(id)) return false; seen.add(id); return p[dir][id].some(e => { const k = dir === 'ins' ? e.from : e.to; return (dir === 'ins' ? s.stopOut[k] : s.stopFeed[k]) || (INLINE.includes(type(p.by.get(k))) && look(k, dir, seen)); }); };
    return look(n.id, 'ins', new Set()) || look(n.id, 'outs', new Set());
  }

  /* ---- review ---- */
  const FAILS = { source: ['lost'], valve: ['shut', 'open'], pump: ['stop'], exchanger: ['blocked'] };
  const copy = s => JSON.parse(JSON.stringify(s));
  const DT = 10, SETTLE = 8 * 3600, WATCH = 6 * 3600;
  function run(p, s, secs) { const end = s.t + secs, peak = {}; while (s.t < end) { step(p, s, DT); for (const id in s.ves) { const v = s.ves[id], k = peak[id] = peak[id] || { temp: -1e9, pressure: -1e9, level: -1e9 }; for (const x in k) if (v[x] > k[x]) k[x] = v[x]; } } return peak; }
  /* Normal running, then every single failure from the settled state. */
  function* testing(g) {
    const p = plan(g), base = begin(g), peak = run(p, base, SETTLE), bad = base.events.filter(e => e.bad), normal = {};
    /* A trip or relief valve that acts in normal running is also a problem. */
    if (!bad.length) for (const e of base.events) if (e.code === 'trip' || e.code === 'relief' || e.code === 'empty') bad.push({ ...e, param: e.code, bad: true });
    for (const id in base.ves) { const v = base.ves[id]; normal[id] = { temp: v.temp, pressure: v.pressure, level: v.level }; }
    const list = [{ node: null, mode: 'normal', bad, peak, trips: base.events.filter(e => e.code === 'trip') }];
    if (!bad.length) for (const n of g.nodes) for (const mode of FAILS[type(n)] || []) {
      if (!p.ins[n.id].length && !p.outs[n.id].length) continue;
      if (mode === 'open' && n.v.open >= 100) continue;
      const s = copy(base); s.events = []; s.done = {}; s.t = 0; for (const v of Object.values(s.ves)) delete v.lifted; s.fault[n.id] = mode;
      yield 1; const top = run(p, s, WATCH); list.push({ node: n.id, mode, bad: s.events.filter(e => e.bad), peak: top, trips: s.events.filter(e => e.code === 'trip'), relief: s.events.some(e => e.code === 'relief') });
    }
    return { normal, list, held: list.filter(x => !x.bad.length).length, steady: !bad.length };
  }
  const drain = it => { let x; do x = it.next(); while (!x.done); return x.value; };
  const tests = g => drain(testing(g));
  /* Mistakes in how the plant is put together. */
  function layout(g) {
    const p = plan(g), out = [], add = (node, code) => out.push({ node, code });
    if (!p.vessels.length) add(null, 'novessel');
    for (const n of g.nodes) {
      const i = p.ins[n.id].length, o = p.outs[n.id].length, k = type(n);
      if (k === 'source' && !o) add(n.id, 'loose'); if (n.kind === 'out' && !i) add(n.id, 'loose');
      if (INLINE.includes(k)) { if (!i) add(n.id, 'noin'); if (!o) add(n.id, 'noout'); }
      if (n.kind === 'cooler' && !p.ins[n.id].some(e => e.role === 'cooling')) add(n.id, 'nocool');
      if (k === 'vessel') { if (!p.ins[n.id].some(e => e.role === 'process')) add(n.id, 'nofeed'); if (!o) add(n.id, 'noout'); }
      if (n.kind === 'relief') { const a = g.edges.some(e => e.to === n.id), b = g.edges.some(e => e.from === n.id); if (!a) add(n.id, 'loose'); else if (!b) add(n.id, 'novent'); }
      if (TOOLS.includes(k)) { const e = p.tools.find(x => x.n === n); if (!e) add(n.id, 'loose'); else if ((type(e.on) === 'pump') !== (n.v.param === 'flow')) add(n.id, 'wrongparam'); }
    }
    return out;
  }

  /* ---- improvements ---- */
  const one = x => Math.round(x * 10) / 10;
  function fresh(g, pre, on) { const base = pre + '-' + ((on || '').match(/\d+/) || ['1'])[0]; let id = base, i = 2; while (g.nodes.some(n => n.id === id)) id = base + '-' + i++; return id; }
  function place(g, near, dx, dy) {
    const tries = [[dx, dy], [dx, -dy], [-dx, dy], [-dx, -dy], [0, 150], [0, -150], [160, 0], [-160, 0], [210, 90], [-210, 90], [210, -90], [-210, -90], [100, 200], [-100, 200], [260, 160], [-260, 160]];
    const ok = ([a, b]) => { const x = near.x + a, y = near.y + b; return x > 40 && x < 1060 && y > 40 && y < 610 && g.nodes.every(n => Math.abs(n.x - x) > (type(n) === 'vessel' ? 95 : 78) || Math.abs(n.y - y) > (type(n) === 'vessel' ? 100 : 92)); };
    const c = tries.find(ok) || tries[0]; return { x: Math.min(1060, Math.max(40, near.x + c[0])), y: Math.min(600, Math.max(40, near.y + c[1])) };
  }
  const with_ = (g, f) => { const c = copy(g); f(c, id => c.nodes.find(n => n.id === id)); return normalise(c); };
  function addTool(g, kind, on, param, limit, set) {
    const pre = { temp: 'T', pressure: 'P', level: 'L', flow: 'F' }[param] + (kind === 'alarm' ? 'A' : 'S') + (limit === 'high' ? 'H' : 'L'), id = fresh(g, pre, on);
    return { id, g: with_(g, (c, get) => { c.nodes.push({ id, kind, ...place(c, get(on), 150, 100), v: { param, limit, set } }); c.edges.push({ from: on, to: id }); }) };
  }
  function addRelief(g, on) {
    const id = fresh(g, 'PSV', on), out = fresh(g, 'FLARE', on), n = g.nodes.find(x => x.id === on), set = one(n.v.pmax * 0.85);
    return { id, set, g: with_(g, (c, get) => { c.nodes.push({ id, kind: 'relief', ...place(c, get(on), 130, -Math.max(120, Math.min(210, n.y - 50))), v: { set } }); c.nodes.push({ id: out, kind: 'flare', ...place(c, get(id), 170, 0), v: {} }); c.edges.push({ from: on, to: id }, { from: id, to: out }); }) };
  }
  /* A trip or relief valve that acts in normal running points back at the part it protects. */
  function cause(p, b) {
    if (b.param === 'relief') return { ...b, node: b.on, param: 'pressure', early: true };
    if (b.param === 'trip') { const q = p.by.get(b.node).v.param; return { ...b, node: b.on, param: q === 'flow' ? 'dry' : q, early: true }; }
    return b;
  }
  /* Candidate changes for one bad result. */
  function ideas(g, p, normal, b, inNormal, all) {
    const n = p.by.get(b.node), now = normal[b.node], out = [], push = (key, code, r, data) => out.push({ key, code, node: b.node, g: r.g, id: r.id, ...data });
    const set = (id, k, x) => ({ id, g: with_(g, (c, get) => { get(id).v[k] = x; }) });
    if (type(n) === 'vessel') {
      const has = (param, limit) => p.tools.some(x => x.n.kind === 'trip' && x.on === n && x.n.v.param === param && x.n.v.limit === limit);
      if (inNormal) {
        if (['level', 'pressure', 'empty'].includes(b.param)) for (const e of p.outs[n.id]) {
          if ((e.t.kind === 'valve' || e.t.kind === 'pump') && !e.t.v.auto) { const up = e.t.kind === 'pump' && b.param !== 'empty' ? Math.min(60, one(e.t.v.rate * 1.5)) : 0; push('auto' + e.to, 'auto', { id: e.to, g: with_(g, (c, get) => { get(e.to).v.auto = 1; if (up) get(e.to).v.rate = up; }) }, { on: n.id, to: up }); }
          else if (e.t.kind !== 'valve' && e.t.kind !== 'pump') { const id = fresh(g, 'LV', n.id), q = p.by.get(e.to); push('newvalve' + n.id, 'newvalve', { id, g: with_(g, (c, get) => { c.nodes.push({ id, kind: 'valve', x: (n.x + q.x) / 2, y: (n.y + q.y) / 2, v: { open: 50, size: 20, auto: 1 } }); c.edges = c.edges.filter(x => !(x.from === n.id && x.to === q.id)); c.edges.push({ from: n.id, to: id }, { from: id, to: q.id }); }) }, { on: n.id }); }
        }
        if (b.param === 'empty') return out;
        if (b.param === 'temp' || b.param === 'pressure') {
          for (const e of p.ins[n.id]) if (e.role === 'cooling' && e.t === n) { const v = p.by.get(e.from); if (v.kind === 'valve') for (const x of [70, 85, 100]) if (x > v.v.open) push('open' + v.id, 'open', set(v.id, 'open', x), { from: v.v.open, to: x }); if (v.kind === 'cool' || v.kind === 'pump') for (const f of [1.5, 2, 3]) push('rate' + v.id, 'rate', set(v.id, 'rate', Math.min(60, one(v.v.rate * f))), { from: v.v.rate, to: Math.min(60, one(v.v.rate * f)) }); }
          for (const e of p.ins[n.id]) if (e.role === 'process') { const v = p.by.get(e.from); if (v.kind === 'valve') for (const f of [0.75, 0.5, 0.3]) push('less' + v.id, 'open', set(v.id, 'open', Math.round(v.v.open * f)), { from: v.v.open, to: Math.round(v.v.open * f) }); }
          for (const f of [1.5, 2.5]) push('ua' + n.id, 'ua', set(n.id, 'ua', Math.min(80, one(n.v.ua * f))), { from: n.v.ua, to: Math.min(80, one(n.v.ua * f)) });
        }
        if (b.param === 'level' || b.param === 'pressure') {
          for (const e of p.outs[n.id]) { if (e.t.kind === 'valve') for (const x of [60, 75, 100]) if (x > e.t.v.open) push('open' + e.to, 'open', set(e.to, 'open', x), { from: e.t.v.open, to: x }); if (e.t.kind === 'pump') for (const f of [1.25, 1.5, 2]) push('rate' + e.to, 'rate', set(e.to, 'rate', Math.min(60, one(e.t.v.rate * f))), { from: e.t.v.rate, to: Math.min(60, one(e.t.v.rate * f)) }); }
          for (const e of p.ins[n.id]) if (e.role === 'process') { const v = p.by.get(e.from); if (v.kind === 'valve') for (const f of [0.75, 0.5]) push('less' + v.id, 'open', set(v.id, 'open', Math.round(v.v.open * f)), { from: v.v.open, to: Math.round(v.v.open * f) }); }
        }
      }
      if (b.early) return out;
      if (b.param !== 'temp' && !(p.reliefs[n.id] || []).length) { const r = addRelief(g, n.id); push('relief' + n.id, 'relief', r, { set: r.set }); }
      const mid = (a, z, f) => (a < z ? one(a + (z - a) * f) : one(z * 0.9));
      const root = b.param !== 'pressure' || !all.some(x => x.node === n.id && (x.param === 'temp' || x.param === 'level'));   // act on the first cause, not on the pressure it leads to
      if (!has(b.param, 'high') && root) for (const f of [0.5, 0.25]) { const x = b.param === 'level' ? Math.round(mid(now.level, FULL, f * 1.4)) : mid(now[b.param], b.param === 'temp' ? n.v.tmax : n.v.pmax, f); push('trip' + n.id + b.param, 'trip', addTool(g, 'trip', n.id, b.param, 'high', x), { param: b.param, set: x }); }
      if (b.param === 'pressure' && root && !has('temp', 'high') && n.v.heat) { const x = mid(now.temp, n.v.tmax, 0.4); push('trip' + n.id + 'temp', 'trip', addTool(g, 'trip', n.id, 'temp', 'high', x), { param: 'temp', set: x }); }
    } else {
      const feedIn = p.ins[n.id].map(e => p.by.get(e.from)).find(x => type(x) === 'vessel');
      if (inNormal && b.param === 'dry' && feedIn && !n.v.auto) push('auto' + n.id, 'auto', set(n.id, 'auto', 1), { on: feedIn.id, to: 0 });
      if (inNormal && b.param === 'dry' && feedIn) for (const f of [0.8, 0.6, 0.4]) push('rate' + n.id, 'rate', set(n.id, 'rate', one(n.v.rate * f)), { from: n.v.rate, to: one(n.v.rate * f) });
      if (b.early || p.tools.some(k => k.n.kind === 'trip' && k.on === n)) return out;
      const x = one(n.v.rate * 0.3); push('trip' + n.id + 'flow', 'trip', addTool(g, 'trip', n.id, 'flow', 'low', x), { param: 'flow', set: x, low: true });
    }
    return out;
  }
  /* Every idea is simulated. Only ideas that make more tests hold, or that add missing relief, are offered. */
  const review = g => drain(reviewing(g));
  function* reviewing(g) {   // yields after each test, so the page can show progress
    g = normalise(g);
    const issues = layout(g), hard = issues.some(i => ['novessel', 'noin', 'nofeed', 'noout'].includes(i.code)), r = { issues, tests: null, fixes: [] };
    if (issues.some(i => i.code === 'novessel')) return r;
    const now = r.tests = yield* testing(g), p = plan(g), count = t => t.list.reduce((a, x) => a + x.bad.length, 0), before = count(now), best = new Map(), tried = new Set();
    const better = t => (now.steady ? t.steady && (t.held > now.held || (t.held === now.held && count(t) < before)) : t.steady || t.list[0].bad.length < now.list[0].bad.length);
    if (!hard) for (const x of now.list) for (const b of x.bad) for (const i of ideas(g, p, now.normal, cause(p, b), x.mode === 'normal', x.bad)) {
      const k = i.key + '|' + (i.set || i.to || ''); if (tried.has(k)) continue; tried.add(k);
      if (tried.size > 40) break;
      const t = yield* testing(i.g), old = best.get(i.key); if (!better(t)) continue;
      i.held = t.held; i.total = t.list.length; i.steady = t.steady; i.left = count(t);
      if (!old || t.steady > old.steady || (t.steady === old.steady && t.held - t.list.length > old.held - old.total)) best.set(i.key, i);
    }
    for (const n of p.vessels) if (!(p.reliefs[n.id] || []).length && !best.has('relief' + n.id) && !g.edges.some(e => e.from === n.id && p.by.get(e.to).kind === 'relief')) { const a = addRelief(g, n.id); best.set('relief' + n.id, { key: 'relief' + n.id, code: 'relief', node: n.id, id: a.id, g: a.g, set: a.set, practice: true }); }
    r.fixes = [...best.values()].sort((a, b) => !!a.practice - !!b.practice || b.steady - a.steady || a.left - b.left);
    return r;
  }

  /* Invented starter plants. They leave out safeguards on purpose. */
  const N = (id, kind, x, y, v) => ({ id, kind, x, y, v }), join = (...a) => a.slice(1).map((to, i) => ({ from: a[i], to }));
  const STARTERS = {
    reactor: { nodes: [N('FEED', 'feed', 90, 150), N('V-102', 'valve', 290, 150), N('CW', 'cool', 90, 430), N('V-101', 'valve', 290, 430), N('R-101', 'reactor', 540, 320), N('TI-101', 'indicator', 780, 250), N('V-103', 'valve', 780, 530), N('PROD', 'out', 990, 530)],
      edges: [...join('FEED', 'V-102', 'R-101', 'V-103', 'PROD'), ...join('CW', 'V-101', 'R-101'), ...join('R-101', 'TI-101')] },
    tank: { nodes: [N('FEED', 'feed', 90, 170, { rate: 12 }), N('V-201', 'valve', 290, 170), N('T-201', 'tank', 520, 300), N('P-201', 'pump', 740, 450, { rate: 9 }), N('V-202', 'valve', 870, 450, { open: 80 }), N('OUT', 'out', 1010, 450)],
      edges: join('FEED', 'V-201', 'T-201', 'P-201', 'V-202', 'OUT') },
    line: { nodes: [N('FEED', 'feed', 70, 110, { rate: 8 }), N('V-301', 'valve', 220, 110), N('CW-1', 'cool', 70, 330), N('V-302', 'valve', 220, 330), N('R-301', 'reactor', 410, 260, { heat: 130 }), N('V-303', 'valve', 470, 470, { open: 40 }), N('E-301', 'cooler', 610, 470), N('CW-2', 'cool', 610, 600, { rate: 20 }), N('T-301', 'tank', 790, 260, { level: 40 }), N('P-301', 'pump', 900, 470, { rate: 14, auto: 1 }), N('OUT', 'out', 1035, 470)],
      edges: [...join('FEED', 'V-301', 'R-301', 'V-303', 'E-301', 'T-301', 'P-301', 'OUT'), ...join('CW-1', 'V-302', 'R-301'), ...join('CW-2', 'E-301')] }
  };

  const api = { STARTERS, auto, KINDS, RANGE, FULL, FAILS, DT, type, normalise, link, roles, toStudy, plan, begin, step, run, tests, layout, review, reviewing, SETTLE, addTool, addRelief, place, fresh };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
