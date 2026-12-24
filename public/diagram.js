/* The diagram and its side panel: failures and editing. */
(function () {
  'use strict';
  const { st, t, node, $, h, s, select, msg, toast, changed, touched, guards, devText, causeText } = App, { say } = Words;

  const HALF = { vessel: [58, 72], source: [40, 17], sink: [40, 17], pump: [25, 25], exchanger: [27, 27], valve: [25, 17], relief: [25, 17] };
  const half = n => HALF[n.type] || [22, 22];
  /* Contents of a live vessel. Values slide from the last drawn state to the new one. */
  const was = {}, slide = (key, to) => { const from = key in was ? was[key] : to; was[key] = to; return `--a:${from}px;--b:${to}px`; };
  const BODY = { true: 'M-47 -46C-47 -80 47 -80 47 -46V34C47 65 -47 65 -47 34Z', false: 'M-54 -46C-54 -80 54 -80 54 -46V46C54 80 -54 80 -54 46Z' };
  function contents(n, jacket, p, i) {
    const y = p.level > 0 ? -44 : p.level < 0 ? 40 : 12, d = BODY[!!jacket];
    let wave = 'M-140 0'; for (let x = -140; x < 140; x += 40) wave += 'q10 -5 20 0t20 0';
    const hot = p.temp > 0 ? ' hot' : p.temp < 0 ? ' cold' : '';
    return [s('clipPath', { id: 'body' + i }, s('path', { d })), s('g', { 'clip-path': `url(#body${i})`, class: 'liquid' + hot }, s('g', { class: 'rise', style: slide('v' + i + n.id, y) }, [s('path', { class: 'wave', d: wave + 'V160H-140Z' }),
      ...(p.temp > 0 ? [-32, -14, 6, 22, 36].map((x, j) => s('circle', { class: 'bubble', cx: x, cy: 40, r: 2.5 + j % 3, style: `animation-delay:${-j * 0.37}s` })) : [])])),
      p.pressure > 0 && s('path', { class: 'squeeze', d })];
  }
  function shape(n, jacket, p, i) {
    const c = { class: 'shape' }, open = { class: 'shape open' };
    switch (n.type) {
      case 'vessel': return [jacket && s('path', { ...c, class: 'shape jacket', d: 'M-59 -18V40C-59 85 59 85 59 40V-18Z' }),
        s('path', { ...c, d: BODY[!!jacket] }), ...(p ? contents(n, jacket, p, i) : []),
        s('path', { ...open, class: 'shape open seam', d: jacket ? 'M-47 -46H47M-47 34H47' : 'M-54 -46H54M-54 46H54' }),
        s('text', { y: -4, class: 'tag' }, n.id), s('text', { y: 14, class: 'name' }, n.label)].filter(Boolean);
      case 'valve': return [s('path', { ...c, d: 'M0 0V-20M-12 -20A12 10 0 0 1 12 -20Z' }), s('path', { ...c, d: 'M-25 -17V17L25 -17V17Z' })];
      case 'relief': return [s('path', { ...c, d: 'M-25 -17V17L25 -17V17Z' }), s('path', { ...open, d: 'M0 0V-24M-9 -19L9 -25' })];
      case 'pump': return [p && p.flow >= 0 && !p.dry && s('circle', { class: 'spin' + (p.flow > 0 ? ' fast' : ''), r: 31 }), s('circle', { ...c, r: 25 }), s('path', { ...open, d: 'M-13 -21L25 0L-13 21' })].filter(Boolean);
      case 'exchanger': return [s('circle', { ...c, r: 27 }), s('path', { ...open, d: 'M-27 0H-13L-5 -13L5 13L13 0H27' })];
      case 'source': return [s('path', { ...c, d: 'M-40 -17H26L40 0L26 17H-40Z' })];
      case 'sink': return [...(p && p.vent ? [-24, -8, 10, 26].map((x, j) => s('circle', { class: 'puff', cx: x, cy: -20, r: 7 + j % 2 * 3, style: `animation-delay:${-j * 0.45}s` })) : []), s('path', { ...c, d: 'M-40 -17H40V17H-40L-26 0Z' })];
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

  /* ---- what part of the board is visible ---- */
  function bounds(g) {
    if (!g.nodes.length) return [0, 0, 1000, 640];
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const n of g.nodes) { const [w, hh] = half(n); a = Math.min(a, n.x - w - 34); b = Math.min(b, n.y - hh - 38); c = Math.max(c, n.x + w + 34); d = Math.max(d, n.y + hh + (n.type === 'vessel' ? 26 : 56)); }
    return [a, b, c - a, d - b];
  }
  function fit() { st.box = st.photo ? [0, 0, 1000, 640] : bounds(st.g); }
  function zoom(k) {
    const [x, y, w, hh] = st.box, all = bounds(st.g), nw = Math.min(2400, Math.max(250, w * k)), f = nw / w;
    if (k > 1 && nw > all[2] * 1.6 && nw > 1600) return;
    st.box = [x + w * (1 - f) / 2, y + hh * (1 - f) / 2, nw, hh * f]; view();
  }
  const view = () => $('#svg').setAttribute('viewBox', st.box.map(v => Math.round(v * 10) / 10).join(' '));
  /* A free place for a new part: inside the visible area, clear of parts and pipes, close to the part it serves. */
  function spot(type, near) {
    const [x, y, w, hh] = st.box, dy = type === 'vessel' ? 100 : 50, at = id => st.g.nodes.find(n => n.id === id), segs = [], ok = [];
    for (const e of st.g.edges) { const p = route(at(e.from), at(e.to), e.role).d.slice(1).split('L').map(q => q.split(' ').map(Number)); p.slice(1).forEach((q, i) => segs.push([p[i], q])); }
    const clear = (a, b, all) => st.g.nodes.every(n => Math.abs(n.x - a) > half(n)[0] + 48 || Math.abs(n.y - b) > dy + half(n)[1])
      && (!all || segs.every(([p, q]) => Math.max(p[0], q[0]) < a - 40 || Math.min(p[0], q[0]) > a + 40 || Math.max(p[1], q[1]) < b - 32 || Math.min(p[1], q[1]) > b + 44));
    for (let b = Math.max(dy, y + dy); b < Math.min(600, y + hh - 30); b += 10) for (let a = Math.max(70, x + 50); a < Math.min(940, x + w - 50); a += 10) ok.push([Math.round(a / 10) * 10, Math.round(b / 10) * 10]);
    const pick = all => ok.filter(c => clear(...c, all)).sort((c, d) => (near ? Math.hypot(c[0] - near.x, c[1] - near.y) - Math.hypot(d[0] - near.x, d[1] - near.y) : 0))[0];
    const c = pick(true) || pick(false) || [440, 60]; return { x: c[0], y: c[1] };
  }

  /* mode: undefined = working diagram, 'report' = still copy with gaps marked, 'thumb' = small preview of a sample */
  /* True for a process pipe downstream of a reactor: it carries product, not feed. */
  function made(g, e, seen = new Set()) {
    if (e.role !== 'process' || seen.has(e)) return false; seen.add(e);
    const n = g.nodes.find(x => x.id === e.from); return !!n && (!!n.exothermic || g.edges.some(x => x.to === e.from && made(g, x, seen)));
  }
  /* What a supply, outlet or vessel holds, as a class name for its colour. */
  function holds(g, n) {
    if (n.type === 'vessel') return n.exothermic ? 'reactor' : '';
    const e = n.type === 'source' ? g.edges.find(x => x.from === n.id) : n.type === 'sink' ? g.edges.find(x => x.to === n.id) : null; if (!e) return '';
    return { cooling: 'cool', heating: 'hot', relief: 'flare' }[e.role] || (n.type === 'source' ? 'feed' : 'out');
  }
  function drawing(svg, mode, graph, play) {
    const g = graph || st.g, by = new Map(g.nodes.map(n => [n.id, n])), live = !mode, anim = live || mode === 'home', pre = live ? '' : 'h';   // 'home' = the animated demo
    svg.replaceChildren();
    if (!live) svg.setAttribute('viewBox', bounds(g).join(' '));
    if (live) {
      svg.append(s('defs', {}, s('pattern', { id: 'dots', width: 20, height: 20, patternUnits: 'userSpaceOnUse' }, s('circle', { cx: 10, cy: 10, r: 1, class: 'dot' }))), s('rect', { x: -2000, y: -2000, width: 5000, height: 5000, fill: 'url(#dots)' }));
      if (st.photo) svg.append(s('image', { href: st.photo, x: 0, y: 0, width: 1000, height: 640, preserveAspectRatio: 'none', opacity: st.ok ? 0.12 : 0.35 }));
    }
    const run = live ? st.run : play ? play.run : null, ev = run ? run.events.slice(0, live ? st.shown : play.shown) : [], lit = new Set(ev.map(e => e.node)), now = ev[ev.length - 1];
    const pairs = new Map();   // pipe between two parts -> does the effect travel with the pipe?
    for (const e of ev) if (e.cause !== null) { const p = run.events[e.cause].node; if (p !== e.node) { pairs.set(p + '\n' + e.node, true); pairs.set(e.node + '\n' + p, false); } }
    const lines = g.edges.map(e => { const k = e.from + '\n' + e.to, on = e.role !== 'signal' && pairs.has(k); return { e, on, ahead: pairs.get(k), r: route(by.get(e.from), by.get(e.to), e.role) }; }).sort((a, b) => a.on - b.on);
    const pl = anim ? Live.plant(g, ev) : null, guard = new Map(ev.flatMap(e => e.safeguards.map(k => [k.id, k.type])));
    if (anim) svg.style.setProperty('--now', -(performance.now() % 100000) + 'ms');   // keeps motion smooth across redraws
    const dim = on => (run && !on ? ' dim' : '');
    for (const { e, on, r } of lines) svg.append(s('path', { class: `pipe ${e.role}${made(g, e) ? ' made' : ''}${on ? ' lit' : ''}${dim(on)}`, d: r.d }));
    if (anim) for (const { e, on, r } of lines) { const f = pl.pipes[g.edges.indexOf(e)]; if (f !== null && f >= 0) svg.append(s('path', { class: `fluid ${e.role}${made(g, e) ? ' made' : ''}${f > 0 ? ' fast' : ''}${on ? ' lit' : ''}${dim(on)}`, d: r.d })); }
    if (now && now.cause !== null) for (const { e, on, ahead, r } of lines) { const p = run.events[now.cause].node; if (on && (e.from === p && e.to === now.node || e.to === p && e.from === now.node)) svg.append(s('path', { class: 'pulse' + (ahead ? '' : ' rev'), d: r.d, pathLength: 100 })); }
    for (const { e, on, r } of lines) if (e.role !== 'signal') svg.append(s('path', { class: 'arrow' + (on ? ' lit' : '') + dim(on), d: r.arrow }));
    const bad = new Set(live && !st.ok ? Engine.check(g).filter(i => i.code !== 'norelief').map(i => i.node) : []);
    const gaps = new Set(mode === 'report' ? App.hazards().filter(r => r.event.gap).map(r => r.event.node) : []);
    for (const n of g.nodes) {
      const [w, hh] = half(n), can = live && st.tab === 'fail' && st.ok && Engine.FAILURES[n.type], up = n.type === 'valve' || n.type === 'relief' ? 18 : 8;
      const jacket = n.type === 'vessel' && g.edges.some(e => e.to === n.id && (e.role === 'cooling' || e.role === 'heating'));
      const cls = ['node', n.type, holds(g, n), can && 'can', (lit.has(n.id) || gaps.has(n.id)) && 'lit', run && run.node === n.id && 'origin', run && !lit.has(n.id) && !guard.has(n.id) && !(pl && pl.nodes[n.id].vent) && 'dim', guard.has(n.id) && 'guard', guard.get(n.id) === 'trip' && 'acts', bad.has(n.id) && 'issue', n.off && 'off', live && st.sel === n.id && !run && 'sel'].filter(Boolean).join(' ');
      const act = live ? { tabindex: 0, role: 'button', 'data-id': n.id, 'data-k': 'n' + n.id, 'aria-label': `${n.id}, ${t().types[n.type]}${n.label ? ', ' + n.label : ''}${n.off ? ', ' + t().offList : ''}` } : {};
      const k = s('g', { class: cls, transform: `translate(${n.x} ${n.y})`, ...act }, [s('rect', { class: 'halo', x: -w - 8, y: -hh - up, width: 2 * w + 16, height: 2 * hh + up + 8, rx: 8 }), ...shape(n, jacket, pl && pl.nodes[n.id], pre + g.nodes.indexOf(n))]);
      if (n.off) k.append(s('path', { class: 'cross', d: `M${-w} ${-hh}L${w} ${hh}M${w} ${-hh}L${-w} ${hh}` }));
      if (n.type !== 'vessel') {
        k.append(s('text', { class: 'tag under', y: hh + 23 }, n.id));
        const name = n.off ? t().offList : [n.label, n.set !== undefined && mode !== 'thumb' && `${n.set} ${t().units[n.type === 'relief' ? 'pressure' : n.param]}`].filter(Boolean).join(', ');
        if (name) k.append(s('text', { class: 'name under', y: hh + 39 }, name));
      }
      if (live) {
        k.addEventListener('pointerdown', e => grab(e, n));
        k.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(n.id); } });
      }
      svg.append(k);
    }
    const count = {};
    for (const e of ev) {
      const n = by.get(e.node), [w, hh] = half(n), i = count[e.node] = (count[e.node] || 0) + 1;
      svg.append(s('g', { transform: `translate(${n.x - w - 4 + (i - 1) * 27} ${n.y - hh - 4})`, 'pointer-events': 'none' }, s('g', { class: 'badge' + (e === now ? ' now' : '') }, [s('circle', { r: 12 }), s('text', { y: 5 }, String(e.i + 1))])));
    }
  }
  /* ---- gauges and alarm panel under the diagram ---- */
  const opsText = (id, p) => { const o = (node(id).ops || {})[p]; return o && o[0] !== null && o[1] !== null ? h('small', {}, t().opsLine(o[0], o[1], t().units[p])) : null; };
  function dial(id, param, v) {
    const w = t(), arc = (a, b) => { const q = d => [60 - 44 * Math.cos(d * Math.PI / 180), 58 - 44 * Math.sin(d * Math.PI / 180)].map(x => x.toFixed(1)).join(' '); return `M${q(a)}A44 44 0 0 1 ${q(b)}`; };
    const to = v * 62, key = 'dial' + id + param, from = key in was ? was[key] : to; was[key] = to;
    return h('figure', { class: v ? 'dial off' + (v > 0 ? ' high' : ' low') : 'dial' }, [s('svg', { viewBox: '0 0 120 66', 'aria-hidden': 'true' }, [s('path', { class: 'z', d: arc(2, 54) }), s('path', { class: 'z mid', d: arc(60, 120) }), s('path', { class: 'z top', d: arc(126, 178) }),
      s('g', { class: 'needle', style: `--a:${from}deg;--b:${to}deg` }, s('path', { d: 'M57 58L60 22L63 58Z' })), s('circle', { cx: 60, cy: 58, r: 5 })]),
      h('figcaption', {}, [w.params[param], ' ', h('b', {}, v > 0 ? w.high : v < 0 ? w.low : w.normal)]), opsText(id, param)].filter(Boolean));
  }
  function desk() {
    const w = t(), ev = st.run ? st.run.events.slice(0, st.shown) : [], pl = Live.plant(st.g, ev), isV = id => { const n = node(id); return n && n.type === 'vessel'; };
    const last = [...ev].reverse().find(e => isV(e.node)), v = last ? last.node : isV(st.sel) ? st.sel : (st.g.nodes.find(n => n.type === 'vessel') || {}).id;
    const now = ev[ev.length - 1], fresh = now && (now.param === 'flow' ? now.dir === 'low' : now.param === 'lift' || now.param === 'dry' || now.dir === 'high') ? now.param : '';
    $('#desk').replaceChildren(...(v ? [h('div', { class: 'dials', role: 'group', 'aria-label': v }, [h('h4', {}, v), ...['temp', 'pressure', 'level'].map(p => dial(v, p, pl.nodes[v][p]))])] : []),
      h('ul', { class: 'tiles', 'aria-label': w.alarms }, Object.entries(w.tiles).map(([k, x]) => h('li', { class: pl.alarms[k] ? (k === fresh ? 'on fresh' : 'on') : undefined }, x))));
  }
  function drawSvg() { App.keep(() => drawing($('#svg'))); view(); desk(); }

  /* ---- pointer ---- */
  function grab(e, n) {
    e.stopPropagation();
    const m = $('#svg').getScreenCTM().inverse(), at = ev => new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m), p0 = at(e), x0 = n.x, y0 = n.y;
    let moved = false;
    const move = ev => {
      if (st.tab !== 'edit' || st.link) return;
      const p = at(ev);
      if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 5) return;
      moved = true;
      n.x = Math.round(Math.min(960, Math.max(40, x0 + p.x - p0.x)) / 10) * 10; n.y = Math.round(Math.min(600, Math.max(30, y0 + p.y - p0.y)) / 10) * 10; drawSvg();
    };
    follow(move, ev => { if (moved) touched(); else if (ev.type === 'pointerup') choose(n.id); });
  }
  function follow(move, done) {
    const up = ev => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); done(ev); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  /* Drag the empty board to pan. A plain click on it clears the selection. */
  $('#svg').addEventListener('pointerdown', e => {
    if (e.button) return;
    const k = $('#svg').getScreenCTM().a, [x, y, w, hh] = st.box; let moved = false;
    follow(ev => { const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; st.box = [x - dx / k, y - dy / k, w, hh]; view(); },
      ev => { if (!moved && ev.type === 'pointerup' && !st.link) clear(); });
  });
  $('#svg').addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoom(e.deltaY > 0 ? 1.12 : 0.89); }, { passive: false });

  function clear() { stop(); st.sel = null; st.run = null; st.shown = 0; App.draw(); }
  function choose(id) {
    if (st.link) {
      const from = st.link; st.link = null;
      if (from === id) return App.draw();
      st.g.edges.push({ from, to: id, role: st.linkRole }); st.g = Engine.normalise(st.g); return changed();
    }
    st.sel = id;
    if (st.tab === 'fail') { stop(); st.run = null; st.shown = 0; }
    App.draw();
  }

  /* ---- playback ---- */
  function stop() { clearTimeout(st.timer); st.playing = false; }
  function start(id, mode) {
    stop();
    Object.assign(st, { view: 'diagram', tab: 'fail', sel: id, run: Engine.trace(st.g, id, mode), shown: 1 });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) st.shown = Live.end(st.run.events); else play();
    App.draw();
  }
  function play() {
    clearTimeout(st.timer); st.playing = true;
    st.timer = setTimeout(() => {
      if (!st.run) return stop();
      const all = st.run.events, to = st.shown < Live.end(all) ? Live.end(all) : all.length;
      if (st.shown < to) st.shown++;
      if (st.shown < to) play(); else stop();
      drawSvg(); panel();
    }, 950);
  }
  function go(n) { stop(); st.shown = Math.min(st.run.events.length, Math.max(1, n)); drawSvg(); panel(); }

  /* ---- failure panel ---- */
  const layers = ev => h('div', { class: 'layers' }, ['indicator', 'alarm', 'trip', 'relief'].map(k => {
    const got = ev.safeguards.filter(x => x.type === k).map(x => x.id).join(', ');
    return h('div', { class: got ? 'on' : undefined }, [h('span', {}, t().types[k]), h('b', {}, got || '–')]);
  }));
  const gapButton = r => h('button', { class: 'row', 'data-k': 'g' + Engine.key(r), onclick: () => start(r.node, r.mode) }, h('span', {}, [h('b', {}, t().at(r.event.node, devText(r.event))), h('small', {}, causeText(r))]));
  const nextStep = () => h('button', { class: 'main', 'data-k': 'nextdiagram', onclick: () => App.go('sheet') }, t().nextStep(t().pages.sheet[0]));
  function overview() {
    const w = t(), list = App.hazards().filter(r => r.event.gap);
    const hz = App.hazards(), safe = hz.filter(r => r.event.trip).length, part = hz.length ? safe / hz.length * 100 : 0;
    const ring = hz.length > 0 && h('div', { class: 'shield' + (part === 100 ? ' full' : '') }, [s('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, [s('circle', { cx: 50, cy: 50, r: 42 }), part > 0 && s('circle', { class: 'got', cx: 50, cy: 50, r: 42, pathLength: 100, 'stroke-dasharray': `${part} 100` }), s('text', { x: 50, y: 60 }, `${safe}/${hz.length}`)]), h('p', {}, w.shielded(safe, hz.length))]);
    if (!list.length) return [ring, h('p', { class: 'ok' }, w.noGaps), h('p', { class: 'hint' }, w.orPick), nextStep()].filter(Boolean);
    return [ring, h('h3', {}, [w.gapList + ' ', h('span', { class: 'count warn' }, String(list.length))]), h('p', { class: 'hint' }, w.goal), h('div', { class: 'list' }, list.map(gapButton)), nextStep()].filter(Boolean);
  }
  function player() {
    const w = t(), n = st.run.events.length, end = st.shown >= n, held = !st.playing && st.shown >= Live.end(st.run.events);
    return h('div', { class: 'player' }, [h('button', { 'data-k': 'back', disabled: st.shown <= 1, onclick: () => go(st.shown - 1) }, w.back),
      h('button', { 'data-k': 'play', class: 'main', onclick: () => { if (st.playing) { stop(); panel(); } else { if (held) st.shown = 1; play(); drawSvg(); panel(); } } }, st.playing ? w.pause : held ? w.again : w.play),
      h('button', { 'data-k': 'next', disabled: end, onclick: () => go(st.shown + 1) }, w.next)]);
  }
  function failPanel() {
    const n = st.sel && node(st.sel), w = t(), out = [];
    if (!st.ok) return [];
    if (!n) return overview();
    out.push(h('div', { class: 'crumb' }, [h('button', { class: 'text', 'data-k': 'all', onclick: clear }, '← ' + w.allGaps)]), h('h3', {}, n.label ? `${n.id}, ${n.label}` : n.id));
    if (n.type === 'relief' || Engine.INSTRUMENTS.includes(n.type)) {
      if (n.off) out.push(h('p', { class: 'gap' }, w.isOff));
      return out.concat(h('button', { 'data-k': 'off', onclick: () => { if (n.off) delete n.off; else n.off = true; touched(); } }, n.off ? w.on : w.off));
    }
    if (n.type === 'vessel') {
      const hz = App.hazards().filter(r => r.event.node === n.id), by = new Map();
      hz.forEach(r => { const k = devText(r.event); by.set(k, (by.get(k) || []).concat(r)); });
      out.push(h('p', { class: 'hint' }, hz.length ? w.causes : w.noCauses));
      for (const [k, list] of by) out.push(h('div', { class: 'group' }, [h('h4', {}, k), layers(list[0].event), h('div', { class: 'list' }, list.map(r => h('button', { class: 'row', onclick: () => start(r.node, r.mode) }, [h('span', {}, causeText(r)), r.event.gap && h('span', { class: 'chip warn' }, w.sGap)])))]));
      return out;
    }
    const modes = Engine.FAILURES[n.type];
    if (!modes) return out.concat(h('p', { class: 'hint' }, w.noFail));
    out.push(h('div', { class: 'modes' }, modes.map(m => h('button', { 'data-k': 'm' + m, class: st.run ? '' : 'main', 'aria-pressed': st.run ? String(st.run.mode === m) : undefined, onclick: () => start(n.id, m) }, `${w.ifx} ${n.id} ${w.modes[m]}`))));
    if (!st.run) return out;
    const all = st.run.events;
    out.push(h('ol', { class: 'chain' }, all.map(e => h('li', {}, h('button', { 'data-k': 's' + e.i, class: (e.i < st.shown ? 'done' : '') + (e.i >= Live.end(all) ? ' whatif' : ''), 'aria-current': e.i === st.shown - 1 ? 'step' : undefined, onclick: () => go(e.i + 1) }, [h('b', {}, String(e.i + 1)), h('span', {}, [say(st.lang, e), ...e.safeguards.filter(k => k.type === 'trip').map(k => h('small', { class: 'acts' }, w.acts(k.id)))])])))), player());
    if (st.shown < Live.end(all)) return out;
    if (Live.end(all) < all.length) {
      const trips = all[Live.end(all) - 1].safeguards.filter(k => k.type === 'trip').map(k => k.id).join(', ');
      return out.concat(h('div', { class: 'ok saved' }, [h('h4', {}, w.stopped(trips)), h('p', {}, st.shown < all.length ? w.whatif : w.nogap)]));
    }
    const gaps = all.filter(e => e.gap);
    for (const g of gaps) out.push(h('div', { class: 'gap' }, [h('h4', {}, `${w.gap}: ${w.at(g.node, devText(g))}`), layers(g), h('p', {}, `${w.suggest} ${g.node}, ${w.params[Engine.deviation(g).param]}?`), h('button', { class: 'main', onclick: () => addTrip(g) }, w.addTrip)]));
    if (!gaps.length) out.push(h('p', { class: 'ok' }, all.some(e => e.hazard) ? w.nogap : w.nohaz));
    return out;
  }

  /* Closing a gap changes the diagram, so it still has to be confirmed before the failure runs again. */
  function addTrip(ev) {
    const v = Engine.deviation(ev), param = v.param, limit = v.word === 'more' ? 'high' : 'low', base = { temp: 'T', pressure: 'P', level: 'L', flow: 'F' }[param] + (limit === 'high' ? 'SH-' : 'SL-') + (ev.node.match(/\d+/) || ['1'])[0];
    let id = base, i = 2; while (node(id)) id = base + '-' + i++;
    const again = [st.run.node, st.run.mode];
    st.g.nodes.push({ id, type: 'trip', label: '', param, limit, ...spot('trip', node(ev.node)) }); st.g.edges.push({ from: ev.node, to: id, role: 'signal' });
    st.g = Engine.normalise(st.g); st.sel = id; changed(); st.again = again; panel(); toast(t().tripAdded(id), t().undo, App.undo);
  }

  /* ---- edit panel ---- */
  function addPart(type) {
    let i = 1; while (node('NEW-' + i)) i++;
    st.g.nodes.push({ id: 'NEW-' + i, type, label: '', ...spot(type) });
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
    const number = (val, fn, label) => h('input', { type: 'number', step: 'any', value: val === undefined || val === null ? '' : val, 'aria-label': label, onchange: e => { fn(e.target.value === '' ? null : +e.target.value); st.g = Engine.normalise(st.g); changed(); } });
    if (n.type === 'vessel') {
      const cell = (p, i) => number(((n.ops || {})[p] || [])[i], v => { n.ops = n.ops || {}; n.ops[p] = n.ops[p] || [null, null]; n.ops[p][i] = v; }, `${w.params[p]}, ${i ? w.opsMax : w.opsNormal}`);
      out.push(h('div', { class: 'ops' }, [h('h4', {}, w.opsTitle), h('span', {}, w.opsNormal), h('span', {}, w.opsMax), ...['temp', 'pressure', 'level'].flatMap(p => [h('span', {}, `${w.params[p]}, ${w.units[p]}`), cell(p, 0), cell(p, 1)])]), h('p', { class: 'hint' }, w.opsHint));
    }
    if (['relief', 'trip', 'alarm'].includes(n.type)) out.push(field(`${w.setpoint}, ${w.units[n.type === 'relief' ? 'pressure' : n.param]}`, number(n.set, v => { if (v === null) delete n.set; else n.set = v; }, w.setpoint)));
    if (Engine.INSTRUMENTS.includes(n.type)) {
      out.push(field(w.measures, select(w.params, n.param, v => { n.param = v; delete n.set; changed(); })));
      if (n.type !== 'indicator') out.push(field(w.limit, select(w.limits, n.limit, v => { n.limit = v; changed(); })));
    }
    out.push(h('h4', {}, w.links), h('ul', { class: 'links' }, st.g.edges.filter(e => e.from === n.id || e.to === n.id).map(e => h('li', {}, [h('span', {}, `${e.from} → ${e.to} (${w.roles[e.role]})`),
      h('button', { 'aria-label': `${w.remove} ${e.from} → ${e.to}`, onclick: () => { st.g.edges = st.g.edges.filter(x => x !== e); changed(); } }, '×')]))),
      h('div', { class: 'addrow' }, [select(w.roles, st.linkRole, v => { st.linkRole = v; }, w.role), h('button', { onclick: () => { st.link = n.id; App.draw(); } }, w.link)]),
      h('button', { onclick: () => { st.g.nodes = st.g.nodes.filter(x => x !== n); st.g.edges = st.g.edges.filter(e => e.from !== n.id && e.to !== n.id); st.sel = null; changed(); toast(w.deleted(n.id), w.undo, App.undo); } }, w.del),
      h('hr'), addRow);
    return out;
  }
  function gate() {
    const w = t();
    if (st.ok || !st.g.nodes.length) return [];
    const iss = Engine.check(st.g).slice(0, 8), out = [h('p', {}, w.needConfirm)];
    if (iss.length) out.push(h('ul', {}, iss.map(i => h('li', {}, `${i.node} ${w.issues[i.code]}`))));
    out.push(h('button', { class: 'main', onclick: () => { const again = st.again; st.again = null; $('#toast').hidden = true; st.ok = true; st.tab = 'fail'; st.link = null; st.sel = null; App.save(); if (again && node(again[0]) && (Engine.FAILURES[node(again[0]).type] || []).includes(again[1])) start(...again); else App.draw(); } }, st.again ? w.confirmRun : w.confirm));
    return out;
  }
  function panel() { $('#gate').replaceChildren(...gate()); App.keep(() => $('#panel').replaceChildren(...(st.tab === 'fail' ? failPanel() : editPanel()))); }

  App.diagram = { made, shape, route, half, draw() { drawSvg(); panel(); }, drawing, start, stop, fit, zoom };
})();
