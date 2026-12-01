// node tests/core.test.js
const assert = require('assert');
const C = require('../core.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('seed companies are valid and unique', () => {
  const slugs = new Set();
  C.SEED.forEach((c) => { assert(c.name && c.owner && c.tagline && c.agents.length >= 3); assert(!slugs.has(c.slug)); slugs.add(c.slug); assert(C.CATEGORIES.includes(c.category)); c.agents.forEach((a) => assert(C.KINDS[a.kind])); });
  const kinds = new Set(C.SEED.flatMap((c) => c.agents.map((a) => a.kind)));
  ['research', 'outreach', 'building', 'reports'].forEach((k) => assert(kinds.has(k)));
});
t('layout puts lobby first and a vacant office last', () => {
  const f = C.layoutFloors(C.SEED, [{ slug: 'x', name: 'X', agents: [] }]);
  assert.strictEqual(f[0].type, 'lobby'); assert.strictEqual(f[f.length - 1].type, 'vacant'); assert.strictEqual(f[f.length - 1].n, C.SEED.length + 2);
  assert.strictEqual(f[f.length - 2].company.slug, 'x');
});
t('agent names fit the Pollinations name rules', () => {
  const name = C.agentName('Café Größe & Sons!!', { name: 'Ünïcode Ågent' });
  assert(/^[A-Za-z0-9._:-]{1,120}$/.test(name), name);
  assert(C.agentTitle({ name: 'A very long company name that keeps going' }, { name: 'Scout' }).length <= 42);
  assert(C.systemPromptFor(C.SEED[0], C.SEED[0].agents[0]).length <= 8000);
});
t('extracts JSON from fenced or chatty replies', () => {
  assert.deepStrictEqual(C.extractJson('Sure!\n```json\n{"a":1}\n```'), { a: 1 });
  assert.deepStrictEqual(C.extractJson('here {"b":2} ok'), { b: 2 });
  assert.strictEqual(C.extractJson('no json'), null);
});
t('normalises deliverables and drops duplicate revise options', () => {
  const d = C.normaliseDeliverable('{"title":"T","summary":"S","body":"B","question":"Q?","options":["Yes","Revise","No","Maybe","Extra"]}');
  assert.deepStrictEqual(d.options, ['Yes', 'No']);
  const f = C.normaliseDeliverable('plain prose answer', { task: 'Do X' });
  assert.strictEqual(f.title, 'Do X'); assert.deepStrictEqual(f.options, ['Approve', 'Hold']);
});
t('mdLite escapes HTML', () => {
  const h = C.mdLite('**hi** <img src=x onerror=alert(1)>\n- one\n- two');
  assert(!/<img/.test(h)); assert(/<strong>hi<\/strong>/.test(h)); assert(/<li>one<\/li>/.test(h));
});
t('share links round-trip and are sanitised', () => {
  const c = { name: 'Moon <b>Pottery</b>', owner: 'Dan', tagline: 'Mugs', category: 'Commerce', color: '#ffd166', agents: C.buildStaff(['researcher', 'analyst'], { tagline: 'Mugs' }) };
  const back = C.decodeCompany(C.encodeCompany(c));
  assert.strictEqual(back.name, 'Moon <b>Pottery</b>'); assert.strictEqual(back.agents.length, 2); assert(back.tenant);
  assert.strictEqual(C.decodeCompany('!!!'), null);
  const evil = C.sanitiseCompany({ name: 'x', color: 'red;background:url(x)', category: 'Nope', agents: [{ kind: 'hack', name: 'a' }] });
  assert.strictEqual(evil.color, '#7aa2ff'); assert.strictEqual(evil.category, 'Services'); assert.strictEqual(evil.agents[0].kind, 'research');
});
t('staff builder gives unique names', () => {
  const s = C.buildStaff(['researcher', 'outreach', 'builder', 'analyst']);
  assert.strictEqual(new Set(s.map((a) => a.name)).size, 4);
});
t('agent-not-ready detection', () => {
  assert(C.isAgentNotReady(400, '{"error":"Invalid model or alias"}'));
  assert(!C.isAgentNotReady(402, 'Invalid model'));
});
console.log(n + ' tests passed');
