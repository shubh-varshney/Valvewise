const test = require('node:test'), assert = require('node:assert');
const E = require('../public/engine.js'), S = require('../public/samples.js'), { plant, end } = require('../public/live.js');
const pipe = (g, p, from, to) => p.pipes[g.edges.findIndex(e => e.from === from && e.to === to)];

test('a healthy plant flows, with the relief line quiet', () => {
  const g = S.reactor, p = plant(g, []);
  assert.equal(pipe(g, p, 'FEED', 'V-102'), 0); assert.equal(pipe(g, p, 'R-101', 'PSV-101'), -1);
  assert.ok(Object.values(p.alarms).every(x => !x));
});
test('the picture follows the events one step at a time', () => {
  const g = S.reactor, ev = E.trace(g, 'V-101', 'shut').events;
  let p = plant(g, ev.slice(0, 1));
  for (const [a, b] of [['CW', 'V-101'], ['V-101', 'R-101'], ['R-101', 'CWR']]) assert.equal(pipe(g, p, a, b), -1, a);
  assert.equal(pipe(g, p, 'FEED', 'V-102'), 0); assert.equal(p.nodes['R-101'].temp, 0);
  p = plant(g, ev);
  assert.equal(p.nodes['R-101'].temp, 1); assert.equal(p.nodes['R-101'].pressure, 1); assert.equal(p.nodes['R-101'].level, 0);
  assert.equal(pipe(g, p, 'PSV-101', 'FLARE'), 1); assert.ok(p.nodes.FLARE.vent);
  assert.deepStrictEqual(p.alarms, { flow: true, level: false, temp: true, pressure: true, lift: true, dry: false });
});
test('a blocked cooler does not stop its cooling water', () => {
  const g = S.transfer, p = plant(g, E.trace(g, 'E-301', 'blocked').events);
  assert.equal(pipe(g, p, 'CW3', 'E-301'), 0); assert.equal(pipe(g, p, 'P-301', 'E-301'), -1);
});
test('two trips protect every hazard in the reactor sample', () => {
  const g = JSON.parse(JSON.stringify(S.reactor));
  for (const param of ['temp', 'level']) { g.nodes.push({ id: param, type: 'trip', param, limit: 'high', x: 1, y: 1 }); g.edges.push({ from: 'R-101', to: param, role: 'signal' }); }
  assert.equal(end(E.trace(g, 'V-101', 'shut').events), 2);   // stops at the high temperature trip
  assert.equal(end(E.trace(S.reactor, 'V-101', 'shut').events), 5);
  assert.equal(end(E.trace(S.transfer, 'E-301', 'blocked').events), 7);   // a gap elsewhere, so show everything
  assert.ok(E.study(E.normalise(g)).filter(r => r.event.hazard).every(r => r.event.trip));
});
