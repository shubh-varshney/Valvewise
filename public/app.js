/* Page shell: tabs, title block, new study window, files and language. */
(function () {
  'use strict';
  const { st, t, $, h, s, msg, toast, load } = App;
  const VIEWS = { home: 'vHome', build: 'vBuild', diagram: 'vDiagram', sheet: 'study', layers: 'vLayers', actions: 'vActions', report: 'vReport' };

  App.download = (name, type, body) => {
    const a = h('a', { href: URL.createObjectURL(new Blob([body], { type })), download: name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  App.go = show;
  function show(view) {
    App.diagram.stop();
    if (st.run) st.shown = st.run.events.length;
    st.view = view; st.link = null; App.draw(); scrollTo(0, 0);
  }
  App.draw = () => App.keep(() => {
    const w = t();
    document.documentElement.lang = st.lang; document.title = `${st.meta.title} | Valvewise`;
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = w[e.dataset.t]; });
    document.querySelectorAll('[data-label]').forEach(e => { e.title = w[e.dataset.label]; e.setAttribute('aria-label', w[e.dataset.label]); });
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === st.lang));
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === st.tab));
    const n = App.totals(), count = { sheet: n.gap, actions: n.open };
    $('#views').replaceChildren(...Object.entries(VIEWS).map(([k, v]) => h('button', { 'data-k': 'v' + k, 'aria-current': st.view === k ? 'page' : undefined, onclick: () => show(k) },
      [w[v], count[k] > 0 && h('span', { class: 'count' + (k === 'sheet' ? ' warn' : '') }, String(count[k]))])));
    $('#state').textContent = st.ok ? w.stOk : w.stNo; $('#state').className = 'chip ' + (st.ok ? 'good' : 'warn');
    $('#undo').disabled = !st.undo.length; $('#redo').disabled = !st.redo.length;
    document.querySelectorAll('[data-meta]').forEach(e => { if (e !== document.activeElement) e.value = st.meta[e.dataset.meta]; });
    const dia = st.view === 'diagram';
    document.body.classList.toggle('control', dia); $('#diagram').hidden = !dia; $('#page').hidden = dia;
    if (dia) App.diagram.draw(); else $('#page').replaceChildren(...(st.view === 'home' || st.view === 'build' ? [] : [App.head(st.view)]), ...App.views[st.view]());
    $('#page').className = 'page-' + st.view; if ($('#picker').matches(':popover-open')) $('#picker').hidePopover(); if (st.view !== 'home') App.stopDemo(); if (st.view !== 'build') App.build.leave();
  });

  /* ---- new study window ---- */
  const dirty = App.dirty = () => st.actions.length > 0 || st.team.length > 0 || Object.keys(st.ratings).length > 0 || Object.keys(st.lopa).length > 0 || !st.sample || JSON.stringify(st.g) !== JSON.stringify(Engine.normalise(Samples[st.sample]));
  App.openStart = openStart;
  function openStart() {
    const w = t(), box = $('#start');
    App.diagram.stop();
    const cards = Object.entries(Samples).map(([k, g]) => {
      const svg = s('svg', { 'aria-hidden': 'true' }), gaps = Engine.study(Engine.normalise(g)).filter(r => r.event.gap).length;
      App.diagram.drawing(svg, 'thumb', Engine.normalise(g));
      return h('button', { class: 'pickcard', onclick: () => { box.close(); load(g, true, { sample: k }); } }, [svg, h('b', {}, g.name), h('small', {}, w.size(g.nodes.length, gaps))]);
    });
    box.replaceChildren(h('div', { class: 'bar' }, [h('h2', { id: 'startTitle' }, w.startTitle), h('span', { class: 'gapfill' }), h('button', { onclick: () => box.close() }, w.close)]),
      ...(dirty() ? [h('div', { class: 'gap bar' }, [h('p', {}, w.replaceNote(st.meta.title)), h('span', { class: 'gapfill' }), h('button', { onclick: saveFile }, w.save)])] : []),
      h('h3', {}, w.startSample), h('div', { class: 'cards' }, cards), h('h3', {}, w.startOwn),
      h('div', { class: 'cards own' }, [['build', w.vBuild, w.buildNote], ['#img', w.upload, w.photoNote], ['#json', w.open, w.openNote]].map(([id, a, b]) => h('button', { class: 'pickcard', onclick: () => { if (id === 'build') { box.close(); show('build'); } else $(id).click(); } }, [h('b', {}, a), h('small', {}, b)]))));
    box.showModal();
  }
  function saveFile() {
    const name = st.meta.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'study';
    App.download(`valvewise-${name}.json`, 'application/json', JSON.stringify({ ...App.pack(), plant: App.build.data() }, null, 2)); toast(t().saved);
  }

  async function readPhoto(file) {
    $('#start').close();
    if (location.protocol === 'file:') return msg(t().needServer);
    msg(t().reading); $('#new').disabled = true;
    try {
      const url = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
      const res = await fetch('/api/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mime: file.type, data: url.split(',')[1] }) });
      const g = await res.json();
      if (!res.ok) throw new Error(g.error);
      if (Array.isArray(g.nodes)) g.nodes.forEach(n => { if (n) n.y *= 0.64; });   // image scale 0-1000 to the 1000 x 640 board
      if (!Engine.normalise(g).nodes.length) throw new Error(t().empty);
      load(g, false, { photo: url });
    } catch (e) { msg(`${t().readFail} ${e.message || ''}`); } finally { $('#new').disabled = false; }
  }

  $('#logo').onclick = () => show('home'); $('#new').onclick = openStart; $('#save').onclick = saveFile;
  $('#start').addEventListener('click', e => { if (e.target === $('#start')) $('#start').close(); });
  $('#img').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) readPhoto(f); };
  $('#json').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    $('#start').close();
    /* A file may come from someone else, so it opens unconfirmed. */
    try { const p = JSON.parse(await f.text()); if (!Engine.normalise(p.diagram || p).nodes.length) throw 0; App.build.restore(p.plant); load(p, false); } catch { msg(t().badFile); }
  };
  $('#undo').onclick = App.undo; $('#redo').onclick = App.redo;
  $('#zin').onclick = () => App.diagram.zoom(0.8); $('#zout').onclick = () => App.diagram.zoom(1.25); $('#zfit').onclick = () => { App.diagram.fit(); App.draw(); };
  document.querySelectorAll('[data-meta]').forEach(e => { e.onchange = () => { st.meta[e.dataset.meta] = e.value; App.save(); App.draw(); }; });
  document.querySelectorAll('[data-lang]').forEach(b => { b.onclick = () => { st.lang = b.dataset.lang; App.draw(); }; });
  document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { App.diagram.stop(); st.tab = b.dataset.tab; st.run = null; st.shown = 0; st.link = null; App.draw(); }; });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && st.link) { st.link = null; App.draw(); }
    if (!(e.ctrlKey || e.metaKey) || $('#start').open || /INPUT|SELECT/.test(document.activeElement.tagName)) return;
    const k = e.key.toLowerCase();
    if (st.view === 'build') { if (k === 'z' && !e.shiftKey) { e.preventDefault(); App.build.undo(); } return; }
    if (k === 'z' || k === 'y') { e.preventDefault(); if (k === 'y' || e.shiftKey) App.redo(); else App.undo(); }
  });

  const old = App.stored();
  if (old && Engine.normalise(old.diagram).nodes.length) load(old, old.confirmed === true, { sample: Samples[old.sample] ? old.sample : '' });
  else load(Samples.reactor, true, { sample: 'reactor' });
  show('home');
})();
