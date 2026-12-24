/* Shared state, saving, undo and small page builders. */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', STORE = 'valvewise-study';
  const st = {
    g: null, ok: false, meta: {}, ratings: {}, actions: [], lopa: {}, team: [], sample: 'reactor', photo: null,   // the study
    lang: 'en', view: 'home', grid: false, tab: 'fail', sel: null, run: null, shown: 0, timer: 0, link: null, linkRole: 'process', filter: 'all', cell: null,   // the screen
    undo: [], redo: [], last: '', playing: false, again: null, box: null   // box = visible part of the board
  };
  const t = () => Words.T[st.lang], node = id => st.g.nodes.find(n => n.id === id), $ = s => document.querySelector(s);

  /* Text always goes in as text, never as HTML, because tags can come from a photo or file. */
  function make(el, attrs, kids) {
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== false && v !== null) el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of [].concat(kids === undefined ? [] : kids)) if (c !== null && c !== undefined && c !== false) el.append(c);
    return el;
  }
  const h = (tag, a, k) => make(document.createElement(tag), a, k);
  const s = (tag, a, k) => make(document.createElementNS(NS, tag), a, k);
  function select(map, val, fn, label) {
    const x = h('select', { onchange: e => fn(e.target.value), 'aria-label': label }, Object.entries(map).map(([k, v]) => h('option', { value: k }, v)));
    x.value = val; return x;
  }
  let toastTimer = 0;
  function toast(text, label, fn) {
    clearTimeout(toastTimer);
    const hide = () => { $('#toast').hidden = true; };
    $('#toast').replaceChildren(h('span', {}, text), ...(label ? [h('button', { onclick: () => { hide(); fn(); } }, label)] : []));
    $('#toast').hidden = false; toastTimer = setTimeout(hide, 6000);
  }
  /* Redrawing replaces buttons. Put the keyboard focus back on the same one. */
  function keep(fn) {
    const k = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
    fn();
    if (k) { const e = [...document.querySelectorAll('[data-k]')].find(x => x.dataset.k === k); if (e && !e.disabled) e.focus({ preventScroll: true }); }
  }
  const msg = m => { $('#msg').textContent = m || ''; $('#msg').hidden = !m; };

  /* ---- the study as a file ---- */
  const text = (v, n) => String(v === undefined || v === null ? '' : v).slice(0, n);
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const pack = () => ({ valvewise: 3, meta: st.meta, confirmed: st.ok, sample: st.sample, diagram: st.g, ratings: st.ratings, actions: st.actions, lopa: st.lopa, team: st.team });
  function unpack(raw) {
    const p = raw && raw.diagram ? raw : { diagram: raw }, m = p.meta || {}, g = Engine.normalise(p.diagram), ratings = {};
    for (const [k, v] of Object.entries(p.ratings || {}).slice(0, 2000)) {
      const one = x => (Number.isInteger(x) && x >= 1 && x <= 5 ? x : 0);
      if (v && typeof v === 'object') ratings[k] = { s: one(v.s), l: one(v.l), sig: text(v.sig, 4000) };
    }
    const lopa = {}, whole = (x, a, b) => (Number.isInteger(x) && x >= a && x <= b ? x : undefined);
    for (const [k, v] of Object.entries(p.lopa || {}).slice(0, 2000)) if (v && typeof v === 'object')
      lopa[k] = { f: whole(v.f, 0, 3), t: whole(v.t, 3, 6), c: Object.fromEntries(Object.entries(v.c || {}).slice(0, 50).filter(([, x]) => whole(x, 0, 3) !== undefined)), sig: text(v.sig, 4000) };
    const team = (Array.isArray(p.team) ? p.team : []).slice(0, 12).filter(a => a && typeof a === 'object').map(a => ({ name: text(a.name, 60), role: Object.keys(Words.T.en.jobs).includes(a.role) ? a.role : 'other' }));
    return { g, ratings, lopa, team, meta: { title: text(m.title || g.name, 80), by: text(m.by, 60), rev: text(m.rev || 'A', 10), date: /^\d{4}-\d\d-\d\d$/.test(m.date) ? m.date : today() },
      actions: (Array.isArray(p.actions) ? p.actions : []).slice(0, 500).filter(a => a && typeof a === 'object').map(a => ({ key: text(a.key, 200), text: text(a.text, 300), owner: text(a.owner, 60),
        due: /^\d{4}-\d\d-\d\d$/.test(a.due) ? a.due : '', status: ['open', 'doing', 'done'].includes(a.status) ? a.status : 'open' })) };
  }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(pack())); } catch { /* storage may be off or full; Save file still works */ } };
  const stored = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; } };

  function load(raw, confirmed, opts) {
    clearTimeout(st.timer);
    const o = opts || {};
    Object.assign(st, unpack(raw), { ok: confirmed, sel: null, run: null, shown: 0, link: null, cell: null, again: null, undo: [], redo: [], view: 'diagram', filter: 'all', tab: confirmed ? 'fail' : 'edit', photo: o.photo || null, sample: o.sample || '', playing: false });
    App.diagram.fit();
    st.last = JSON.stringify(st.g); msg(''); save(); App.draw();
  }
  function note() { const now = JSON.stringify(st.g); if (now !== st.last) { st.undo.push(st.last); if (st.undo.length > 60) st.undo.shift(); st.redo = []; st.last = now; } }
  /* Any edit to the diagram removes the confirmation, so results never come from an unchecked diagram. */
  function changed() { clearTimeout(st.timer); st.ok = false; st.run = null; st.shown = 0; st.playing = false; note(); save(); App.draw(); }
  /* Moving a part or taking a safeguard out of service does not change what is on the drawing. */
  function touched() { clearTimeout(st.timer); st.run = null; st.shown = 0; st.playing = false; note(); save(); App.draw(); }
  function back(from, to) {
    if (!from.length) return;
    to.push(st.last); st.last = from.pop(); st.g = JSON.parse(st.last); if (st.sel && !node(st.sel)) st.sel = null;
    st.link = null; st.again = null; st.ok = false; st.run = null; st.shown = 0; st.playing = false; st.view = 'diagram'; st.tab = 'edit'; clearTimeout(st.timer); save(); App.draw();
  }

  /* ---- results ---- */
  let cache = ['', []];
  function rows() {
    if (!st.ok) return [];
    const k = JSON.stringify(st.g);
    if (cache[0] !== k) cache = [k, Engine.study(st.g)];
    return cache[1];
  }
  const hazards = () => rows().filter(r => r.event.hazard);
  function rating(r) {
    const v = st.ratings[Engine.key(r)], good = v && v.sig === Engine.signature(r);
    return good ? { s: v.s, l: v.l, risk: v.s && v.l ? Engine.risk(v.s, v.l) : null } : { s: 0, l: 0, risk: null };
  }
  function rate(r, s, l) { if (s) st.ratings[Engine.key(r)] = { s, l, sig: Engine.signature(r) }; else delete st.ratings[Engine.key(r)]; save(); App.draw(); }
  /* Layer values belong to one path and its safeguards, like ratings. */
  function lopa(r) {
    const v = st.lopa[Engine.key(r)], layers = Engine.layersOf(r), good = v && v.sig === Engine.signature(r) ? v : { c: {} };
    return { v: good, layers, result: Engine.lopa(good, layers) };
  }
  const actionFor = r => st.actions.find(a => a.key === Engine.key(r));
  const devText = ev => { const d = Engine.deviation(ev); return t().dev(t().words[d.word], t().params[d.param]); };
  const causeText = r => `${r.node} ${t().modes[r.mode]}`;
  const guards = ev => ev.safeguards.map(k => `${k.id} (${t().types[k.type]})`).join(', ') || t().nothing;
  function totals() {
    const hz = hazards();
    return { fail: new Set(rows().map(r => r.node + '|' + r.mode)).size, haz: hz.length, gap: hz.filter(r => r.event.gap).length, rated: hz.filter(r => rating(r).risk).length, open: st.actions.filter(a => a.status !== 'done').length };
  }

  window.App = { st, t, node, $, h, s, select, msg, toast, keep, pack, load, save, stored, today, changed, touched, undo: () => back(st.undo, st.redo), redo: () => back(st.redo, st.undo),
    rows, hazards, rating, rate, lopa, actionFor, devText, causeText, guards, totals, draw() {} };
})();
