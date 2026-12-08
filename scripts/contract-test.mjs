// Contract smoke test. API must run on :8080. Safe to run several times against the same API.
const base = process.env.API_URL || 'http://localhost:8080';
let failures = 0;

async function check(name, fn) {
  try { await fn(); console.log(`ok   ${name}`); }
  catch (e) { failures++; console.log(`FAIL ${name}: ${e.message}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const as = (handle) => ({ 'X-PoleNordID-Token': handle });
const json = { 'Content-Type': 'application/json' };
const get = async (path, handle = 'elf.bob') => {
  const r = await fetch(`${base}${path}`, { headers: as(handle) });
  return { status: r.status, body: r.status === 200 ? await r.json() : null };
};

await check('GET /api/me returns current user', async () => {
  const { status, body } = await get('/api/me');
  assert(status === 200, `status ${status}`);
  assert(body.handle === 'elf.bob' && body.role === 'elf', 'unexpected user');
});

await check('santa.claus is the B2B client role', async () => {
  const { body } = await get('/api/me', 'santa.claus');
  assert(body.role === 'client', `role ${body.role}`);
});

await check('GET /api/doctors returns the pool, soonest free slot first', async () => {
  const { status, body } = await get('/api/doctors');
  assert(status === 200, `status ${status}`);
  assert(body.length >= 3, 'expected doctor pool');
  const d = body[0];
  assert(typeof d.name === 'string' && typeof d.nextAvailableAt === 'string' && typeof d.minutesUntil === 'number', 'bad doctor shape');
  const times = body.map(x => x.nextAvailableAt).filter(Boolean);
  assert(times.every((t, i) => i === 0 || times[i - 1] <= t), 'not sorted by nextAvailableAt');
});

await check('GET /api/doctors/{id} returns one doctor, 404 when unknown', async () => {
  assert((await get('/api/doctors/1')).status === 200, 'doctor 1 missing');
  assert((await get('/api/doctors/9999')).status === 404, 'expected 404');
});

await check('Dr. Olaf Snowman is in the doctor pool with a free slot', async () => {
  const { body } = await get('/api/doctors');
  const olaf = body.find(d => d.handle === 'dr.olaf');
  assert(olaf && olaf.name === 'Dr. Olaf Snowman', 'dr.olaf missing');
  assert(typeof olaf.nextAvailableAt === 'string', 'dr.olaf has no free slot');
});

await check('GET /api/appointments/available returns future free slots, soonest first', async () => {
  const { status, body } = await get('/api/appointments/available');
  assert(status === 200, `status ${status}`);
  assert(body.length > 0, 'no free slot');
  const now = Date.now();
  assert(body.every(s => typeof s.doctorName === 'string' && new Date(s.startsAt).getTime() > now), 'bad slot');
  assert(body.every((s, i) => i === 0 || body[i - 1].startsAt <= s.startsAt), 'not sorted by startsAt');
});

await check('GET /api/appointments is scoped to the caller', async () => {
  const bob = (await get('/api/appointments', 'elf.bob')).body;
  assert(bob.length > 0 && bob.every(a => a.elfId === 'elf.bob'), 'elf sees other elves');
  assert(bob.every(a => a.status !== 'AVAILABLE'), 'free slots in my appointments');
  const all = (await get('/api/appointments', 'santa.claus')).body;
  assert(all.length > bob.length, 'client should see every appointment');
});

await check('book a free slot, then cancel it', async () => {
  const free = (await get('/api/appointments/available')).body;
  const slot = free[free.length - 1];
  const booked = await fetch(`${base}/api/appointments/${slot.id}/book`, {
    method: 'POST', headers: { ...as('elf.nora'), ...json }, body: JSON.stringify({ reason: 'contract test' }),
  });
  assert(booked.status === 200, `book: ${booked.status}`);
  const a = await booked.json();
  assert(a.status === 'BOOKED' && a.elfId === 'elf.nora' && a.joinUrl, 'bad booked appointment');

  const again = await fetch(`${base}/api/appointments/${slot.id}/book`, {
    method: 'POST', headers: { ...as('elf.bob'), ...json }, body: JSON.stringify({ reason: 'too late' }),
  });
  assert(again.status === 409, `double booking: ${again.status}`);

  const cancelled = await fetch(`${base}/api/appointments/${slot.id}/cancel`, { method: 'POST', headers: as('elf.nora') });
  assert(cancelled.status === 204, `cancel: ${cancelled.status}`);
  const mine = (await get('/api/appointments', 'elf.nora')).body;
  assert(!mine.some(x => x.id === slot.id && x.status === 'BOOKED'), 'still booked after cancel');
});

await check('booking without a reason is rejected', async () => {
  const free = (await get('/api/appointments/available')).body;
  const r = await fetch(`${base}/api/appointments/${free[0].id}/book`, {
    method: 'POST', headers: { ...as('elf.bob'), ...json }, body: JSON.stringify({ reason: '' }),
  });
  assert(r.status === 400, `status ${r.status}`);
});

await check('PATCH /api/appointments/{id}/status updates the status', async () => {
  const schedule = (await get('/api/appointments', 'dr.holly')).body;
  const done = schedule.find(a => a.status === 'DONE');
  assert(done, 'no DONE appointment in dr.holly schedule');
  const r = await fetch(`${base}/api/appointments/${done.id}/status`, {
    method: 'PATCH', headers: { ...as('dr.holly'), ...json }, body: JSON.stringify({ status: 'DONE' }),
  });
  assert(r.status === 200, `status ${r.status}`);
});

process.exit(failures ? 1 : 0);
