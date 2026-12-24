/* Page shell: tabs, title block, files and language. */
(function () {
  'use strict';
  const { st, t, $, h, msg, load } = App;
  const VIEWS = { diagram: 'vDiagram', sheet: 'study', matrix: 'vMatrix', actions: 'vActions', report: 'vReport' };

  App.download = (name, type, body) => {
    const a = h('a', { href: URL.createObjectURL(new Blob([body], { type })), download: name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  function show(view) {
    clearTimeout(st.timer);
    if (st.run) st.shown = st.run.events.length;
    st.view = view; st.link = null; App.draw();
  }
  App.draw = () => {
    const w = t();
    document.documentElement.lang = st.lang; document.title = `${st.meta.title} | Valvewise`;
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = w[e.dataset.t]; });
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === st.lang));
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === st.tab));
    const n = App.totals(), count = { sheet: n.gap, actions: n.open };
    $('#views').replaceChildren(...Object.entries(VIEWS).map(([k, v]) => h('button', { 'aria-current': st.view === k ? 'page' : undefined, onclick: () => show(k) },
      [w[v], count[k] > 0 && h('span', { class: 'count' + (k === 'sheet' ? ' warn' : '') }, String(count[k]))])));
    $('#state').textContent = st.ok ? w.stOk : w.stNo; $('#state').className = 'chip ' + (st.ok ? 'good' : 'warn');
    $('#undo').disabled = !st.undo.length; $('#redo').disabled = !st.redo.length;
    $('#sample').replaceChildren(...Object.entries(Samples).map(([k, v]) => h('option', { value: k }, v.name)), ...(st.sample ? [] : [h('option', { value: '' }, w.custom)]));
    $('#sample').value = st.sample;
    document.querySelectorAll('[data-meta]').forEach(e => { if (e !== document.activeElement) e.value = st.meta[e.dataset.meta]; });
    const dia = st.view === 'diagram';
    $('#diagram').hidden = !dia; $('#page').hidden = dia;
    if (dia) App.diagram.draw(); else $('#page').replaceChildren(...App.views[st.view]());
  };

  const safe = () => (!st.actions.length && !Object.keys(st.ratings).length && !st.undo.length) || confirm(t().replace);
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
      load(g, false, { photo: url });
    } catch (e) { msg(`${t().readFail} ${e.message || ''}`); } finally { $('#upload').disabled = false; }
  }

  $('#sample').onchange = e => { const k = e.target.value; if (k && safe()) load(Samples[k], true, { sample: k }); else App.draw(); };
  $('#upload').onclick = () => { if (safe()) $('#img').click(); };
  $('#open').onclick = () => { if (safe()) $('#json').click(); };
  $('#img').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) readPhoto(f); };
  $('#json').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    /* A file may come from someone else, so it opens unconfirmed. */
    try { const p = JSON.parse(await f.text()); if (!Engine.normalise(p.diagram || p).nodes.length) throw 0; load(p, false); } catch { msg(t().badFile); }
  };
  $('#save').onclick = () => App.download('valvewise-study.json', 'application/json', JSON.stringify(App.pack(), null, 2));
  $('#undo').onclick = App.undo; $('#redo').onclick = App.redo;
  document.querySelectorAll('[data-meta]').forEach(e => { e.onchange = () => { st.meta[e.dataset.meta] = e.value; App.save(); App.draw(); }; });
  document.querySelectorAll('[data-lang]').forEach(b => { b.onclick = () => { st.lang = b.dataset.lang; App.draw(); }; });
  document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { clearTimeout(st.timer); st.tab = b.dataset.tab; st.run = null; st.link = null; App.draw(); }; });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && st.link) { st.link = null; App.draw(); }
    if (!(e.ctrlKey || e.metaKey) || /INPUT|SELECT/.test(document.activeElement.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'z' || k === 'y') { e.preventDefault(); if (k === 'y' || e.shiftKey) App.redo(); else App.undo(); }
  });

  const old = App.stored();
  if (old && Engine.normalise(old.diagram).nodes.length) load(old, old.confirmed === true, { sample: Samples[old.sample] ? old.sample : '' });
  else load(Samples.reactor, true, { sample: 'reactor' });
})();
