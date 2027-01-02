import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCompanies } from '../src/lib/change-log.mjs';
import {
  companyFor,
  companyWords,
  NO_PARENT,
  ownerWords,
  topCountry,
  topWords,
} from '../src/lib/companies.mjs';
import { recordWithoutLate } from '../src/lib/late.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';
import { companiesSchema } from '../src/schemas/company.mjs';

const rows = loadCompanies();
const of = (slug) => rows.find((r) => r.vendor === slug);

test('every vendor has both facts, or shows neither', () => {
  const all = readVendors();
  const slugs = all.map((v) => v.slug);
  assert.deepEqual(
    rows.filter((r) => !slugs.includes(r.vendor)).map((r) => r.vendor),
    [],
  );
  assert.deepEqual(
    all
      .filter((v) => v.sovereignty.parent_jurisdiction !== 'unknown')
      .map((v) => v.slug)
      .filter((s) => !of(s)),
    [],
  );
});

test('no parent named: said with where we looked, and never as a parent', () => {
  const modal = of('modal');
  assert.equal(ownerWords(modal), NO_PARENT);
  assert.ok(modal.looked.length >= 3);
  assert.match(
    companyWords(modal),
    /Modal Labs, Inc\. \(United States\)\. No parent named\./,
  );
  assert.equal(topWords(modal, 'US'), 'United States, no parent named');
  for (const bad of [
    { ...modal, looked: undefined },
    { ...modal, owner: of('scaleway').owner },
  ])
    assert.equal(companiesSchema.safeParse([bad]).success, false);
});

test('an owner in another country than the company you sign with is the one that counts', () => {
  const exo = of('exoscale');
  assert.equal(exo.signs_with[0].country, 'CH');
  assert.equal(topCountry(exo), 'MX');
  assert.match(
    ownerWords(exo),
    /América Móvil.*\(Mexico\), through Telekom Austria/,
  );
});

test('a row that no longer agrees with the checked record is not shown', () => {
  assert.ok(companyFor(rows, 'modal', 'US'));
  assert.equal(companyFor(rows, 'modal', 'GB'), null);
  assert.equal(companyFor(rows, 'modal', 'unknown'), null);
});

test('a late answer takes both facts out of the published record', () => {
  const record = {
    parent_jurisdiction: 'US',
    company: of('modal'),
    last_verified: '2026-10-01',
    sovereign_for: [],
    sources: [
      {
        field: 'sovereignty.parent_jurisdiction',
        url: 'https://modal.com/legal/terms',
        verified: '2026-10-01',
      },
    ],
  };
  const late = recordWithoutLate(record, '2027-01-02');
  assert.equal(late.parent_jurisdiction, 'unknown');
  assert.equal(late.company, undefined);
});
