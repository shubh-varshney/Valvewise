const test = require('node:test'), assert = require('node:assert'), http = require('node:http'), path = require('node:path');
const { spawn } = require('node:child_process');
const E = require('../public/engine.js'), { T, say } = require('../public/text.js'), S = require('../public/samples.js');

/* Uses a stand-in for Gemini, so no key or network is needed. */
test('a photo goes out with the key and comes back as a diagram', async t => {
  let got;
  const answer = { steps: [{ type: 'thought', content: [{ text: 'hmm' }] }, { type: 'model_output', content: [{ type: 'text', text: '{"name":"x","nodes":[{"id":"V-1","type":"valve","x":1,"y":2}],"edges":[]}' }] }] };
  const fake = http.createServer((q, r) => {
    let b = ''; q.on('data', c => { b += c; });
    q.on('end', () => { got = { key: q.headers['x-goog-api-key'], body: JSON.parse(b) }; r.end(JSON.stringify(answer)); });
  });
  await new Promise(k => fake.listen(0, '127.0.0.1', k));
  t.after(() => { fake.closeAllConnections(); fake.close(); });
  const port = 18743, base = `http://127.0.0.1:${port}`;
  const p = spawn(process.execPath, [path.join(__dirname, '../server.js')], { env: { ...process.env, PORT: port, GEMINI_API_KEY: 'k', GEMINI_URL: `http://127.0.0.1:${fake.address().port}` } });
  t.after(() => p.kill());
  await new Promise(k => p.stdout.once('data', k));
  const post = b => fetch(base + '/api/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const r = await post({ mime: 'image/png', data: 'AAAA' });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).nodes[0].id, 'V-1');
  assert.equal(got.key, 'k');
  assert.equal(got.body.input[1].mime_type, 'image/png');
  assert.equal((await post({ mime: 'text/html', data: 'x' })).status, 400);
  assert.equal((await fetch(base + '/')).status, 200);
  for (const u of ['/..%2fserver.js', '/..%5cserver.js', '/.env', '/%00']) assert.notEqual((await fetch(base + u)).status, 200, u);
});

test('both languages have every phrase', () => {
  const keys = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v).map(x => k + '.' + x) : [k])).sort();
  assert.deepStrictEqual(keys(T.en), keys(T.hi));
  for (const g of Object.values(S)) for (const r of E.study(g)) for (const e of r.path) for (const l of ['en', 'hi']) assert.ok(say(l, e).includes(e.node));
});
test('every part type, failure and action status has wording', () => {
  const T = require('../public/text.js').T || require('../public/text.js').UI, E = require('../public/engine.js');
  for (const w of [T.en, T.hi]) {
    for (const [type, modes] of Object.entries(E.FAILURES)) { assert.ok(w.types[type], type); for (const m of modes) assert.ok(w.modes[m], m); }
    for (const k of ['open', 'doing', 'done']) assert.ok(w.statuses[k], k);
  }
});
