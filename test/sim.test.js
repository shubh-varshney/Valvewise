const test = require('node:test'), assert = require('node:assert');
const S = require('../public/sim.js'), E = require('../public/engine.js'), { TEXT } = require('../public/build.js');
const settle = (g, secs) => { const p = S.plan(g), s = S.begin(g); S.run(p, s, secs); return s; };
const plant = k => S.normalise(S.STARTERS[k]);

test('flow into and out of a vessel balances the volume', () => {
  const g = S.normalise({ nodes: [{ id: 'F', kind: 'feed', v: { rate: 10 } }, { id: 'T', kind: 'tank', v: { vol: 50, level: 10 } }], edges: [{ from: 'F', to: 'T' }] });
  assert.ok(Math.abs(settle(g, 3600).ves.T.V - 15) < 0.05);   // 5 m3 at the start + 10 m3/h for one hour
});
test('mixing two streams gives the average temperature', () => {
  const g = S.normalise({ nodes: [{ id: 'A', kind: 'feed', v: { rate: 10, temp: 20 } }, { id: 'B', kind: 'feed', v: { rate: 10, temp: 60 } }, { id: 'T', kind: 'tank', v: { vol: 5, level: 50, temp: 40, ua: 0 } }, { id: 'V', kind: 'valve', v: { open: 100, size: 20, auto: 1 } }, { id: 'O', kind: 'out' }], edges: [{ from: 'A', to: 'T' }, { from: 'B', to: 'T' }, { from: 'T', to: 'V' }, { from: 'V', to: 'O' }] });
  assert.ok(Math.abs(settle(g, 7200).ves.T.temp - 40) < 0.5);
});
test('losing cooling overheats the reactor, and the suggested trips prevent it', () => {
  let g = plant('reactor'), r = S.review(g); const lost = r.tests.list.find(x => x.node === 'V-101' && x.mode === 'shut');
  assert.equal(lost.bad[0].param, 'temp'); assert.ok(r.fixes.some(f => f.code === 'trip' && f.param === 'temp'));
  for (let i = 0; i < 6 && r.fixes.length; i++) { g = r.fixes[0].g; r = S.review(g); }
  assert.equal(r.tests.held, r.tests.list.length); assert.deepStrictEqual(r.fixes, []); assert.ok(g.nodes.some(n => n.kind === 'relief'));
});
test('a badly balanced tank is caught in normal running and fixed first', () => {
  const r = S.review(plant('tank')); assert.equal(r.tests.steady, false); assert.equal(r.fixes[0].code, 'auto'); assert.ok(r.fixes[0].steady);
});
test('every offered change really improves the tests, unless marked as good practice', () => {
  const r = S.review(plant('line'));
  for (const f of r.fixes) { if (f.practice) continue; const t = S.tests(f.g), bad = x => x.list.reduce((a, b) => a + b.bad.length, 0); assert.ok(t.held > r.tests.held || bad(t) < bad(r.tests), f.key); }
});
test('a built plant becomes a valid study', () => {
  for (const k of Object.keys(S.STARTERS)) { const g = plant(k), e = E.normalise(S.toStudy(g, k)); assert.equal(e.nodes.length, g.nodes.length); assert.equal(e.edges.length, g.edges.length); assert.ok(E.study(e).some(r => r.event.hazard)); }
});
test('odd plants never crash or give broken numbers', () => {
  const kinds = Object.keys(S.KINDS); let seed = 7; const rnd = n => (seed = (seed * 16807) % 2147483647) % n;
  for (let i = 0; i < 60; i++) {
    const nodes = Array.from({ length: 2 + rnd(10) }, (_, k) => ({ id: 'N' + k, kind: kinds[rnd(kinds.length)], v: { open: rnd(101), rate: rnd(60), heat: rnd(250) } })), edges = Array.from({ length: rnd(18) }, () => ({ from: 'N' + rnd(nodes.length), to: 'N' + rnd(nodes.length) }));
    const g = S.normalise({ nodes, edges }), s = settle(g, 7200); S.layout(g); S.toStudy(g);
    for (const v of Object.values(s.ves)) for (const x of [v.temp, v.pressure, v.level]) assert.ok(Number.isFinite(x)); assert.ok(s.flow.every(x => Number.isFinite(x) && x >= 0));
  }
  assert.equal(S.normalise({ nodes: [{ id: 'x', kind: 'constructor' }, null, 5], edges: 'no' }).nodes.length, 0);
});
test('build page wording matches in both languages', () => {
  const keys = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v).map(x => k + '.' + x) : [k])).sort(); assert.deepStrictEqual(keys(TEXT.en), keys(TEXT.hi));
  for (const k of Object.keys(S.KINDS)) assert.ok(TEXT.en.kinds[k]);
});
