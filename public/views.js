/* Worksheet, risk matrix, actions and report. */
(function () {
  'use strict';
  const { st, t, h, s, select, rating, rate, actionFor, devText, causeText, guards, totals, hazards, rows, today } = App, { say } = Words;
  const five = [1, 2, 3, 4, 5];
  const table = (heads, body, cls) => h('div', { class: 'scroll' }, h('table', { class: cls }, [h('thead', {}, h('tr', {}, heads.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, body)]));
  const spread = r => r.path.map(e => say(st.lang, e)).join(' → ');
  const riskChip = k => h('span', { class: 'chip r-' + (k || 'none') }, k ? t().risks[k] : t().unrated);
  const first = () => [h('div', { class: 'blank' }, [h('p', {}, t().first), h('button', { class: 'main', onclick: () => { st.view = 'diagram'; App.draw(); } }, t().goDiagram)])];
  const kpis = () => {
    const w = t(), n = totals();
    return h('dl', { class: 'kpis' }, [[w.kFail, n.fail], [w.kHaz, n.haz], [w.kGap, n.gap, n.gap > 0], [w.kRated, `${n.rated} / ${n.haz}`], [w.kOpen, n.open]].map(([a, b, warn]) => h('div', { class: warn ? 'warn' : undefined }, [h('dt', {}, a), h('dd', {}, String(b))])));
  };

  /* ---- worksheet ---- */
  const TESTS = { all: r => r.event.hazard, gap: r => r.event.gap, unrated: r => r.event.hazard && !rating(r).risk, top: r => ['high', 'very'].includes(rating(r).risk), none: r => !r.event.hazard };
  function addAction(r) {
    if (!actionFor(r)) st.actions.push({ key: Engine.key(r), text: t().actText(r.event.node, t().params[Engine.deviation(r.event).param]), owner: '', due: '', status: 'open' });
    st.view = 'actions'; App.save(); App.draw();
  }
  function rater(r, part, map, label) {
    const now = rating(r)[part];
    return select({ 0: '–', ...Object.fromEntries(five.map(i => [i, `${i} ${map[i]}`])) }, String(now), v => rate(r, part, v), `${label}: ${r.event.node}, ${causeText(r)}`);
  }
  function hazardRow(r, still) {
    const w = t(), q = rating(r);
    return h('tr', {}, [
      h('td', { class: 'eq' }, r.event.node), h('td', {}, [devText(r.event), r.event.gap && h('span', { class: 'chip warn' }, w.sGap)]),
      h('td', {}, still ? causeText(r) : h('button', { class: 'text', onclick: () => App.diagram.start(r.node, r.mode) }, causeText(r))), h('td', { class: 'long' }, spread(r)), h('td', {}, guards(r.event)),
      h('td', {}, still ? (q.s ? String(q.s) : '–') : rater(r, 's', w.sev, w.cS)), h('td', {}, still ? (q.l ? String(q.l) : '–') : rater(r, 'l', w.lik, w.cL)), h('td', {}, riskChip(q.risk)),
      !still && h('td', {}, h('button', { class: 'small', onclick: () => addAction(r) }, actionFor(r) ? w.hasAct : w.addAct))]);
  }
  const sheetHeads = still => { const w = t(); return [w.cEquip, w.cDev, w.cCause, w.cPath, w.cSafe, w.cS, w.cL, w.cRisk].concat(still ? [] : w.cAct); };
  function sheet() {
    if (!st.ok) return first();
    const w = t(), list = rows().filter(TESTS[st.filter]);
    const body = st.filter === 'none' ? table([w.cPart, w.cFail, w.cPath], list.map(r => h('tr', {}, [h('td', { class: 'eq' }, r.node), h('td', {}, w.modes[r.mode]), h('td', {}, spread(r))])))
      : table(sheetHeads(), list.map(r => hazardRow(r)), 'sheet');
    return [kpis(), h('div', { class: 'bar' }, [h('label', {}, [w.show + ' ', select(w.filters, st.filter, v => { st.filter = v; App.draw(); })]), h('span', { class: 'gapfill' }), h('button', { onclick: csv }, w.csv)]),
      list.length ? body : h('p', { class: 'blank' }, w.emptyRows), h('p', { class: 'hint' }, w.rateHint)];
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
  function grid(still) {
    const w = t(), hz = hazards(), at = (a, b) => hz.filter(r => { const z = rating(r); return z.s === a && z.l === b; });
    return h('table', { class: 'matrix' }, [h('thead', {}, h('tr', {}, [h('th', {}, `${w.cS} ↓  ${w.cL} →`), ...five.map(l => h('th', { scope: 'col' }, `${l} ${w.lik[l]}`))])),
      h('tbody', {}, [...five].reverse().map(sv => h('tr', {}, [h('th', { scope: 'row' }, `${sv} ${w.sev[sv]}`), ...five.map(l => {
        const n = at(sv, l).length, k = Engine.risk(sv, l), on = st.cell && st.cell[0] === sv && st.cell[1] === l, kids = [h('b', {}, n ? String(n) : ''), h('span', {}, w.risks[k])];
        return h('td', { class: 'r-' + k }, still ? kids : h('button', { 'aria-pressed': String(!!on), 'aria-label': `${w.cS} ${sv}, ${w.cL} ${l}, ${w.risks[k]}: ${n}`, onclick: () => { st.cell = on ? null : [sv, l]; App.draw(); } }, kids));
      })])))]);
  }
  function matrix() {
    if (!st.ok) return first();
    const w = t(), n = totals(), list = st.cell ? hazards().filter(r => { const z = rating(r); return z.s === st.cell[0] && z.l === st.cell[1]; }) : [];
    return [h('div', { class: 'two' }, [h('div', { class: 'scroll' }, grid()), h('div', { class: 'card' }, [h('h3', {}, w.atCell),
      ...(st.cell ? (list.length ? list.map(r => h('button', { class: 'row', onclick: () => App.diagram.start(r.node, r.mode) }, h('span', {}, `${r.event.node}, ${devText(r.event)}: ${causeText(r)}`))) : [h('p', {}, w.nothing)]) : [h('p', {}, w.pickCell)]),
      n.haz > n.rated && h('p', { class: 'hint' }, w.leftToRate(n.haz - n.rated)),
      n.haz > n.rated && h('button', { onclick: () => { st.view = 'sheet'; st.filter = 'unrated'; App.draw(); } }, w.filters.unrated)])]), h('p', { class: 'hint' }, w.matrixNote)];
  }

  /* ---- actions ---- */
  const late = a => a.status !== 'done' && a.due && a.due < today();
  const origin = a => { const [n, m, e] = a.key.split('|'); return t().modes[m] ? `${e}: ${n} ${t().modes[m]}` : ''; };
  function actions() {
    const w = t(), set = (a, k) => e => { a[k] = e.target.value; App.save(); App.draw(); };
    if (!st.actions.length) return [h('div', { class: 'blank' }, [h('p', {}, w.noAct), h('button', { class: 'main', onclick: () => { st.view = 'sheet'; App.draw(); } }, w.study)])];
    return [table([w.aText, w.source, w.owner, w.due, w.aStatus, ''], st.actions.map(a => h('tr', {}, [
      h('td', { class: 'long' }, h('input', { value: a.text, maxlength: 300, 'aria-label': w.aText, onchange: set(a, 'text') })), h('td', {}, origin(a)),
      h('td', {}, h('input', { value: a.owner, maxlength: 60, 'aria-label': w.owner, onchange: set(a, 'owner') })),
      h('td', {}, [h('input', { type: 'date', value: a.due, 'aria-label': w.due, onchange: set(a, 'due') }), late(a) && h('span', { class: 'chip warn' }, w.overdue)]),
      h('td', {}, select(w.statuses, a.status, v => { a.status = v; App.save(); App.draw(); }, w.aStatus)),
      h('td', {}, h('button', { class: 'small', onclick: () => { st.actions = st.actions.filter(x => x !== a); App.save(); App.draw(); } }, w.remove))])), 'acts')];
  }

  /* ---- report ---- */
  function report() {
    if (!st.ok) return first();
    const w = t(), svg = s('svg', { viewBox: '0 0 1000 640', role: 'img', 'aria-label': st.meta.title }), off = st.g.nodes.filter(n => n.off).map(n => n.id);
    App.diagram.drawing(svg, true);
    return [h('div', { class: 'bar noprint' }, [h('span', { class: 'gapfill' }), h('button', { class: 'main', onclick: () => print() }, w.print)]),
      h('article', { class: 'paper' }, [h('h2', {}, w.report), h('p', { class: 'draft' }, w.draft),
        h('dl', { class: 'facts' }, [[w.title, st.meta.title], [w.by, st.meta.by || '–'], [w.rev, st.meta.rev], [w.date, st.meta.date]].map(([a, b]) => h('div', {}, [h('dt', {}, a), h('dd', {}, b)]))),
        kpis(), off.length > 0 && h('p', { class: 'gap' }, `${w.offList}: ${off.join(', ')}`), h('h3', {}, w.vDiagram), h('div', { class: 'board' }, svg),
        h('h3', {}, w.vMatrix), h('div', { class: 'scroll' }, grid(true)), h('p', { class: 'hint' }, w.matrixNote),
        h('h3', {}, w.study), table(sheetHeads(true), hazards().map(r => hazardRow(r, true)), 'sheet'),
        h('h3', {}, w.vActions), st.actions.length ? table([w.aText, w.source, w.owner, w.due, w.aStatus], st.actions.map(a => h('tr', {}, [a.text, origin(a), a.owner || '–', a.due || '–', w.statuses[a.status]].map(x => h('td', {}, x))))) : h('p', {}, w.nothing),
        h('h3', {}, w.limits2), h('p', {}, w.limitsText),
        h('div', { class: 'signs' }, [w.reviewed, w.sign, w.date].map(x => h('div', {}, x)))])];
  }

  App.views = { sheet, matrix, actions, report };
})();
