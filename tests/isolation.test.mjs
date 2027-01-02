// Isolation level (/editorial-policy/#what-qualifies): every profile records
// the most isolated level its vendor documents, with its own source, or
// 'unknown' with none.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ISOLATION_LEVELS, vendorSchema } from '../src/schemas/vendor.mjs';

const SRC = 'https://example.com/isolation';
const base = () => ({
  slug: 'example-vendor',
  name: 'Example Vendor',
  url: 'https://example.com',
  category: 'dedicated-gpu',
  tagline: 'Dedicated GPU inference for example workloads',
  last_verified: '2026-12-01',
  sources: [
    { field: 'category', url: 'https://example.com', verified: '2026-12-01' },
    { field: 'tagline', url: 'https://example.com', verified: '2026-12-01' },
    { field: 'isolation', url: SRC, verified: '2026-12-01' },
  ],
  pricing: { model: 'unknown' },
  sovereignty: {},
  isolation: {
    level: 'dedicated-nodes',
    evidence_url: SRC,
    verified: '2026-12-01',
  },
});
const ok = (v) => vendorSchema.safeParse(v).success;
const messages = (v) =>
  vendorSchema.safeParse(v).error?.issues.map((i) => i.message) ?? [];

test('the levels run from provisioned throughput to on-premises', () => {
  assert.deepEqual(ISOLATION_LEVELS, [
    'provisioned-throughput',
    'reserved-throughput',
    'dedicated-gpus',
    'dedicated-nodes',
    'isolated-network',
    'customer-vpc',
    'on-premises',
  ]);
});

test('a sourced isolation level validates', () => {
  assert.ok(ok(base()), messages(base()).join('; '));
});

test('every profile must state an isolation level, even if unknown', () => {
  const v = base();
  delete v.isolation;
  v.sources = v.sources.filter((s) => s.field !== 'isolation');
  assert.equal(ok(v), false);
});

test('a level outside the vocabulary fails', () => {
  const v = base();
  v.isolation.level = 'single-tenant';
  assert.equal(ok(v), false);
});

test('a populated level needs an evidence_url', () => {
  const v = base();
  delete v.isolation.evidence_url;
  assert.ok(messages(v).includes('populated facts require an evidence_url'));
});

test('a populated level needs an isolation source', () => {
  const v = base();
  v.sources = v.sources.filter((s) => s.field !== 'isolation');
  assert.ok(messages(v).includes('no source for field isolation'));
});

test('unknown needs no source and may not carry evidence', () => {
  const v = base();
  v.isolation = { level: 'unknown' };
  v.sources = v.sources.filter((s) => s.field !== 'isolation');
  assert.ok(ok(v), messages(v).join('; '));
  v.isolation.evidence_url = SRC;
  assert.equal(ok(v), false);
});

test('every level has a display label; unknown reads Not verified', async () => {
  const { isolationLabel } = await import('../src/lib/labels.mjs');
  for (const l of ISOLATION_LEVELS) {
    assert.notEqual(isolationLabel(l), 'Not verified', l);
  }
  assert.equal(isolationLabel('unknown'), 'Not verified');
});

test('the open dataset carries the isolation level with its evidence', async () => {
  const { datasetRecords, toCsv, CSV_COLUMNS } = await import(
    '../src/lib/dataset.mjs'
  );
  const [r] = datasetRecords([{ data: base() }]);
  assert.deepEqual(r.isolation, {
    level: 'dedicated-nodes',
    evidence_url: SRC,
    verified: '2026-12-01',
  });
  const [head, row] = toCsv([r]).split('\r\n');
  const col = CSV_COLUMNS.indexOf('isolation_level');
  assert.ok(col > 0);
  assert.equal(head.split(',')[col], 'isolation_level');
  assert.equal(row.split(',')[col], 'dedicated-nodes');
});
