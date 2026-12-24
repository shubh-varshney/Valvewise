/* Worksheet, risk matrix, actions and report. */
(function () {
  'use strict';
  const { st, t, $, h, s, select, toast, rating, rate, actionFor, devText, causeText, guards, totals, hazards, rows, today } = App, { say } = Words;
  const five = [1, 2, 3, 4, 5], down = [5, 4, 3, 2, 1];
  const table = (heads, body, cls) => h('div', { class: 'scroll' }, h('table', { class: cls }, [h('thead', {}, h('tr', {}, heads.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, body)]));
  const spread = r => r.path.map(e => say(st.lang, e)).join(' → ');
  const riskChip = k => h('span', { class: 'chip r-' + (k || 'none') }, k ? t().risks[k] : t().unrated);
  const go = view => App.go(view);
  const first = () => [h('div', { class: 'blank' }, [h('p', {}, t().first), h('button', { class: 'main', onclick: () => go('diagram') }, t().goDiagram)])];

  /* ---- risk picker: one click sets severity and likelihood ---- */
  function openPicker(r, from) {
    const w = t(), z = rating(r), box = $('#picker');
    const close = () => { box.hidePopover(); const again = [...document.querySelectorAll('[data-k]')].find(e => e.dataset.k === 'r' + Engine.key(r)); if (again) again.focus({ preventScroll: true }); };
    const cells = down.map(sv => h('tr', {}, [h('th', { scope: 'row' }, w.sev[sv]), ...five.map(l => {
      const k = Engine.risk(sv, l);
      return h('td', { class: 'r-' + k }, h('button', { 'data-c': sv + '-' + l, 'aria-pressed': String(z.s === sv && z.l === l), title: `${w.sev[sv]}, ${w.lik[l]}: ${w.risks[k]}`, 'aria-label': `${w.cS} ${w.sev[sv]}, ${w.cL} ${w.lik[l]}: ${w.risks[k]}`, onclick: () => { rate(r, sv, l); close(); } }, w.risks[k]));
    })]));
    box.replaceChildren(h('h3', {}, w.at(r.event.node, devText(r.event))), h('p', { class: 'hint' }, causeText(r)),
      h('table', { class: 'mini' }, [h('thead', {}, h('tr', {}, [h('th', {}, ''), ...five.map(l => h('th', { scope: 'col' }, w.lik[l]))])), h('tbody', {}, cells)]),
      h('div', { class: 'bar' }, [h('span', { class: 'hint' }, `${w.cS} ↓  ${w.cL} →`), h('span', { class: 'gapfill' }), z.risk && h('button', { class: 'small', onclick: () => { rate(r, 0, 0); close(); } }, w.clear)]));
    box.onkeydown = e => {
      const d = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key], c = document.activeElement.dataset.c;
      if (!d || !c) return;
      e.preventDefault(); const [a, b] = c.split('-').map(Number), next = box.querySelector(`[data-c="${a + d[0]}-${b + d[1]}"]`); if (next) next.focus();
    };
    box.showPopover();
    const a = from.getBoundingClientRect(), b = box.getBoundingClientRect();
    box.style.left = Math.max(8, Math.min(innerWidth - b.width - 8, a.right - b.width)) + 'px';
    box.style.top = Math.max(8, a.bottom + b.height + 8 < innerHeight ? a.bottom + 6 : a.top - b.height - 6) + 'px';
    box.querySelector(z.risk ? `[data-c="${z.s}-${z.l}"]` : '[data-c="3-3"]').focus();
  }

  /* ---- worksheet ---- */
  const TESTS = { all: r => r.event.hazard, gap: r => r.event.gap, unrated: r => r.event.hazard && !rating(r).risk, top: r => ['high', 'very'].includes(rating(r).risk), none: r => !r.event.hazard };
  function addAction(r, words) {
    if (actionFor(r)) return go('actions');
    st.actions.push({ key: Engine.key(r), text: words || t().actText(r.event.node, t().params[Engine.deviation(r.event).param]), owner: '', due: '', status: 'open' });
    App.save(); App.draw(); toast(t().added, t().view, () => go('actions'));
  }
  const steps = r => h('ol', { class: 'steps' }, r.path.slice(1).map(e => h('li', {}, say(st.lang, e))));
  const shields = ev => (ev.safeguards.length ? ev.safeguards.map(k => h('span', { class: 'chip g-' + k.type }, `${k.id} ${t().types[k.type]}`)) : [h('span', { class: 'hint' }, t().nothing)]);
  const mode = () => h('div', { class: 'seg', role: 'group' }, [[false, t().list], [true, t().vMatrix]].map(([v, x]) => h('button', { 'data-k': 'g' + v, 'aria-pressed': String(st.grid === v), onclick: () => { st.grid = v; App.draw(); } }, x)));
  function sheet() {
    if (!st.ok) return first();
    if (st.grid) return [h('div', { class: 'bar' }, mode()), ...matrix()];
    const w = t(), all = rows(), list = all.filter(TESTS[st.filter]), n = totals(), none = st.filter === 'none', groups = new Map();
    for (const r of list) { const k = r.node + '|' + r.mode; groups.set(k, (groups.get(k) || []).concat(r)); }
    const body = [];
    for (const g of groups.values()) {
      const r0 = g[0];
      body.push(h('tr', { class: 'grp' }, h('th', { colspan: 5, scope: 'colgroup' }, h('div', { class: 'bar' }, [h('span', {}, causeText(r0)), h('button', { class: 'text', onclick: () => App.diagram.start(r0.node, r0.mode) }, w.showOn)]))));
      for (const r of g) body.push(h('tr', {}, none ? h('td', { colspan: 5 }, steps(r)) : [
        h('td', {}, [h('b', {}, w.at(r.event.node, devText(r.event))), r.event.gap && h('span', { class: 'chip warn' }, w.sGap)]), h('td', { class: 'long' }, steps(r)), h('td', { class: 'chips' }, shields(r.event)),
        h('td', {}, h('button', { class: 'rate r-' + (rating(r).risk || 'none'), 'data-k': 'r' + Engine.key(r), 'aria-label': `${w.setRisk}: ${w.at(r.event.node, devText(r.event))}, ${causeText(r)}`, onclick: e => openPicker(r, e.currentTarget) }, rating(r).risk ? [h('b', {}, w.risks[rating(r).risk]), h('small', {}, `${w.sev[rating(r).s]}, ${w.lik[rating(r).l]}`)] : w.setRisk)),
        h('td', {}, h('button', { class: 'small', 'data-k': 'a' + Engine.key(r), onclick: () => addAction(r) }, actionFor(r) ? w.hasAct : w.addAct))]));
    }
    return [h('div', { class: 'bar tools' }, [mode(), h('div', { class: 'seg', role: 'group' }, Object.keys(TESTS).map(k => h('button', { 'data-k': 'f' + k, 'aria-pressed': String(st.filter === k), onclick: () => { st.filter = k; App.draw(); } }, [w.filters[k] + ' ', h('span', { class: 'num' }, String(all.filter(TESTS[k]).length))]))),
      h('span', { class: 'gapfill' }), h('label', { class: 'prog' }, [h('span', {}, w.ratedOf(n.rated, n.haz)), h('progress', { max: n.haz || 1, value: n.rated })]), h('button', { onclick: csv }, w.csv)]),
      list.length ? table([w.cDev, w.cPath, w.cSafe, w.cRisk, w.cAct], body, 'sheet') : h('p', { class: 'blank' }, w.emptyRows), h('p', { class: 'hint' }, w.rateHint)];
  }
  /* A leading = + - @ would run as a formula in Excel. */
  const q = v => { v = String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  function csv() {
    const w = t(), data = hazards().map(r => {
      const z = rating(r), a = actionFor(r) || {};
      return [r.event.node, devText(r.event), causeText(r), spread(r), guards(r.event), r.event.gap ? w.sGap : '', z.s || '', z.l || '', z.risk ? w.risks[z.risk] : w.unrated, a.text || '', a.owner || '', a.due || '', a.status ? w.statuses[a.status] : ''];
    });
    const heads = [w.cEquip, w.cDev, w.cCause, w.cPath, w.cSafe, w.sGap, w.cS, w.cL, w.cRisk, w.aText, w.owner, w.due, w.aStatus];
    App.download('valvewise-worksheet.csv', 'text/csv', '\ufeff' + [heads, ...data, [w.draft]].map(r => r.map(q).join(',')).join('\r\n'));
  }

  /* ---- risk matrix ---- */
  const inCell = (a, b) => hazards().filter(r => { const z = rating(r); return z.s === a && z.l === b; });
  function grid(still) {
    const w = t();
    return h('table', { class: 'matrix' }, [h('thead', {}, h('tr', {}, [h('th', {}, `${w.cS} ↓  ${w.cL} →`), ...five.map(l => h('th', { scope: 'col' }, `${l} ${w.lik[l]}`))])),
      h('tbody', {}, down.map(sv => h('tr', {}, [h('th', { scope: 'row' }, `${sv} ${w.sev[sv]}`), ...five.map(l => {
        const n = inCell(sv, l).length, k = Engine.risk(sv, l), on = st.cell && st.cell[0] === sv && st.cell[1] === l, kids = [n ? h('b', {}, String(n)) : null, h('span', {}, w.risks[k])];
        return h('td', { class: 'r-' + k + (n ? ' has' : '') }, still ? kids : h('button', { 'data-k': `c${sv}${l}`, disabled: !n, 'aria-pressed': String(!!on), 'aria-label': `${w.cS} ${sv}, ${w.cL} ${l}, ${w.risks[k]}: ${n}`, onclick: () => { st.cell = on ? null : [sv, l]; App.draw(); } }, kids));
      })])))]);
  }
  function matrix() {
    if (!st.ok) return first();
    const w = t(), n = totals(), list = st.cell ? inCell(...st.cell) : [], left = n.haz - n.rated;
    return [h('div', { class: 'two' }, [h('div', {}, [h('div', { class: 'scroll' }, grid()), h('p', { class: 'hint' }, w.matrixNote)]), h('div', { class: 'card' }, [
      left > 0 && h('div', { class: 'gap' }, [h('p', {}, w.leftToRate(left)), h('button', { class: 'main', onclick: () => { st.filter = 'unrated'; st.grid = false; App.draw(); } }, w.setRisk)]),
      h('h3', {}, w.atCell), list.length ? h('div', { class: 'list' }, list.map(r => h('button', { class: 'row', onclick: () => App.diagram.start(r.node, r.mode) }, h('span', {}, [h('b', {}, w.at(r.event.node, devText(r.event))), h('small', {}, causeText(r))])))) : h('p', { class: 'hint' }, w.pickCell)])])];
  }

  /* ---- actions ---- */
  const late = a => a.status !== 'done' && a.due && a.due < today();
  const origin = a => { const [n, m, e] = a.key.split('|'); return t().modes[m] ? `${e}: ${n} ${t().modes[m]}` : ''; };
  function actions() {
    const w = t(), set = (a, k) => e => { a[k] = e.target.value; App.save(); App.draw(); };
    if (!st.actions.length) return [h('div', { class: 'blank' }, [h('p', {}, w.noAct), h('button', { class: 'main', onclick: () => go('sheet') }, w.study)])];
    const drop = a => { const i = st.actions.indexOf(a); st.actions.splice(i, 1); App.save(); App.draw(); toast(w.removed, w.undo, () => { st.actions.splice(i, 0, a); App.save(); App.draw(); }); };
    return [table([w.aText, w.owner, w.due, w.aStatus, ''], st.actions.map(a => h('tr', { class: 's-' + a.status + (a.status === 'done' ? ' closed' : '') }, [
      h('td', { class: 'long' }, [h('input', { value: a.text, maxlength: 300, 'aria-label': w.aText, onchange: set(a, 'text') }), h('small', {}, `${w.source} ${origin(a)}`)]),
      h('td', {}, h('input', { value: a.owner, maxlength: 60, 'aria-label': w.owner, onchange: set(a, 'owner') })),
      h('td', {}, [h('input', { type: 'date', value: a.due, 'aria-label': w.due, onchange: set(a, 'due') }), late(a) && h('span', { class: 'chip warn' }, w.overdue)]),
      h('td', {}, select(w.statuses, a.status, v => { a.status = v; App.save(); App.draw(); }, w.aStatus)),
      h('td', {}, h('button', { class: 'small', onclick: () => drop(a) }, w.remove))])), 'acts')];
  }

  /* ---- report ---- */
  function reportRow(r) {
    const z = rating(r);
    return h('tr', {}, [h('td', { class: 'eq' }, r.event.node), h('td', {}, [devText(r.event), r.event.gap && h('span', { class: 'chip warn' }, t().sGap)]), h('td', {}, causeText(r)), h('td', { class: 'long' }, spread(r)), h('td', {}, guards(r.event)),
      h('td', {}, String(z.s || '–')), h('td', {}, String(z.l || '–')), h('td', {}, riskChip(z.risk))]);
  }
  function limits() {
    const w = t(), list = st.g.nodes.filter(n => n.ops), show = v => (v === null ? '–' : v), cell = (n, p) => (n.ops[p] ? `${show(n.ops[p][0])} / ${show(n.ops[p][1])} ${w.units[p]}` : '–');
    return list.length ? [h('h3', {}, `${w.opsTitle} (${w.opsNormal} / ${w.opsMax})`), table([w.cEquip, w.params.temp, w.params.pressure, w.params.level], list.map(n => h('tr', {}, [n.id, cell(n, 'temp'), cell(n, 'pressure'), cell(n, 'level')].map(x => h('td', {}, x)))))] : [];
  }
  function report() {
    if (!st.ok) return first();
    const w = t(), n = totals(), svg = s('svg', { role: 'img', 'aria-label': st.meta.title }), off = st.g.nodes.filter(x => x.off).map(x => x.id);
    App.diagram.drawing(svg, 'report');
    const kpis = h('dl', { class: 'kpis' }, [[w.kFail, n.fail], [w.kHaz, n.haz], [w.kGap, n.gap, n.gap > 0], [w.kRated, `${n.rated} / ${n.haz}`], [w.kOpen, n.open]].map(([a, b, warn]) => h('div', { class: warn ? 'warn' : undefined }, [h('dt', {}, a), h('dd', {}, String(b))])));
    return [h('article', { class: 'paper' }, [h('div', { class: 'bar' }, [h('h2', {}, w.report), h('span', { class: 'gapfill' }), h('button', { class: 'main noprint', onclick: () => print() }, w.print)]), h('p', {}, w.draft),
      h('dl', { class: 'facts' }, [[w.title, st.meta.title], [w.by, st.meta.by || '–'], [w.rev, st.meta.rev], [w.date, st.meta.date]].map(([a, b]) => h('div', {}, [h('dt', {}, a), h('dd', {}, b)]))),
      kpis, h('h3', {}, w.teamTitle), App.team(), off.length > 0 && h('p', { class: 'gap' }, `${w.offList}: ${off.join(', ')}`), h('h3', {}, w.vDiagram), h('div', { class: 'board' }, svg),
      ...limits(), h('h3', {}, w.vMatrix), h('div', { class: 'scroll' }, grid(true)), h('p', { class: 'hint' }, w.matrixNote),
      h('h3', {}, w.study), table([w.cEquip, w.cDev, w.cCause, w.cPath, w.cSafe, w.cS, w.cL, w.cRisk], hazards().map(reportRow)),
      h('h3', {}, w.pages.layers[0]), App.lopaReport(),
      h('h3', {}, w.vActions), st.actions.length ? table([w.aText, w.source, w.owner, w.due, w.aStatus], st.actions.map(a => h('tr', {}, [a.text, origin(a), a.owner || '–', a.due || '–', w.statuses[a.status]].map(x => h('td', {}, x))))) : h('p', {}, w.nothing),
      h('h3', {}, w.limits2), h('p', {}, w.limitsText),
      h('div', { class: 'signs' }, [w.reviewed, w.sign, w.date].map(x => h('div', {}, x)))])];
  }

  App.views = { sheet, actions, report }; Object.assign(App, { addAction, table, first });
})();
