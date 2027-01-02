import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reportsSchema, withReports } from '../src/lib/cert-reports.mjs';
import { loadReports } from '../src/lib/change-log.mjs';
import { certValue, reportWords } from '../src/lib/labels.mjs';
import { pairFacts } from '../src/lib/pair-facts.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const row = {
  vendor: 'a',
  cert: 'SOC2_TYPE2',
  access: 'request',
  how: 'ask for access in its trust centre',
  url: 'https://trust.example.com/',
  quote: 'Request access',
  checked: '2027-01-02',
};
const rec = (level, cert = 'SOC2_TYPE2') => ({
  slug: 'a',
  compliance: [{ cert, level, scope: 'product' }],
});
const shown = (d, rows) => withReports(d, rows).compliance[0];

test('a report offered on request says so, how to get it, and no type or date the vendor did not give', () => {
  const c = shown(rec('contractual'), [row]);
  assert.match(certValue(c), /^Report on request, not seen by us/);
  assert.equal(
    reportWords(c),
    'How to get it: ask for access in its trust centre.',
  );
  const full = shown(rec('contractual'), [
    { ...row, type: 'Type II', dated: '2025' },
  ]);
  assert.match(reportWords(full), /The vendor says: Type II, 2025\.$/);
});

test("a report we opened is contractual; no way to get one is the vendor's word", () => {
  const { how: _h, ...seen } = { ...row, access: 'seen' };
  assert.match(certValue(shown(rec('contractual'), [seen])), /^Contractual/);
  assert.match(
    certValue(shown(rec('contractual'), [])),
    /^Stated by the vendor/,
  );
  assert.match(certValue(shown(rec('stated'), [row])), /^Stated by the vendor/);
});

test('agreements keep their own level', () => {
  assert.equal(shown(rec('contractual', 'GDPR_DPA'), []).level, 'contractual');
});

test('a report on request needs to say how to get it', () => {
  const { how: _h, ...bad } = row;
  assert.throws(() => reportsSchema.parse([bad]));
  assert.throws(() => reportsSchema.parse([{ ...row, access: 'seen' }]));
  assert.throws(() => reportsSchema.parse([{ ...row, cert: 'GDPR_DPA' }]));
});

test('a comparison is not called out of date because we could not read a report', () => {
  const v = withReports({ ...rec('contractual'), sovereignty: {} }, [row]);
  assert.deepEqual(pairFacts(v).certifications, ['SOC2_TYPE2 contractual']);
});

test('every row matches a certificate we list, once', () => {
  const rows = loadReports();
  const held = new Set(
    readVendors('src/content/vendors').flatMap((v) =>
      v.compliance.map((c) => `${v.slug}.${c.cert}`),
    ),
  );
  const keys = rows.map((r) => `${r.vendor}.${r.cert}`);
  assert.equal(new Set(keys).size, keys.length);
  for (const k of keys) assert.ok(held.has(k), k);
});
