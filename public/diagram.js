/* The diagram and its side panel: failures and editing. */
(function () {
  'use strict';
  const { st, t, node, $, h, s, select, msg, changed, touched, guards, devText, causeText } = App, { say } = Words;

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
    const sg = Math.sign(hor ? last[0] - prev[0] : last[1] - prev[1]) || 1, w = 5, l = 10;
    const [x, y] = hor ? [last[0] - sg * (bb[0] + 2), last[1]] : [last[0], last[1] - sg * (bb[1] + 2)];
    return { d: 'M' + p.map(q => q.join(' ')).join('L'), arrow: hor ? `M${x} ${y}L${x - sg * l} ${y - w}V${y + w}Z` : `M${x} ${y}L${x - w} ${y - sg * l}H${x + w}Z` };
  }

  /* plain = a still copy for the report */
  function drawing(svg, plain) {
    svg.replaceChildren();
    if (st.photo && !plain) svg.append(s('image', { href: st.photo, x: 0, y: 0, width: 1000, height: 640, preserveAspectRatio: 'none', opacity: st.ok ? 0.12 : 0.35 }));
    const run = plain ? null : st.run, ev = run ? run.events.slice(0, st.shown) : [], lit = new Set(ev.map(e => e.node));
    const pairs = new Set(ev.filter(e => e.cause !== null).flatMap(e => { const p = run.events[e.cause].node; return [p + '\n' + e.node, e.node + '\n' + p]; }));
    const lines = st.g.edges.map(e => ({ e, on: e.role !== 'signal' && pairs.has(e.from + '\n' + e.to), r: route(node(e.from), node(e.to), e.role) })).sort((a, b) => a.on - b.on);
    for (const { e, on, r } of lines) svg.append(s('path', { class: `pipe ${e.role}${on ? ' lit' : ''}`, d: r.d }));
    for (const { e, on, r } of lines) if (e.role !== 'signal') svg.append(s('path', { class: 'arrow' + (on ? ' lit' : ''), d: r.arrow }));
    const bad = new Set(st.ok ? [] : Engine.check(st.g).filter(i => i.code !== 'norelief').map(i => i.node));
    const gaps = new Set(plain ? App.hazards().filter(r => r.event.gap).map(r => r.event.node) : []);
    for (const n of st.g.nodes) {
      const [w, hh] = half(n), can = !plain && st.tab === 'fail' && st.ok && Engine.FAILURES[n.type];
      const cls = ['node', can && 'can', (lit.has(n.id) || gaps.has(n.id)) && 'lit', run && run.node === n.id && 'origin', bad.has(n.id) && 'issue', n.off && 'off', !plain && st.sel === n.id && 'sel'].filter(Boolean).join(' ');
      const act = plain ? {} : { tabindex: 0, role: 'button', 'data-id': n.id, 'aria-label': `${n.id}, ${t().types[n.type]}${n.label ? ', ' + n.label : ''}${n.off ? ', ' + t().offList : ''}` };
      const k = s('g', { class: cls, transform: `translate(${n.x} ${n.y})`, ...act }, [s('rect', { class: 'halo', x: -w - 8, y: -hh - 8, width: 2 * w + 16, height: 2 * hh + 16, rx: 6 }), ...shape(n)]);
      if (n.off) k.append(s('path', { class: 'cross', d: `M${-w} ${-hh}L${w} ${hh}M${w} ${-hh}L${-w} ${hh}` }));
      if (n.type !== 'vessel') {
        k.append(s('text', { class: 'tag under', y: hh + 23 }, n.id));
        const name = n.off ? t().offList : n.label;
        if (name) k.append(s('text', { class: 'name under', y: hh + 39 }, name));
      }
      if (!plain) {
        k.addEventListener('pointerdown', e => grab(e, n));
        k.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(n.id); } });
      }
      svg.append(k);
      ev.filter(e => e.node === n.id).forEach((e, i) => svg.append(s('g', { class: 'badge', transform: `translate(${n.x - w + 2 + i * 27} ${n.y - hh - 2})`, 'pointer-events': 'none' },
        [s('circle', { r: 12 }), s('text', { y: 5 }, String(e.i + 1))])));
    }
  }
  function drawSvg() {
    const act = document.activeElement, focus = act && act.dataset ? act.dataset.id : null;
    drawing($('#svg'));
    if (focus) { const k = [...document.querySelectorAll('#svg [data-id]')].find(e => e.dataset.id === focus); if (k) k.focus({ preventScroll: true }); }
  }
  function grab(e, n) {
    const m = $('#svg').getScreenCTM().inverse(), at = ev => new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m), p0 = at(e), x0 = n.x, y0 = n.y;
    let moved = false;
    const move = ev => {
      if (st.tab !== 'edit' || st.link) return;
      const p = at(ev);
      if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 5) return;
      moved = true;
      n.x = Math.round(Math.min(960, Math.max(40, x0 + p.x - p0.x)) / 10) * 10; n.y = Math.round(Math.min(600, Math.max(30, y0 + p.y - p0.y)) / 10) * 10; drawSvg();
    };
    const up = ev => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (moved) touched(); else if (ev.type === 'pointerup') choose(n.id);
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  function choose(id) {
    if (st.link) {
      const from = st.link; st.link = null;
      if (from === id) return App.draw();
      st.g.edges.push({ from, to: id, role: st.linkRole }); st.g = Engine.normalise(st.g); return changed();
    }
    st.sel = id;
    if (st.tab === 'fail') { clearTimeout(st.timer); st.run = null; st.shown = 0; }
    App.draw();
  }
  function start(id, mode) {
    clearTimeout(st.timer);
    Object.assign(st, { view: 'diagram', tab: 'fail', sel: id, run: Engine.trace(st.g, id, mode), shown: 1 });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) st.shown = st.run.events.length; else step();
    App.draw();
  }
  function step() { st.timer = setTimeout(() => { if (st.run && st.shown < st.run.events.length) { st.shown++; drawSvg(); panel(); step(); } }, 750); }

  /* ---- failure panel ---- */
  const layers = ev => h('div', { class: 'layers' }, ['indicator', 'alarm', 'trip', 'relief'].map(k => {
    const got = ev.safeguards.filter(x => x.type === k).map(x => x.id).join(', ');
    return h('div', { class: got ? 'on' : undefined }, [h('span', {}, t().types[k]), h('b', {}, got || '–')]);
  }));
  function failPanel() {
    const n = st.sel && node(st.sel), w = t(), out = [];
    if (!st.ok) return [];
    if (!n) return [h('p', {}, w.pick)];
    out.push(h('h3', {}, n.label ? `${n.id}, ${n.label}` : n.id));
    if (n.type === 'relief' || Engine.INSTRUMENTS.includes(n.type)) {
      if (n.off) out.push(h('p', {}, w.isOff));
      return out.concat(h('button', { onclick: () => { if (n.off) delete n.off; else n.off = true; touched(); } }, n.off ? w.on : w.off));
    }
    if (n.type === 'vessel') {
      const hz = App.hazards().filter(r => r.event.node === n.id), by = new Map();
      hz.forEach(r => { const k = devText(r.event); by.set(k, (by.get(k) || []).concat(r)); });
      out.push(h('p', { class: 'lead' }, hz.length ? w.causes : w.noCauses));
      for (const [k, list] of by) out.push(h('div', { class: 'group' }, [h('h4', {}, k), layers(list[0].event), ...list.map(r => h('button', { class: 'row', onclick: () => start(r.node, r.mode) }, [h('span', {}, causeText(r)), r.event.gap && h('span', { class: 'chip warn' }, w.sGap)]))]));
      return out;
    }
    const modes = Engine.FAILURES[n.type];
    if (!modes) return out.concat(h('p', {}, w.noFail));
    out.push(h('div', { class: 'modes' }, modes.map(m => h('button', { class: 'main', onclick: () => start(n.id, m) }, `${w.ifx} ${n.id} ${w.modes[m]}`))));
    if (!st.run) return out;
    const all = st.run.events;
    out.push(h('ol', { class: 'chain' }, all.slice(0, st.shown).map(e => h('li', {}, [h('b', {}, String(e.i + 1)), h('span', {}, say(st.lang, e))]))));
    if (st.shown < all.length) return out;
    const gaps = all.filter(e => e.gap);
    for (const g of gaps) out.push(h('div', { class: 'gap' }, [h('h4', {}, `${w.gap}: ${say(st.lang, g)}`), h('p', {}, `${w.gapText} ${guards(g)}.`),
      h('p', {}, `${w.suggest} ${g.node}, ${w.params[Engine.deviation(g).param]}?`)]));
    if (!gaps.length) out.push(h('p', { class: 'ok' }, all.some(e => e.hazard) ? w.nogap : w.nohaz));
    const first = gaps[0] || all.find(e => e.hazard);
    if (first) out.push(h('div', {}, [h('h4', {}, `${w.layers}: ${first.node}, ${devText(first)}`), layers(first)]));
    out.push(h('button', { onclick: () => start(st.run.node, st.run.mode) }, w.replay));
    return out;
  }

  /* ---- edit panel ---- */
  function addPart(type) {
    let i = 1; while (node('NEW-' + i)) i++;
    st.g.nodes.push({ id: 'NEW-' + i, type, label: '', x: 440, y: type === 'vessel' ? 100 : 50 });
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
    out.push(h('h4', {}, w.links), h('ul', { class: 'links' }, st.g.edges.filter(e => e.from === n.id || e.to === n.id).map(e => h('li', {}, [h('span', {}, `${e.from} → ${e.to} (${w.roles[e.role]})`),
      h('button', { 'aria-label': `${w.remove} ${e.from} → ${e.to}`, onclick: () => { st.g.edges = st.g.edges.filter(x => x !== e); changed(); } }, '×')]))),
      h('div', { class: 'addrow' }, [select(w.roles, st.linkRole, v => { st.linkRole = v; }, w.role), h('button', { onclick: () => { st.link = n.id; App.draw(); } }, w.link)]),
      h('button', { onclick: () => { st.g.nodes = st.g.nodes.filter(x => x !== n); st.g.edges = st.g.edges.filter(e => e.from !== n.id && e.to !== n.id); st.sel = null; changed(); } }, w.del),
      h('hr'), addRow);
    return out;
  }
  function gate() {
    const w = t();
    if (st.ok || !st.g.nodes.length) return [];
    const iss = Engine.check(st.g).slice(0, 8), out = [h('p', {}, w.needConfirm)];
    if (iss.length) out.push(h('ul', {}, iss.map(i => h('li', {}, `${i.node} ${w.issues[i.code]}`))));
    out.push(h('button', { class: 'main', onclick: () => { st.ok = true; st.tab = 'fail'; st.link = null; st.sel = null; App.save(); App.draw(); } }, w.confirm));
    return out;
  }
  function panel() { $('#gate').replaceChildren(...gate()); $('#panel').replaceChildren(...(st.tab === 'fail' ? failPanel() : editPanel())); }

  App.diagram = { draw() { drawSvg(); panel(); }, drawing, start };
})();
