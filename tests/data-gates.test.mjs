// Build gates on the data (/methodology/#last-verified): a fact with no source, a
// check date in the future, or a fact past the 60-day re-check line stops the build.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dataGateIssues } from '../src/lib/data-gates.mjs';

const vendor = (dates = {}) => ({
  slug: 'acme',
  sources: [
    {
      field: 'category',
      url: 'https://acme.example',
      verified: dates.src ?? '2026-12-01',
    },
  ],
  compliance: [
    {
      cert: 'ISO27001',
      scope: 'company',
      evidence_url: 'https://acme.example/t',
      verified: dates.cert ?? '2026-12-01',
    },
  ],
  pricing: { model: 'unknown', public: 'unknown' },
  sovereignty: {},
  isolation: { level: 'unknown' },
});
const kinds = (r) => r.map((i) => i.kind).sort();

test('clean data passes', () => {
  assert.deepEqual(
    dataGateIssues({ vendors: [vendor()], today: '2026-12-24' }),
    [],
  );
});

test('a source dated after today fails', () => {
  const r = dataGateIssues({
    vendors: [vendor({ src: '2026-12-25' })],
    today: '2026-12-24',
  });
  assert.deepEqual(kinds(r), ['future']);
  assert.match(r[0].detail, /category/);
});

test('a fact 61 days past its check fails; 60 days passes', () => {
  assert.deepEqual(
    dataGateIssues({
      vendors: [vendor({ cert: '2026-10-24' })],
      today: '2026-12-23',
    }),
    [],
  );
  const r = dataGateIssues({
    vendors: [vendor({ cert: '2026-10-24' })],
    today: '2026-12-24',
  });
  assert.deepEqual(kinds(r), ['overdue']);
  assert.match(r[0].detail, /compliance\.ISO27001.*61 days/);
});

test('a populated fact block without an evidence URL fails as unsourced', () => {
  const v = vendor();
  v.pricing = { model: 'per GPU-hour', public: true, verified: '2026-12-01' };
  assert.deepEqual(
    kinds(dataGateIssues({ vendors: [v], today: '2026-12-24' })),
    ['unsourced'],
  );
});

test('pricing sheets: checked date and per-offer sources are gated too', () => {
  const sheet = {
    vendor: 'acme',
    checked: '2026-10-01',
    offers: [{ gpu: 'L4', price: 1, source: '' }],
  };
  assert.deepEqual(
    kinds(
      dataGateIssues({ vendors: [], pricing: [sheet], today: '2026-12-24' }),
    ),
    ['overdue', 'unsourced'],
  );
});

test('changelog and change-log dates may not be in the future', () => {
  const r = dataGateIssues({
    vendors: [],
    dated: [{ where: 'data/changes.yaml acme', date: '2027-01-01' }],
    today: '2026-12-24',
  });
  assert.deepEqual(kinds(r), ['future']);
});

test('a certification without a scope, or an unclear one without a quote, stops the build', () => {
  const v = vendor();
  delete v.compliance[0].scope;
  assert.deepEqual(
    kinds(dataGateIssues({ vendors: [v], today: '2026-12-24' })),
    ['unscoped'],
  );
  v.compliance[0].scope = 'unclear';
  assert.deepEqual(
    kinds(dataGateIssues({ vendors: [v], today: '2026-12-24' })),
    ['unscoped'],
  );
  v.compliance[0].scope_note = 'Coverage is in the audit report only.';
  assert.deepEqual(dataGateIssues({ vendors: [v], today: '2026-12-24' }), []);
});
