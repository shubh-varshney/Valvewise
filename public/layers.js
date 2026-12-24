/* Layer check (a simple LOPA) and the study team. The engineer chooses every value; the tool only does the sum. */
(function () {
  'use strict';
  const { st, t, h, select, devText, causeText, hazards, rating, actionFor } = App;
  const big = n => (10 ** n).toLocaleString('en-IN'), years = n => t().inYears(big(n));
  const pick = (opts, val, fn, label) => select({ '': t().choose, ...opts }, val === undefined ? '' : String(val), v => fn(v === '' ? undefined : +v), label);
  const freq = (a, b) => Object.fromEntries(Array.from({ length: b - a + 1 }, (_, i) => [a + i, years(a + i)]));
  /* Example screening values: a cause once in 10 years, alarm response and trip fail 1 in 10, relief valve 1 in 100. */
  const EXAMPLE = { alarm: 1, trip: 1, relief: 2 };

  function set(r, change) {
    const now = App.lopa(r).v, v = { f: now.f, t: now.t, c: { ...now.c } };
    change(v); st.lopa[Engine.key(r)] = { ...v, sig: Engine.signature(r) }; App.save(); App.draw();
  }
  function fill() {
    for (const r of hazards()) {
      const x = App.lopa(r), c = {};
      if (x.result) continue;
      x.layers.forEach(k => { if (k.type !== 'indicator') c[k.id] = x.v.c[k.id] === undefined ? EXAMPLE[k.type] : x.v.c[k.id]; });
      st.lopa[Engine.key(r)] = { f: x.v.f === undefined ? 1 : x.v.f, t: x.v.t === undefined ? 4 : x.v.t, c, sig: Engine.signature(r) };
    }
    App.save(); App.draw(); App.toast(t().filled);
  }
  const verdict = z => (z.short ? (z.sil > 3 ? t().redesign : t().needs(big(z.short), z.sil)) : t().meets);
  /* Each step to the right is ten times safer. The black line is the target. */
  function track(x) {
    const at = n => Math.min(100, n / 7 * 100) + '%', z = x.result; let from = x.v.f;
    const bars = x.layers.filter(k => k.type !== 'indicator' && x.v.c[k.id]).map((k, i) => { const w = x.v.c[k.id], b = h('i', { class: 'lay l' + i % 3, style: `left:${at(from)};width:${at(w)}`, title: k.id }, k.id); from += w; return b; });
    return h('div', { class: 'track', role: 'img', 'aria-label': `${years(z.total)}. ${verdict(z)}` }, [h('i', { class: 'cause', style: `width:${at(x.v.f)}` }), ...bars,
      z.short > 0 && h('i', { class: 'missing', style: `left:${at(z.total)};width:${at(z.short)}` }), h('i', { class: 'goal', style: `left:${at(x.v.t)}` })]);
  }
  function card(r) {
    const w = t(), x = App.lopa(r), name = w.at(r.event.node, devText(r.event)), z = x.result, risk = rating(r).risk;
    const credit = k => (k.type === 'indicator' ? h('span', { class: 'hint' }, w.noCredit) : pick(w.credits, x.v.c[k.id], n => set(r, v => { if (n === undefined) delete v.c[k.id]; else v.c[k.id] = n; }), `${k.id}: ${name}`));
    return h('article', { class: 'lopa' }, [
      h('div', {}, [h('b', {}, name), h('small', {}, causeText(r)), risk && h('span', { class: 'chip r-' + risk }, w.risks[risk])]),
      h('label', {}, [h('span', {}, w.lCause), pick(freq(0, 3), x.v.f, n => set(r, v => { v.f = n; }), `${w.lCause}: ${name}`)]),
      h('div', { class: 'ipl' }, [h('span', {}, w.lLayers), ...(x.layers.length ? x.layers.map(k => h('label', {}, [h('b', {}, k.id), credit(k)])) : [h('span', { class: 'hint' }, w.nothing)])]),
      h('label', {}, [h('span', {}, w.lGoal), pick(freq(3, 6), x.v.t, n => set(r, v => { v.t = n; }), `${w.lGoal}: ${name}`)]),
      h('div', { class: 'out' }, z ? [track(x), h('p', {}, [h('b', { class: z.short ? 'short' : 'fine' }, verdict(z)), h('small', {}, `${w.lResult} ${years(z.total)}`)]),
        z.short > 0 && h('button', { class: 'small', 'data-k': 'l' + Engine.key(r), onclick: () => App.addAction(r, w.lopaAct(r.event.node, devText(r.event), z.sil)) }, actionFor(r) ? w.hasAct : w.addAct)] : h('p', { class: 'hint' }, w.lTodo))]);
  }
  function layers() {
    if (!st.ok) return App.first();
    const w = t(), order = ['very', 'high', 'medium', 'low', null], list = [...hazards()].sort((a, b) => order.indexOf(rating(a).risk) - order.indexOf(rating(b).risk));
    if (!list.length) return [h('p', { class: 'blank' }, w.nohaz)];
    const done = list.filter(r => App.lopa(r).result).length;
    return [h('div', { class: 'bar' }, [h('span', { class: 'legend' }, [h('i', { class: 'lay' }), w.lgLayer, h('i', { class: 'missing' }), w.lgMissing, h('i', { class: 'goal' }), w.lGoal]), h('span', { class: 'gapfill' }), h('span', {}, w.checkedOf(done, list.length)),
      done < list.length && h('button', { onclick: fill }, w.fillExample)]), h('div', { class: 'lopas' }, list.map(card)), h('p', { class: 'hint' }, w.lopaNote)];
  }
  function lopaReport() {
    const w = t(), list = hazards().map(r => [r, App.lopa(r)]).filter(([, x]) => x.result);
    if (!list.length) return h('p', {}, w.lNone);
    return App.table([w.cDev, w.cCause, w.lCause, w.lLayers, w.lGoal, w.lResult.replace(':', ''), w.lVerdict], list.map(([r, x]) => h('tr', {}, [w.at(r.event.node, devText(r.event)), causeText(r), years(x.v.f),
      x.layers.map(k => `${k.id}: ${k.type === 'indicator' ? w.noCredit : w.credits[x.v.c[k.id]]}`).join('; ') || w.nothing, years(x.v.t), years(x.result.total), verdict(x.result)].map((v, i) => h('td', { class: i ? undefined : 'eq' }, v)))));
  }

  function team() {
    const w = t(), save = () => { App.save(); App.draw(); };
    const person = (p, i) => h('div', {}, [h('input', { value: p.name, maxlength: 60, placeholder: w.pName, 'aria-label': w.pName, onchange: e => { p.name = e.target.value; App.save(); } }),
      select(w.jobs, p.role, v => { p.role = v; App.save(); }, w.pRole),
      h('button', { class: 'small noprint', onclick: () => { st.team.splice(i, 1); save(); App.toast(w.pGone, w.undo, () => { st.team.splice(i, 0, p); save(); }); } }, w.remove)]);
    const add = () => {
      st.team.push({ name: '', role: Object.keys(w.jobs).find(k => !st.team.some(p => p.role === k)) || 'other' }); save();
      const all = document.querySelectorAll('.team input'); all[all.length - 1].focus();
    };
    return h('div', { class: 'team' }, [...st.team.map(person), st.team.length < 12 && h('button', { class: 'small noprint', onclick: add }, w.pAdd)]);
  }
  App.views.layers = layers; Object.assign(App, { team, lopaReport });
})();
