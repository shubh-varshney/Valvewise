const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { PHOTOS, STORIES, TEXT } = require('../public/stories.js'), E = require('../public/engine.js'), S = require('../public/samples.js');
test('accident stories have sources, wording in both languages and working sample links', () => {
  const keys = o => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v).map(x => k + '.' + x) : [k])).sort();
  assert.deepStrictEqual(keys(TEXT.en), keys(TEXT.hi));
  for (const x of STORIES) {
    assert.ok(TEXT.en.s[x.id] && x.src.length && x.src.every(([, u]) => u.startsWith('https://')), x.id);
    if (x.try) assert.ok(E.trace(E.normalise(S[x.try[0]]), x.try[1], x.try[2]).events.some(e => e.hazard), x.id);
  }
});
test('every photo exists and is credited', () => {
  const dir = path.join(__dirname, '../public/photos'), notes = fs.readFileSync(path.join(dir, 'CREDITS.md'), 'utf8');
  for (const [k, [who, licence, url]] of Object.entries(PHOTOS)) { assert.ok(fs.existsSync(path.join(dir, k + '.jpg')), k); for (const x of [who, licence, url]) assert.ok(notes.includes(x), x); }
  assert.deepStrictEqual(fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).map(f => f.slice(0, -4)).sort(), Object.keys(PHOTOS).sort());
});
