const test = require('node:test'), assert = require('node:assert');
const E = require('../public/engine.js'), S = require('../public/samples.js');
const copy = o => JSON.parse(JSON.stringify(o));
const sig = r => r.events.map(e => `${e.node}.${e.param}.${e.dir}`);
const add = (g, node, on) => { g.nodes.push(Object.assign({ x: 1, y: 1 }, node)); g.edges.push({ from: on, to: node.id, role: 'signal' }); return g; };

test('cooling valve shut follows the path shown in the deck', () => {
  const r = E.trace(S.reactor, 'V-101', 'shut');
  assert.deepStrictEqual(E.path(r.events, r.events.find(e => e.param === 'lift').i).map(e => `${e.node}.${e.param}`),
    ['V-101.flow', 'R-101.temp', 'R-101.pressure', 'PSV-101.lift']);
  const gaps = r.events.filter(e => e.gap);
  assert.deepStrictEqual(gaps.map(e => e.param), ['temp']);
  assert.deepStrictEqual(gaps[0].safeguards, [{ id: 'TI-101', type: 'indicator' }]);
});
test('a matching trip closes the gap; an alarm or a wrong-limit trip does not', () => {
  const gaps = n => E.trace(add(copy(S.reactor), n, 'R-101'), 'V-101', 'shut').events.filter(e => e.gap).length;
  assert.equal(gaps({ id: 'TSH', type: 'trip', param: 'temp', limit: 'high' }), 0);
  assert.equal(gaps({ id: 'TSL', type: 'trip', param: 'temp', limit: 'low' }), 1);
  assert.equal(gaps({ id: 'TAH', type: 'alarm', param: 'temp', limit: 'high' }), 1);
});
test('blocked outlet deadheads the pump and fills the drum', () => {
  const s = sig(E.trace(S.transfer, 'V-302', 'shut'));
  for (const x of ['P-301.pressure.high', 'D-301.level.high']) assert.ok(s.includes(x), x);
});
test('lost feed runs the pump dry', () => assert.ok(sig(E.trace(S.transfer, 'V-301', 'shut')).includes('P-301.dry.low')));
test('stopped pump does not count as deadheaded', () => assert.ok(!sig(E.trace(S.transfer, 'P-301', 'stop')).includes('P-301.pressure.high')));
test('loss of cooler water heats the product, not the drum', () => {
  const s = sig(E.trace(S.transfer, 'CW3', 'lost'));
  assert.ok(s.includes('E-301.temp.high')); assert.ok(!s.some(x => x.startsWith('D-301')));
});
test('every sample runs every failure, repeatably', () => {
  for (const g of Object.values(S)) { assert.deepStrictEqual(E.normalise(g).nodes.length, g.nodes.length); assert.equal(E.normalise(g).edges.length, g.edges.length); assert.deepStrictEqual(E.study(g), E.study(copy(g))); }
});
test('recycle loops finish', () => {
  const g = copy(S.transfer); g.edges.push({ from: 'V-302', to: 'D-301', role: 'process' });
  assert.ok(E.study(g).length > 0);
});
test('a trip linked as an ordinary pipe still counts as an instrument', () => {
  const g = copy(S.reactor); g.nodes.push({ id: 'TSH', type: 'trip', param: 'temp', limit: 'high' }); g.edges.push({ from: 'TSH', to: 'R-101', role: 'process' });
  assert.ok(!E.trace(E.normalise(g), 'V-101', 'shut').events.some(e => e.gap));
});
test('bad input is cleaned', () => {
  const g = E.normalise({ nodes: [{ id: 'A', type: 'valve' }, { id: 'A', type: 'pump' }, { id: 'B', type: 'bomb' }, null], edges: [{ from: 'A', to: 'Z' }, null] });
  assert.equal(g.nodes.length, 1); assert.equal(g.edges.length, 0); assert.deepStrictEqual(E.normalise(null).nodes, []);
});
