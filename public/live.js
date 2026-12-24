/* Turns the events shown so far into a picture of the plant: which pipes move, which tanks fill or heat up.
   Direction only (low, normal, high). It shows the rules' results and adds none of its own. */
(function (root) {
  'use strict';
  const PIPED = ['source', 'valve', 'pump', 'exchanger'];
  const sign = ev => (ev ? (ev.dir === 'high' ? 1 : -1) : 0);
  function plant(g, events) {
    const by = new Map(g.nodes.map(n => [n.id, n])), at = new Map();
    for (const e of events) at.set(e.node + '|' + e.param, e);
    const get = (id, p) => sign(at.get(id + '|' + p));
    const nodes = {}, pipes = [];
    for (const n of g.nodes) nodes[n.id] = { temp: get(n.id, 'temp'), pressure: get(n.id, 'pressure'), level: get(n.id, 'level'), flow: get(n.id, 'flow'), lift: at.has(n.id + '|lift'), dry: at.has(n.id + '|dry') };
    /* -1 stopped, 0 normal, 1 fast */
    const own = (id, role) => { const n = by.get(id); return PIPED.includes(n.type) && (n.type !== 'exchanger' || role === 'process') ? nodes[id].flow : 0; };
    for (const e of g.edges) pipes.push(e.role === 'signal' ? null : e.role === 'relief' ? (nodes[e.from].lift || nodes[e.to].lift ? 1 : -1) : own(e.from, e.role) || own(e.to, e.role));
    /* Coolant leaving a vessel follows the coolant entering it. */
    g.edges.forEach((e, i) => {
      if (by.get(e.from).type !== 'vessel' || (e.role !== 'cooling' && e.role !== 'heating') || pipes[i]) return;
      const into = pipes.filter((p, j) => g.edges[j].to === e.from && g.edges[j].role === e.role);
      if (into.length && into.every(p => p === into[0])) pipes[i] = into[0];
    });
    for (const e of g.edges) if (e.role === 'relief' && nodes[e.from].lift) nodes[e.to].vent = true;
    const any = f => events.some(f);
    const alarms = { flow: any(e => e.param === 'flow' && e.dir === 'low'), level: any(e => e.param === 'level' && e.dir === 'high'), temp: any(e => e.param === 'temp' && e.dir === 'high'),
      pressure: any(e => e.param === 'pressure' && e.dir === 'high'), lift: any(e => e.param === 'lift'), dry: any(e => e.param === 'dry') };
    return { nodes, pipes, alarms };
  }
  /* Where playback stops: at the first trip, if the whole failure has no gap. Otherwise at the last event. */
  function end(events) {
    const i = events.findIndex(e => e.safeguards.some(k => k.type === 'trip'));
    return i < 0 || events.some(e => e.gap) ? events.length : i + 1;
  }
  const api = { plant, end };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Live = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
