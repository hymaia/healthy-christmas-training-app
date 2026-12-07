// Contract smoke test. API must run on :8080.
const base = process.env.API_URL || 'http://localhost:8080';
const token = 'elf.bob';
let failures = 0;

async function check(name, fn) {
  try { await fn(); console.log(`ok   ${name}`); }
  catch (e) { failures++; console.log(`FAIL ${name}: ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const h = { 'X-PoleNordID-Token': token };

await check('GET /api/me returns current user', async () => {
  const r = await fetch(`${base}/api/me`, { headers: h });
  assert(r.status === 200, `status ${r.status}`);
  const u = await r.json();
  assert(u.handle === 'elf.bob' && u.role === 'elf', 'unexpected user');
});

await check('santa.claus is the B2B client role', async () => {
  const r = await fetch(`${base}/api/me`, { headers: { 'X-PoleNordID-Token': 'santa.claus' } });
  const u = await r.json();
  assert(u.role === 'client', `role ${u.role}`);
});

await check('GET /api/doctors returns pool with nextAvailableAt', async () => {
  const r = await fetch(`${base}/api/doctors`, { headers: h });
  assert(r.status === 200, `status ${r.status}`);
  const list = await r.json();
  assert(list.length >= 3, 'expected doctor pool');
  assert(typeof list[0].nextAvailableAt === 'string' && typeof list[0].minutesUntil === 'number', 'bad doctor shape');
});

await check('GET /api/consultations returns list with age and enum severity', async () => {
  const r = await fetch(`${base}/api/consultations`, { headers: h });
  assert(r.status === 200, `status ${r.status}`);
  const list = await r.json();
  assert(list.length > 0, 'empty list');
  assert(typeof list[0].age === 'number', `age not numeric: ${list[0].age}`);
  assert(['LOW', 'MEDIUM', 'HIGH'].includes(list[0].severity), `severity not enum: ${list[0].severity}`);
});

await check('GET /api/consultations/{id} returns thread', async () => {
  const r = await fetch(`${base}/api/consultations/1042`, { headers: h });
  assert(r.status === 200, `status ${r.status}`);
  const c = await r.json();
  assert(Array.isArray(c.messages) && c.messages.length === 3, 'expected 3 messages');
});

await check('POST /api/consultations/{id}/messages works (201)', async () => {
  const r = await fetch(`${base}/api/consultations/1042/messages`, {
    method: 'POST', headers: { ...h, 'Content-Type': 'application/json' },
    body: JSON.stringify({ body: 'contract test ping' }),
  });
  assert(r.status === 201, `expected 201, got ${r.status}`);
});

await check('PATCH /api/messages/{id}/status works', async () => {
  const r = await fetch(`${base}/api/messages/6/status`, {
    method: 'PATCH', headers: { ...h, 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'read' }),
  });
  assert(r.status === 200, `status ${r.status}`);
});

await check('GET /api/consultations?priority=URGENT is ignored until the exercises add the column', async () => {
  const all = await (await fetch(`${base}/api/consultations`, { headers: h })).json();
  const filtered = await (await fetch(`${base}/api/consultations?priority=URGENT`, { headers: h })).json();
  assert(filtered.length === all.length, 'priority filter should be a no-op for now');
});

await check('GET /api/fixtures/thread returns fixture', async () => {
  const r = await fetch(`${base}/api/fixtures/thread`);
  assert(r.status === 200, `status ${r.status}`);
});

process.exit(failures ? 1 : 0);
