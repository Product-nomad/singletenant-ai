// The structured change log (data/changes.yaml): one row per changed field,
// diffed from the vendor YAML so it can't drift from what was published.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  changeId,
  changelogTimeline,
  changesSchema,
  diffVendor,
  keepHandWritten,
  missingRows,
  splitForSync,
} from '../src/lib/changes.mjs';

const base = {
  slug: 'acme',
  name: 'Acme',
  category: 'dedicated-gpu',
  tagline: 'GPUs',
  regions: ['US'],
  compliance: [
    {
      cert: 'SOC2_TYPE2',
      level: 'stated',
      evidence_url: 'https://acme.example/trust',
      verified: '2026-12-01',
    },
  ],
  pricing: {
    model: 'per hour',
    public: true,
    evidence_url: 'https://acme.example/p',
    verified: '2026-12-01',
  },
  sovereignty: {
    data_residency_guarantee: 'unknown',
    parent_jurisdiction: 'US',
    evidence_url: 'https://acme.example/dpa',
    verified: '2026-12-01',
  },
  isolation: {
    level: 'dedicated-gpus',
    evidence_url: 'https://acme.example/iso',
    verified: '2026-12-01',
  },
  sources: [
    {
      field: 'regions',
      url: 'https://acme.example/regions',
      verified: '2026-12-01',
    },
  ],
};
const patch = (p) => ({ ...structuredClone(base), ...p });

test('a date-only re-check is not a change', () => {
  const b = structuredClone(base);
  b.sources[0].verified = '2026-12-20';
  b.pricing.verified = '2026-12-20';
  assert.deepEqual(diffVendor(base, b), []);
});

test('a changed value is one row with old, new and the new source', () => {
  const b = patch({ regions: ['US', 'EU'] });
  b.sources[0].verified = '2026-12-20';
  assert.deepEqual(diffVendor(base, b), [
    {
      field: 'regions',
      old: ['US'],
      new: ['EU', 'US'],
      source_url: 'https://acme.example/regions',
    },
  ]);
});

test('certifications are diffed one by one, including added and removed', () => {
  const b = patch({
    compliance: [
      {
        cert: 'SOC2_TYPE2',
        level: 'contractual',
        evidence_url: 'https://acme.example/soc',
        verified: '2026-12-20',
      },
      {
        cert: 'ISO27001',
        level: 'stated',
        evidence_url: 'https://acme.example/iso27001',
        verified: '2026-12-20',
      },
    ],
  });
  assert.deepEqual(diffVendor(base, b), [
    {
      field: 'compliance.ISO27001',
      old: null,
      new: 'stated',
      source_url: 'https://acme.example/iso27001',
    },
    {
      field: 'compliance.SOC2_TYPE2',
      old: 'stated',
      new: 'contractual',
      source_url: 'https://acme.example/soc',
    },
  ]);
  assert.deepEqual(
    diffVendor(b, base).map((r) => [r.field, r.new]),
    [
      ['compliance.ISO27001', null],
      ['compliance.SOC2_TYPE2', 'stated'],
    ],
  );
});

test('adding a condition to a certification is a change to it', () => {
  const entry = {
    cert: 'GDPR_DPA',
    level: 'stated',
    evidence_url: 'https://acme.example/dpa',
    verified: '2026-12-20',
  };
  const b = patch({ compliance: [entry] });
  const a = patch({
    compliance: [{ ...entry, condition: 'with an Enterprise plan' }],
  });
  const rows = diffVendor(b, a);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].field, 'compliance.GDPR_DPA');
  assert.equal(rows[0].old, 'stated');
  assert.equal(rows[0].new, 'stated (with an Enterprise plan)');
});

test('setting or changing a certification scope is a change to it', () => {
  const entry = {
    cert: 'SOC3',
    level: 'stated',
    evidence_url: 'https://acme.example/soc',
    verified: '2026-12-20',
  };
  const b = patch({ compliance: [entry] });
  const a = patch({
    compliance: [{ ...entry, level: 'contractual', scope: 'service' }],
  });
  const rows = diffVendor(b, a);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].old, 'stated');
  assert.equal(rows[0].new, 'contractual, scope: service');
  const c = patch({
    compliance: [
      { ...entry, condition: 'for X', scope: 'unclear', scope_note: 'n' },
    ],
  });
  assert.equal(diffVendor(b, c)[0].new, 'stated (for X), scope: unclear');
});

test('a new vendor is one "added" row and a removed one is one "removed" row', () => {
  assert.deepEqual(diffVendor(null, base), [
    { field: null, old: null, new: null, source_url: null, type: 'added' },
  ]);
  assert.deepEqual(diffVendor(base, null), [
    { field: null, old: null, new: null, source_url: null, type: 'removed' },
  ]);
});

test('ids are stable and readable', () => {
  assert.equal(
    changeId({
      date: '2026-12-14',
      vendor: 'acme',
      field: 'compliance.FEDRAMP',
    }),
    '2026-12-14-acme-compliance-fedramp',
  );
  assert.equal(
    changeId({ date: '2026-12-14', vendor: 'acme', field: null }),
    '2026-12-14-acme',
  );
});

test('sync keeps pending rows already on the base branch and rebuilds only its own', () => {
  const base = [
    { id: 'main-pending', commit: null },
    { id: 'old', commit: 'abc1234' },
  ];
  const branch = [...base, { id: 'mine', commit: null }];
  const { kept, pending } = splitForSync(branch, base);
  assert.deepEqual(
    kept.map((r) => r.id),
    ['main-pending', 'old'],
  );
  assert.deepEqual(
    pending.map((r) => r.id),
    ['mine'],
  );
});

test('missingRows finds a field change with no row in the log', () => {
  const diffs = [{ vendor: 'acme', field: 'regions', new: ['EU', 'US'] }];
  assert.equal(missingRows(diffs, []).length, 1);
  assert.equal(
    missingRows(diffs, [
      { vendor: 'acme', field: 'regions', new: ['EU', 'US'] },
    ]).length,
    0,
  );
});

test('data/changes.yaml validates: unique ids, newest first, only known types', () => {
  const rows = parse(readFileSync('data/changes.yaml', 'utf8')) ?? [];
  const res = changesSchema.safeParse(rows);
  assert.ok(res.success, JSON.stringify(res.error?.issues?.slice(0, 3)));
});

test('the changelog timeline attaches each row to its entry and keeps the rest', () => {
  const entries = [
    {
      date: '2026-12-14',
      type: 'corrected',
      vendors: ['acme'],
      summary: 'Fixed.',
      sources: [],
    },
    {
      date: '2026-12-12',
      type: 'updated',
      vendors: ['zed'],
      summary: 'Prices.',
      sources: [],
    },
  ];
  const rows = [
    { id: 'a', date: '2026-12-14', vendor: 'acme', field: 'regions' },
    { id: 'b', date: '2026-12-14', vendor: 'other', field: 'notes' },
  ];
  const t = changelogTimeline(entries, rows);
  assert.deepEqual(
    t.map((d) => d.date),
    ['2026-12-14', '2026-12-12'],
  );
  assert.deepEqual(
    t[0].entries[0].rows.map((r) => r.id),
    ['a'],
  );
  assert.deepEqual(
    t[0].unmatched.map((r) => r.id),
    ['b'],
  );
  assert.deepEqual(t[1].entries[0].rows, []);
});

test('a rebuilt log keeps who changed, the reason and the type written by hand', () => {
  const r = (date, old, now, over = {}) => ({
    date,
    vendor: 'a',
    field: 'regions',
    old,
    new: now,
    type: 'updated',
    reason: 'commit subject',
    cause: null,
    ...over,
  });
  const hand = [
    r('2026-12-28', ['EU'], ['EU', 'GB'], {
      cause: 'record',
      reason: 'We missed it.',
      type: 'corrected',
    }),
    r('2026-12-05', ['US'], ['EU'], { cause: 'vendor' }),
    r('2026-12-01', ['US'], ['EU']),
  ];
  const out = keepHandWritten(
    [
      r('2026-12-29', ['EU'], ['EU', 'GB']),
      r('2026-12-05', ['US'], ['EU']),
      r('2026-12-01', ['US'], ['EU']),
      r('2027-01-02', ['EU'], []),
    ],
    hand,
  );
  assert.deepEqual(
    out.map((x) => x.cause),
    ['record', 'vendor', null, null],
  );
  assert.equal(out[0].reason, 'We missed it.');
  assert.equal(out[0].date, '2026-12-28');
  assert.equal(out[3].reason, 'commit subject');
});
