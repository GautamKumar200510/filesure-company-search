import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeDatasetMetadata, parseCompaniesCsv } from '../src/data/csvParser.ts';
import { createCompanySearchEngine, MAX_QUERY_LENGTH } from '../src/utils/search.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const csvPath = path.resolve(__dirname, '../public/companies.csv');
const csvText = fs.readFileSync(csvPath, 'utf8');

const companies = parseCompaniesCsv(csvText);
const meta = computeDatasetMetadata(companies);
const engine = createCompanySearchEngine(companies);

let passed = 0;
function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

test('Dataset loads all 600 original records with unique CINs', () => {
  assert.equal(companies.length, 600);
  assert.equal(new Set(companies.map((c) => c.company_number)).size, 600);
  assert.equal(meta.states.length, 10);
  assert.equal(meta.statuses.length, 4);
  assert.equal(meta.withOldNameCount, 90);
});

test('1. Exact registered company name ranks first with exact_name', () => {
  const res = engine.search('Chandika Textiles Private Limited');
  assert.ok(res.totalMatching >= 3);
  assert.equal(res.items[0].matchType, 'exact_name');
  assert.equal(res.items[0].company.name, 'Chandika Textiles Private Limited');
});

test('2. Partial registered company name finds matches', () => {
  const res = engine.search('Quillon Agro');
  assert.ok(res.totalMatching >= 2);
  assert.ok(res.items.some((i) => i.company.company_number === 'U91543WB1991PTC100411'));
});

test('3. Misspelled company names return accurate fuzzy matches', () => {
  const cases = [
    ['Bluepeik', 'Bluepeak'],
    ['Sahyadrya Helthcare', 'Sahyadriya Healthcare'],
    ['Harborly Logistcs', 'Harbourly Logistics'],
    ['Kaverya Chemicls', 'Kaveriya Chemicals'],
    ['Zephyros', 'Zephyrus'],
    ['Everlyne Fods', 'Everline Foods'],
  ];
  for (const [typo, expectedSubstr] of cases) {
    const res = engine.search(typo);
    assert.ok(res.totalMatching > 0, `Expected hits for typo "${typo}"`);
    const topMatchText = `${res.items[0].company.name} ${res.items[0].company.old_name}`.toLowerCase();
    assert.ok(
      topMatchText.includes(expectedSubstr.toLowerCase()),
      `Top result for "${typo}" was "${res.items[0].company.name}" (old: "${res.items[0].company.old_name}"), expected "${expectedSubstr}"`
    );
    console.log(`   ↳ "${typo}" → "${res.items[0].company.name}" (${res.items[0].matchType}, score=${res.items[0].score.toFixed(3)})`);
  }
});

test('4. Previous company name search finds renamed company (incl. Pvt Ltd ↔ Private Limited)', () => {
  const res1 = engine.search('Everline Foods Pvt Ltd');
  assert.equal(res1.items[0].company.company_number, 'U91543WB1991PTC100411');
  assert.equal(res1.items[0].matchType, 'exact_old_name');

  const res2 = engine.search('Everline Foods Private Limited');
  assert.equal(res2.items[0].company.company_number, 'U91543WB1991PTC100411');
  assert.equal(res2.items[0].matchType, 'exact_old_name');

  const res3 = engine.search('Harbourly Electricals');
  assert.ok(
    res3.items.some(
      (i) => i.company.company_number === 'U16488TG1997PTC100685' && i.matchField === 'old_name'
    )
  );
});

test('5. Exact company number (CIN) returns exact match #1 (case/space tolerant)', () => {
  const res = engine.search('  u91543wb1991ptc100411  ');
  assert.equal(res.items[0].company.company_number, 'U91543WB1991PTC100411');
  assert.equal(res.items[0].matchType, 'exact_cin');
});

test('6. Partial company number matches accurately', () => {
  const resSuffix = engine.search('100411');
  assert.ok(resSuffix.totalMatching >= 1);
  assert.equal(resSuffix.items[0].company.company_number, 'U91543WB1991PTC100411');
  assert.equal(resSuffix.items[0].matchType, 'partial_cin');

  const resStateYear = engine.search('MH1991');
  assert.ok(resStateYear.totalMatching >= 1);
  assert.ok(resStateYear.items.every((i) => i.company.company_number.includes('MH1991')));
});

test('7. Punctuation differences & missing middle words handled', () => {
  const punctRes = engine.search('Girnar Infra India Limited');
  assert.equal(punctRes.items[0].company.name, 'Girnar Infra (India) Limited');

  const missingWordRes = engine.search('Bluepeak Limited');
  assert.ok(missingWordRes.totalMatching > 0);
  assert.ok(
    missingWordRes.items.every((i) =>
      `${i.company.name} ${i.company.old_name}`.toLowerCase().includes('bluepeak')
    )
  );
  // Current registered name matches must rank ahead of previous-name matches
  assert.ok(missingWordRes.items[0].company.name.toLowerCase().includes('bluepeak'));
  assert.equal(missingWordRes.items[0].matchField, 'name');
});

test('8. Similar / duplicate company names are all returned and distinguishable', () => {
  const res = engine.search('Manthan Logistics Private Limited');
  const exactHits = res.items.filter(
    (i) => i.company.name === 'Manthan Logistics Private Limited'
  );
  assert.equal(exactHits.length, 5);
  assert.equal(new Set(exactHits.map((i) => i.company.company_number)).size, 5);
});

test('9. State filter, Status filter, and combined filters work accurately', () => {
  const stateRes = engine.search('', { state: 'Karnataka' });
  assert.equal(stateRes.totalMatching, meta.stateCounts.Karnataka);
  assert.ok(stateRes.items.every((i) => i.company.state === 'Karnataka'));

  const statusRes = engine.search('', { status: 'Amalgamated' });
  assert.equal(statusRes.totalMatching, meta.statusCounts.Amalgamated);
  assert.ok(statusRes.items.every((i) => i.company.status === 'Amalgamated'));

  const comboRes = engine.search('', { state: 'Maharashtra', status: 'Active' });
  assert.ok(comboRes.totalMatching > 0);
  assert.ok(
    comboRes.items.every(
      (i) => i.company.state === 'Maharashtra' && i.company.status === 'Active'
    )
  );

  const searchCombo = engine.search('Bluepeak', { state: 'Rajasthan', status: 'Active' });
  assert.ok(searchCombo.totalMatching > 0);
  assert.ok(
    searchCombo.items.every(
      (i) => i.company.state === 'Rajasthan' && i.company.status === 'Active'
    )
  );
});

test('10. Empty and whitespace-only input returns full dataset gracefully', () => {
  assert.equal(engine.search('').totalMatching, 600);
  assert.equal(engine.search('    \t  ').totalMatching, 600);
  assert.equal(engine.search('   ').isEmptyQuery, true);
});

test('11. Meaningless / garbage / symbol-only queries return 0 false positives', () => {
  const junkQueries = [
    'zzzzqqqqxxxx',
    'qwertyuiopasdf',
    'banana pizza rocket',
    '!!!@@@###',
    '---',
    '99999999999',
  ];
  for (const q of junkQueries) {
    const res = engine.search(q);
    assert.equal(
      res.totalMatching,
      0,
      `Expected 0 results for meaningless query "${q}", got ${res.totalMatching} (top: ${res.items[0]?.company.name})`
    );
  }
});

test('12. Very long search input is safely truncated without crashing', () => {
  const longQuery = 'Bluepeak '.repeat(40);
  const res = engine.search(longQuery);
  assert.equal(res.wasTruncated, true);
  assert.ok(res.effectiveQuery.length <= MAX_QUERY_LENGTH);
});

test('13. Extra spaces and mixed casing normalized seamlessly', () => {
  const res = engine.search('   qUiLlOn    AgRo   InDiA  ');
  assert.ok(res.totalMatching >= 2);
  assert.equal(res.items[0].company.name, 'Quillon Agro India Private Limited');
  assert.ok(res.items.some((i) => i.company.company_number === 'U91543WB1991PTC100411'));
  assert.ok(res.items.some((i) => i.company.company_number === 'U63545DL2023PTC158499'));
});

test('14. Sorting options order records deterministically', () => {
  const capDesc = engine.search('', { sortBy: 'capital_desc' });
  assert.equal(capDesc.items[0].company.paid_up_capital_inr, 49900000);

  const capAsc = engine.search('', { sortBy: 'capital_asc' });
  assert.equal(capAsc.items[0].company.paid_up_capital_inr, 200000);

  const incAsc = engine.search('', { sortBy: 'incorporated_asc' });
  assert.equal(incAsc.items[0].company.incorporated, '1985-01-05');

  const incDesc = engine.search('', { sortBy: 'incorporated_desc' });
  assert.equal(incDesc.items[0].company.incorporated, '2024-12-17');
});

test('15. findByCin handles case/whitespace and missing CINs', () => {
  const hit = engine.findByCin(' u63241up2023ptc100000 ');
  assert.equal(hit?.name, 'Chandika Textiles Private Limited');
  assert.equal(engine.findByCin('U00000XX9999PTC999999'), undefined);
});

console.log(`\nALL ${passed} SEARCH TEST SUITES PASSED!`);
