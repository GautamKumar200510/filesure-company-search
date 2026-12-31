import assert from 'node:assert/strict';

const BASE = 'http://localhost:3001';

async function run() {
  const health = await fetch(`${BASE}/api/health`).then((r) => r.json());
  assert.equal(health.status, 'ok');
  assert.equal(health.totalCompanies, 600);
  console.log('PASS: GET /api/health', health);

  const meta = await fetch(`${BASE}/api/meta`).then((r) => r.json());
  assert.equal(meta.totalCompanies, 600);
  assert.equal(meta.states.length, 10);
  assert.equal(meta.statuses.length, 4);
  console.log('PASS: GET /api/meta (10 states, 4 statuses)');

  const list = await fetch(`${BASE}/api/companies?q=Bluepeik&page=1&pageSize=5`).then((r) => r.json());
  assert.ok(list.total > 0);
  assert.ok(list.items.length <= 5);
  assert.ok(list.items[0].company.name.includes('Bluepeak'));
  console.log(`PASS: GET /api/companies?q=Bluepeik → ${list.total} hits, top="${list.items[0].company.name}"`);

  const filtered = await fetch(
    `${BASE}/api/companies?state=Karnataka&status=Active&sortBy=capital_desc&pageSize=5`
  ).then((r) => r.json());
  assert.ok(filtered.total > 0);
  assert.ok(
    filtered.items.every(
      (i) => i.company.state === 'Karnataka' && i.company.status === 'Active'
    )
  );
  console.log(`PASS: GET /api/companies filtered (Karnataka + Active) → ${filtered.total} hits`);

  const detail = await fetch(`${BASE}/api/companies/U91543WB1991PTC100411`).then((r) => r.json());
  assert.equal(detail.name, 'Quillon Agro India Private Limited');
  assert.equal(detail.old_name, 'Everline Foods Pvt Ltd');
  console.log('PASS: GET /api/companies/U91543WB1991PTC100411');

  const missing = await fetch(`${BASE}/api/companies/DOESNOTEXIST`);
  assert.equal(missing.status, 404);
  console.log('PASS: GET /api/companies/DOESNOTEXIST → 404');

  const nonsense = await fetch(`${BASE}/api/companies?q=zzzzqqqqxxxx`).then((r) => r.json());
  assert.equal(nonsense.total, 0);
  console.log('PASS: GET /api/companies?q=zzzzqqqqxxxx → 0 false positives');

  console.log('\nALL API ENDPOINT TESTS PASSED!');
}

run().catch((err) => {
  console.error('API TEST FAILED:', err);
  process.exit(1);
});
