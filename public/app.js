(function () {
  'use strict';
  const { T, say } = Words, $ = s => document.querySelector(s);
  const st = { g: null, ok: false, lang: 'en', tab: 'fail', sel: null, run: null, shown: 0, link: null, linkRole: 'process', photo: null, rows: null, timer: 0, sample: 'reactor' };
  const t = () => T[st.lang], node = id => st.g.nodes.find(n => n.id === id);
  const NS = 'http://www.w3.org/2000/svg';

  /* Builders. Text always goes in as text, never as HTML, because tags can come from a photo or file. */
  function make(el, attrs, kids) {
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== false && v !== null) el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of [].concat(kids === undefined ? [] : kids)) if (c !== null && c !== false) el.append(c);
    return el;
  }
  const h = (tag, a, k) => make(document.createElement(tag), a, k);
  const s = (tag, a, k) => make(document.createElementNS(NS, tag), a, k);
  const select = (map, val, fn, label) => {
    const x = h('select', { onchange: e => fn(e.target.value), 'aria-label': label }, Object.entries(map).map(([k, v]) => h('option', { value: k }, v)));
    x.value = val; return x;
  };
  const msg = m => { $('#msg').textContent = m || ''; $('#msg').hidden = !m; };

  function load(raw, confirmed, photo) {
    clearTimeout(st.timer);
    Object.assign(st, { g: Engine.normalise(raw), ok: confirmed, sel: null, run: null, shown: 0, link: null, photo: photo || null, rows: null, tab: confirmed ? 'fail' : 'edit' });
    msg(''); draw();
  }
  /* Any edit removes the confirmation, so results never come from an unchecked diagram. */
  function changed() { clearTimeout(st.timer); st.ok = false; st.run = null; st.shown = 0; st.rows = null; draw(); }

  function start(id, mode) {
    clearTimeout(st.timer);
    st.run = Engine.trace(st.g, id, mode); st.shown = 1;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { st.shown = st.run.events.length; draw(); } else { draw(); step(); }
  }
  function step() { st.timer = setTimeout(() => { if (st.run && st.shown < st.run.events.length) { st.shown++; draw(); step(); } }, 800); }

  /* ---- diagram ---- */
  const HALF = { vessel: [58, 72], source: [40, 17], sink: [40, 17], pump: [25, 25], exchanger: [27, 27], valve: [25, 17], relief: [25, 17] };
  const half = n => HALF[n.type] || [22, 22];
  function shape(n) {
    const c = { class: 'shape' }, open = { class: 'shape open' };
    switch (n.type) {
      case 'vessel': return [s('rect', { ...c, x: -58, y: -72, width: 116, height: 144, rx: 30 }), s('text', { y: 0, class: 'tag' }, n.id), s('text', { y: 18, class: 'name' }, n.label)];
      case 'valve': return [s('path', { ...c, d: 'M-25 -17V17L25 -17V17Z' })];
      case 'relief': return [s('path', { ...c, d: 'M-25 -17V17L25 -17V17Z' }), s('path', { ...open, d: 'M0 0V-24M-9 -19L9 -25' })];
      case 'pump': return [s('circle', { ...c, r: 25 }), s('path', { ...open, d: 'M-13 -21L25 0L-13 21' })];
      case 'exchanger': return [s('circle', { ...c, r: 27 }), s('path', { ...open, d: 'M-27 0H-13L-5 -13L5 13L13 0H27' })];
      case 'source': return [s('path', { ...c, d: 'M-40 -17H26L40 0L26 17H-40Z' })];
      case 'sink': return [s('path', { ...c, d: 'M-40 -17H40V17H-40L-26 0Z' })];
      default: {
        const letter = { temp: 'T', pressure: 'P', level: 'L', flow: 'F' }[n.param], q = n.limit === 'low' ? 'L' : 'H';
        return [s('circle', { ...c, r: 22 }), s('text', { y: 5, class: 'tag' }, letter + (n.type === 'indicator' ? 'I' : n.type === 'alarm' ? 'A' + q : 'S' + q))];
      }
    }
  }
  function route(a, b, role) {
    /* Pipes that meet a vessel from above or below get their own nozzle, so they do not overlap. */
    const off = role === 'signal' ? 0 : role === 'relief' ? 14 : 36, ax = a.x + off, bx = b.x - (role === 'signal' ? 0 : 28);
    const dx = b.x - a.x, dy = b.y - a.y, ab = half(a), bb = half(b);
    let p;
    if (Math.abs(dy) < 14) p = [[a.x, a.y], [b.x, a.y]];
    else if (a.type === 'vessel' && Math.abs(dy) <= ab[1] - 8) p = [[a.x, b.y], [b.x, b.y]];
    else if (b.type === 'vessel' && Math.abs(dy) <= bb[1] - 8) p = [[a.x, a.y], [b.x, a.y]];
    else if (Math.abs(dx) < 14) p = [[a.x, a.y], [a.x, b.y]];
    else if (a.type === 'vessel') p = [[ax, a.y], [ax, b.y], [b.x, b.y]];
    else if (b.type === 'vessel') p = [[a.x, a.y], [bx, a.y], [bx, b.y]];
    else { const m = (a.x + b.x) / 2; p = [[a.x, a.y], [m, a.y], [m, b.y], [b.x, b.y]]; }
    const last = p[p.length - 1], prev = p[p.length - 2], hor = last[1] === prev[1];
    const sg = Math.sign(hor ? last[0] - prev[0] : last[1] - prev[1]) || 1, w = 6, l = 11;
    const [x, y] = hor ? [last[0] - sg * (bb[0] + 2), last[1]] : [last[0], last[1] - sg * (bb[1] + 2)];
    return { d: 'M' + p.map(q => q.join(' ')).join('L'), arrow: hor ? `M${x} ${y}L${x - sg * l} ${y - w}V${y + w}Z` : `M${x} ${y}L${x - w} ${y - sg * l}H${x + w}Z` };
  }
  function drawSvg() {
    const svg = $('#svg'), act = document.activeElement, focus = act && act.dataset ? act.dataset.id : null;
    svg.replaceChildren();
    if (st.photo) svg.append(s('image', { href: st.photo, x: 0, y: 0, width: 1000, height: 640, preserveAspectRatio: 'none', opacity: st.ok ? 0.12 : 0.35 }));
    const ev = st.run ? st.run.events.slice(0, st.shown) : [], lit = new Set(ev.map(e => e.node));
    const pairs = new Set(ev.filter(e => e.cause !== null).flatMap(e => { const p = st.run.events[e.cause].node; return [p + '\n' + e.node, e.node + '\n' + p]; }));
    const lines = st.g.edges.map(e => ({ e, on: e.role !== 'signal' && pairs.has(e.from + '\n' + e.to), r: route(node(e.from), node(e.to), e.role) })).sort((a, b) => a.on - b.on);
    for (const { e, on, r } of lines) svg.append(s('path', { class: `pipe ${e.role}${on ? ' lit' : ''}`, d: r.d }));
    for (const { e, on, r } of lines) if (e.role !== 'signal') svg.append(s('path', { class: 'arrow' + (on ? ' lit' : ''), d: r.arrow }));
    const bad = new Set(st.ok ? [] : Engine.check(st.g).filter(i => i.code !== 'norelief').map(i => i.node));
    for (const n of st.g.nodes) {
      const [w, hh] = half(n), can = st.tab === 'fail' && st.ok && Engine.FAILURES[n.type];
      const cls = ['node', can && 'can', lit.has(n.id) && 'lit', st.run && st.run.node === n.id && 'origin', bad.has(n.id) && 'issue', st.sel === n.id && 'sel'].filter(Boolean).join(' ');
      const k = s('g', { class: cls, transform: `translate(${n.x} ${n.y})`, tabindex: 0, role: 'button', 'data-id': n.id, 'aria-label': `${n.id}, ${t().types[n.type]}${n.label ? ', ' + n.label : ''}` },
        [s('rect', { class: 'halo', x: -w - 8, y: -hh - 8, width: 2 * w + 16, height: 2 * hh + 16, rx: 10 }), ...shape(n)]);
      if (n.type !== 'vessel') {
        k.append(s('text', { class: 'tag under', y: hh + 24 }, n.id));
        if (n.label) k.append(s('text', { class: 'name under', y: hh + 40 }, n.label));
      }
      k.addEventListener('pointerdown', e => grab(e, n));
      k.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(n.id); } });
      svg.append(k);
      ev.filter(e => e.node === n.id).forEach((e, i) => svg.append(s('g', { class: 'badge', transform: `translate(${n.x - w + 2 + i * 27} ${n.y - hh - 2})`, 'pointer-events': 'none' },
        [s('circle', { r: 12 }), s('text', { y: 5 }, String(e.i + 1))])));
      if (focus === n.id) k.focus({ preventScroll: true });
    }
  }
  function grab(e, n) {
    const m = $('#svg').getScreenCTM().inverse(), at = ev => new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m), p0 = at(e), x0 = n.x, y0 = n.y;
    let moved = false;
    const move = ev => {
      if (st.tab !== 'edit' || st.link) return;
      const p = at(ev);
      if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 5) return;
      moved = true;
      n.x = Math.round(Math.min(960, Math.max(40, x0 + p.x - p0.x))); n.y = Math.round(Math.min(610, Math.max(30, y0 + p.y - p0.y))); drawSvg();
    };
    const up = ev => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!moved && ev.type === 'pointerup') choose(n.id);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  function choose(id) {
    if (st.link) {
      const from = st.link; st.link = null;
      if (from !== id && !st.g.edges.some(e => e.from === from && e.to === id && e.role === st.linkRole)) { st.g.edges.push({ from, to: id, role: st.linkRole }); st.g = Engine.normalise(st.g); return changed(); }
      return draw();
    }
    st.sel = id;
    if (st.tab === 'fail') { clearTimeout(st.timer); st.run = null; st.shown = 0; }
    draw();
  }

  /* ---- side panel ---- */
  const guards = ev => ev.safeguards.map(k => `${k.id} (${t().types[k.type]})`).join(', ') || t().nothing;
  function failPanel() {
    const n = st.sel && node(st.sel), out = [];
    if (!n) return [h('p', {}, t().pick)];
    out.push(h('h3', {}, n.label ? `${n.id}, ${n.label}` : n.id));
    const modes = Engine.FAILURES[n.type];
    if (!modes) return out.concat(h('p', {}, t().noFail));
    out.push(h('div', { class: 'modes' }, modes.map(m => h('button', { class: 'main', disabled: !st.ok, onclick: () => start(n.id, m) }, `${t().ifx} ${n.id} ${t().modes[m]}`))));
    if (!st.run) return out;
    const all = st.run.events, ev = all.slice(0, st.shown);
    out.push(h('ol', { class: 'chain' }, ev.map(e => h('li', {}, [h('b', {}, String(e.i + 1)), h('span', {}, say(st.lang, e))]))));
    if (st.shown < all.length) return out;
    const gaps = all.filter(e => e.gap);
    for (const g of gaps) out.push(h('div', { class: 'gap' }, [h('h3', {}, `${t().gap}: ${say(st.lang, g)}`), h('p', {}, `${t().gapText} ${guards(g)}.`),
      h('p', {}, `${t().suggest} ${g.node}, ${t().params[g.param === 'dry' ? 'flow' : g.param]}?`)]));
    if (!gaps.length) out.push(h('p', { class: 'ok' }, all.some(e => e.hazard) ? t().nogap : t().nohaz));
    out.push(h('button', { onclick: () => start(st.run.node, st.run.mode) }, t().replay));
    return out;
  }
  function addPart(type) {
    let i = 1; while (node('NEW-' + i)) i++;
    st.g.nodes.push({ id: 'NEW-' + i, type, label: '', x: 500, y: type === 'vessel' ? 120 : 60 });
    st.g = Engine.normalise(st.g); st.sel = 'NEW-' + i; changed();
  }
  function editPanel() {
    const n = st.sel && node(st.sel), w = t(), out = [];
    if (st.link) return [h('p', {}, w.linking)];
    const field = (label, el) => h('label', { class: 'f' }, [h('span', {}, label), el]);
    const add = select(w.types, 'valve', () => {}, w.type);
    const addRow = h('div', { class: 'addrow' }, [add, h('button', { onclick: () => addPart(add.value) }, w.add)]);
    if (!n) return [h('p', {}, w.selectEdit), addRow];
    const rename = e => {
      const v = e.target.value.trim();
      if (v === n.id) return;
      if (!v || node(v)) { msg(w.dupId); e.target.value = n.id; return; }
      st.g.edges.forEach(x => { if (x.from === n.id) x.from = v; if (x.to === n.id) x.to = v; });
      n.id = v; st.sel = v; delete n.confidence; msg(''); changed();
    };
    out.push(h('h3', {}, n.id),
      field(w.id, h('input', { value: n.id, maxlength: 24, onchange: rename })),
      field(w.label, h('input', { value: n.label, maxlength: 40, onchange: e => { n.label = e.target.value; changed(); } })),
      field(w.type, select(w.types, n.type, v => { n.type = v; delete n.confidence; st.g = Engine.normalise(st.g); changed(); })));
    if (n.type === 'vessel') out.push(field(w.exo, h('input', { type: 'checkbox', checked: n.exothermic, onchange: e => { n.exothermic = e.target.checked; changed(); } })));
    if (Engine.INSTRUMENTS.includes(n.type)) {
      out.push(field(w.measures, select(w.params, n.param, v => { n.param = v; changed(); })));
      if (n.type !== 'indicator') out.push(field(w.limit, select(w.limits, n.limit, v => { n.limit = v; changed(); })));
    }
    out.push(h('ul', { class: 'links', 'aria-label': w.links }, st.g.edges.filter(e => e.from === n.id || e.to === n.id).map(e => h('li', {}, [h('span', {}, `${e.from} → ${e.to} (${w.roles[e.role]})`),
      h('button', { 'aria-label': `× ${e.from} → ${e.to}`, onclick: () => { st.g.edges = st.g.edges.filter(x => x !== e); changed(); } }, '×')]))),
      h('div', { class: 'addrow' }, [select(w.roles, st.linkRole, v => { st.linkRole = v; }, w.role), h('button', { onclick: () => { st.link = n.id; draw(); } }, w.link)]),
      h('button', { onclick: () => { st.g.nodes = st.g.nodes.filter(x => x !== n); st.g.edges = st.g.edges.filter(e => e.from !== n.id && e.to !== n.id); st.sel = null; changed(); } }, w.del),
      addRow);
    return out;
  }
  function gate() {
    const w = t();
    if (st.ok || !st.g.nodes.length) return [];
    const iss = Engine.check(st.g).slice(0, 8), out = [h('p', {}, w.needConfirm)];
    if (iss.length) out.push(h('ul', {}, iss.map(i => h('li', {}, `${i.node} ${w.issues[i.code]}`))));
    out.push(h('button', { class: 'main', onclick: () => { st.ok = true; st.tab = 'fail'; st.link = null; draw(); } }, w.confirm));
    return out;
  }

  /* ---- worksheet ---- */
  const cells = r => {
    const w = t(), hz = r.event.hazard;
    return [r.node, w.modes[r.mode], r.path.map(e => say(st.lang, e)).join(' → '), hz ? say(st.lang, r.event) : w.nohaz, hz ? guards(r.event) : '', { gap: w.sGap, trip: w.sTrip, none: w.sNone }[r.status]];
  };
  const heads = () => { const w = t(); return [w.cPart, w.cFail, w.cPath, w.cHaz, w.cSafe, w.cStatus]; };
  function sheet() {
    const has = !!st.rows;
    $('#csv').disabled = $('#print').disabled = !has; $('#run').disabled = !st.ok; $('#sum').textContent = '';
    if (!has) return $('#table').replaceChildren();
    $('#sum').textContent = t().sum(st.rows.filter(r => r.event.gap).length, new Set(st.rows.map(r => r.node + '\n' + r.mode)).size);
    $('#table').replaceChildren(h('table', {}, [h('thead', {}, h('tr', {}, heads().map(x => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, st.rows.map(r => h('tr', {}, cells(r).map((c, i) => h('td', { class: i === 5 ? 'st st-' + r.status : undefined }, c)))))]));
  }
  function download(name, type, body) {
    const a = h('a', { href: URL.createObjectURL(new Blob([body], { type })), download: name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  /* A leading = + - @ would run as a formula in Excel. */
  const q = v => { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };

  function draw() {
    document.documentElement.lang = st.lang;
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t()[e.dataset.t]; });
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === st.lang));
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === st.tab));
    const sm = $('#sample');
    sm.replaceChildren(...Object.entries(Samples).map(([k, v]) => h('option', { value: k }, v.name)), ...(st.sample ? [] : [h('option', { value: '' }, t().custom)]));
    sm.value = st.sample;
    drawSvg(); $('#gate').replaceChildren(...gate()); $('#panel').replaceChildren(...(st.tab === 'fail' ? failPanel() : editPanel())); sheet();
  }

  async function readPhoto(file) {
    if (location.protocol === 'file:') return msg(t().needServer);
    msg(t().reading); $('#upload').disabled = true;
    try {
      const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
      const res = await fetch('/api/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mime: file.type, data: url.split(',')[1] }) });
      const g = await res.json();
      if (!res.ok) throw new Error(g.error);
      if (Array.isArray(g.nodes)) g.nodes.forEach(n => { if (n) n.y *= 0.64; });   // image scale 0-1000 to the 1000 x 640 board
      if (!Engine.normalise(g).nodes.length) throw new Error(t().empty);
      st.sample = ''; load(g, false, url);
    } catch (e) { msg(`${t().readFail} ${e.message || ''}`); } finally { $('#upload').disabled = false; }
  }

  $('#sample').onchange = e => { if (e.target.value) { st.sample = e.target.value; load(Samples[st.sample], true); } };
  $('#upload').onclick = () => $('#img').click();
  $('#open').onclick = () => $('#json').click();
  $('#img').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) readPhoto(f); };
  $('#json').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const g = JSON.parse(await f.text()); if (!Engine.normalise(g).nodes.length) throw 0; st.sample = ''; load(g, false); } catch { msg(t().badFile); }
  };
  $('#save').onclick = () => download('valvewise-diagram.json', 'application/json', JSON.stringify(st.g, null, 2));
  $('#run').onclick = () => { st.rows = Engine.study(st.g); sheet(); };
  $('#csv').onclick = () => download('valvewise-worksheet.csv', 'text/csv', '\ufeff' + [heads(), ...st.rows.map(cells), [t().draft]].map(r => r.map(q).join(',')).join('\r\n'));
  $('#print').onclick = () => print();
  document.querySelectorAll('[data-lang]').forEach(b => { b.onclick = () => { st.lang = b.dataset.lang; draw(); }; });
  document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { clearTimeout(st.timer); st.tab = b.dataset.tab; st.run = null; st.link = null; draw(); }; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && st.link) { st.link = null; draw(); } });
  load(Samples.reactor, true);
})();
