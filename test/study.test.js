const test = require('node:test'), assert = require('node:assert');
const E = require('../public/engine.js'), S = require('../public/samples.js');
const copy = () => E.normalise(JSON.parse(JSON.stringify(S.reactor)));
const codes = g => E.check(g).map(i => i.node + ':' + i.code);

test('set points are checked against the operating limits', () => {
  for (const g of Object.values(S)) assert.deepStrictEqual(codes(E.normalise(g)).filter(c => /set/.test(c)), []);
  const g = copy(), psv = g.nodes.find(n => n.id === 'PSV-101');
  psv.set = 7; assert.ok(codes(g).includes('PSV-101:setpoint'));      // above the 6 bar limit
  psv.set = 2; assert.ok(codes(g).includes('PSV-101:setpoint'));      // would lift in normal running
  psv.set = 6; assert.ok(!codes(g).includes('PSV-101:setpoint'));
  delete psv.set; assert.ok(codes(g).includes('PSV-101:noset'));
});
test('bad limits and set points from a file are dropped', () => {
  const g = E.normalise({ nodes: [{ id: 'V', type: 'vessel', ops: { temp: ['x', NaN], pressure: [1, null], junk: [1, 2] } }, { id: 'P', type: 'relief', set: '9' }] });
  assert.deepStrictEqual(g.nodes[0].ops, { pressure: [1, null] }); assert.ok(!('set' in g.nodes[1]));
});
test('layer check adds powers of ten and names the SIL band', () => {
  const L = [{ id: 'TI', type: 'indicator' }, { id: 'PSV', type: 'relief' }];
  assert.equal(E.lopa({ f: 1, t: 4, c: {} }, L), null);                // relief credit not chosen yet
  assert.deepStrictEqual(E.lopa({ f: 1, t: 4, c: { PSV: 2 } }, L), { total: 3, short: 1, sil: 1 });
  assert.deepStrictEqual(E.lopa({ f: 1, t: 3, c: { PSV: 2, TI: 3 } }, L), { total: 3, short: 0, sil: 0 });   // an indicator never counts
  assert.deepStrictEqual([3, 4, 5, 6].map(t => E.lopa({ f: 1, t, c: {} }, []).sil), [1, 2, 3, 4]);
});
test('layers include safeguards earlier on the path', () => {
  const r = E.study(copy()).find(x => x.node === 'V-101' && x.mode === 'shut' && x.event.param === 'pressure');
  assert.deepStrictEqual(E.layersOf(r).map(k => k.id), ['TI-101', 'PSV-101']);
});
