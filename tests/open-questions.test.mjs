// /open-questions/: questions come from the published data and close when it holds an answer (src/lib/open-questions.mjs).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { changesSchema } from '../src/lib/changes.mjs';
import { datasetRecords } from '../src/lib/dataset.mjs';
import {
  answeredQuestions,
  daysOpen,
  openQuestions,
  SECTIONS,
} from '../src/lib/open-questions.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const vendors = datasetRecords(
  readVendors('src/content/vendors').map((data) => ({ data })),
);
const changes = changesSchema.parse(
  parse(readFileSync('data/changes.yaml', 'utf8')),
);
const looked = parse(readFileSync('data/no-evidence.yaml', 'utf8'));
const E = { evidence_url: 'https://a.example/x', verified: '2026-12-20' };
const cert = (c, over = {}) => ({
  cert: c,
  level: 'contractual',
  scope: 'product',
  ...E,
  ...over,
});
const full = (over = {}) => ({
  slug: 'a',
  name: 'A',
  isolation: { level: 'dedicated-gpus' },
  regions: ['GB'],
  parent_jurisdiction: 'GB',
  data_residency: { level: 'stated' },
  pricing: { public: true },
  compliance: ['SOC2_TYPE2', 'ISO27001', 'HIPAA_BAA', 'GDPR_DPA'].map((c) =>
    cert(c),
  ),
  ...over,
});
const row = (date, field, old, now, over = {}) => ({
  date,
  type: 'updated',
  vendor: 'a',
  field,
  old,
  new: now,
  source_url: 'https://a.example/x',
  ...over,
});
const ADDED = row('2026-07-08', null, null, null, { type: 'added' });
const RES = 'sovereignty.data_residency_guarantee';

test('a full record has no questions; each kind of gap makes exactly one', () => {
  assert.deepEqual(openQuestions([full()], [ADDED]), []);
  for (const gap of [
    { isolation: { level: 'unknown' } },
    { regions: [] },
    { parent_jurisdiction: 'unknown' },
    { data_residency: { level: 'unknown' } },
    { pricing: { public: 'unknown' } },
    { compliance: full().compliance.slice(1) },
    {
      compliance: [
        ...full().compliance,
        cert('C5', { scope: 'unclear', scope_note: 'Not listed.' }),
      ],
    },
  ]) {
    const q = openQuestions([full(gap)], [ADDED]);
    assert.equal(q.length, 1, JSON.stringify(gap));
    assert.equal(q[0].since, '2026-07-08');
    assert.match(q[0].note, /^No public evidence found/);
  }
});

test('a sourced answer closes the question and lists it as answered', () => {
  const before = full({ data_residency: { level: 'unknown' } });
  assert.equal(openQuestions([before], [ADDED]).length, 1);
  const log = [row('2027-01-03', RES, 'unknown', 'stated'), ADDED];
  assert.deepEqual(openQuestions([full()], log), []);
  const [a] = answeredQuestions([full()], log, '2026-12-01');
  assert.equal(a.answered, '2027-01-03');
  assert.equal(a.source_url, 'https://a.example/x');
  assert.deepEqual(answeredQuestions([full()], log, '2027-01-04'), []);
});

test('the clock starts when the answer was last lost, and changes that leave it unanswered do not restart it', () => {
  const v = full({
    data_residency: { level: 'unknown' },
    pricing: { model: 'new words', public: 'unknown' },
  });
  const q = openQuestions(
    [v],
    [
      row('2026-12-24', RES, 'stated', 'unknown'),
      row(
        '2026-12-05',
        'pricing',
        { model: 'b', public: 'unknown' },
        { model: 'c', public: 'unknown' },
      ),
      row('2026-10-17', RES, 'unknown', 'stated'),
      ADDED,
    ],
  );
  assert.deepEqual(Object.fromEntries(q.map((x) => [x.field, x.since])), {
    [RES]: '2026-12-24',
    pricing: '2026-07-08',
  });
  // Answered once and lost again: not in the answered list.
  assert.deepEqual(
    answeredQuestions(
      [v],
      [
        row('2026-12-24', RES, 'stated', 'unknown'),
        row('2026-10-17', RES, 'unknown', 'stated'),
        ADDED,
      ],
      '2026-07-01',
    ),
    [],
  );
});

test('a certificate whose scope is unclear is a question until the scope is known', () => {
  const v = full({
    compliance: [
      ...full().compliance.slice(1),
      cert('SOC2_TYPE2', { scope: 'unclear' }),
    ],
  });
  const log = [
    row(
      '2026-12-24',
      'compliance.SOC2_TYPE2',
      'stated',
      'contractual, scope: unclear',
    ),
    ADDED,
  ];
  assert.equal(openQuestions([v], log)[0].since, '2026-12-24');
  assert.deepEqual(
    openQuestions(
      [full()],
      [
        row(
          '2027-01-02',
          'compliance.SOC2_TYPE2',
          'contractual, scope: unclear',
          'contractual, scope: product',
        ),
        ...log,
      ],
    ),
    [],
  );
});

// Software the customer runs has no region or residency of the vendor's.
const runsIt = (v) => v.isolation.level === 'on-premises' && !v.regions.length;

test('real data: every unknown is a question, with a unique id and a date in the past', () => {
  const qs = openQuestions(vendors, changes, looked);
  assert.equal(new Set(qs.map((q) => q.id)).size, qs.length);
  const count = (f) => qs.filter((q) => q.field === f).length;
  assert.equal(
    count(RES),
    vendors.filter((v) => v.data_residency.level === 'unknown' && !runsIt(v))
      .length,
  );
  assert.equal(
    count('pricing'),
    vendors.filter((v) => v.pricing.public === 'unknown').length,
  );
  assert.equal(
    count('regions'),
    vendors.filter((v) => !v.regions.length && !runsIt(v)).length,
  );
  // One question per vendor for documents that don't name the product, however many there are.
  const covers = qs.filter((q) => q.field === 'compliance');
  assert.equal(new Set(covers.map((q) => q.vendor)).size, covers.length);
  assert.ok(covers.length > 10);
  for (const q of qs) {
    assert.match(
      q.since,
      /^2026-(0[7-9]|1[0-2])-\d\d$|^20(2[7-9]|[3-9]\d)-/,
      q.id,
    );
    // Never that a vendor failed or refused.
    assert.doesNotMatch(
      `${q.question} ${q.note.split('. ')[0]}`,
      /refus|fail|declin|ignor|won't/i,
    );
  }
});

test('days open counts whole days', () => {
  assert.equal(daysOpen('2026-12-24', '2026-12-28'), 4);
  assert.equal(daysOpen('2026-12-28', '2026-12-28'), 0);
});

test('documents that do not name the product make one question, whatever their number', () => {
  const v = full({
    compliance: [
      cert('SOC2_TYPE2', { scope: 'company' }),
      cert('ISO27001', { scope: 'company' }),
      cert('C5', { scope: 'unclear', scope_note: 'x' }),
      cert('HIPAA_BAA', { scope: 'company' }),
      cert('GDPR_DPA'),
    ],
  });
  const qs = openQuestions([v], [ADDED]);
  assert.equal(qs.length, 1);
  assert.match(qs[0].note, /SOC 2 Type II .*ISO 27001 .*C5/);
  assert.doesNotMatch(qs[0].note, /HIPAA/);
});

test('the clock starts when we first recorded no evidence, not when the vendor was added', () => {
  const v = full({ compliance: full().compliance.slice(1) });
  const search = [{ vendor: 'a', cert: 'SOC2_TYPE2', looked: '2026-12-28' }];
  assert.equal(openQuestions([v], [ADDED], search)[0].since, '2026-12-28');
  // Every certificate we list as missing has a recorded search, or belongs to a vendor whose pages were all read the day it was
  // added (src/lib/new-vendor.mjs, since 2 Jan 2027), so no vendor carries days we never looked.
  const readWhenAdded = (slug) =>
    changes.some(
      (c) => c.vendor === slug && c.type === 'added' && c.date >= '2027-01-02',
    );
  const missing = openQuestions(vendors, changes, looked).filter((q) =>
    q.field.startsWith('compliance.'),
  );
  for (const q of missing)
    assert.ok(
      looked.some(
        (l) => l.vendor === q.vendor && `compliance.${l.cert}` === q.field,
      ) || readWhenAdded(q.vendor),
      q.id,
    );
  for (const l of looked) {
    assert.match(l.looked, /^20\d\d-\d\d-\d\d$/);
    assert.ok(l.where.length && l.where.every((u) => u.startsWith('https://')));
  }
});

test('the page leads with data location, says what the days mean and links each question to the form', () => {
  assert.equal(SECTIONS[0].id, 'data');
  const page = readFileSync('src/pages/open-questions.astro', 'utf8').replace(
    /\s+/g,
    ' ',
  );
  assert.match(page, /the time since we first recorded finding no public/);
  assert.match(page, /not how long a vendor has taken to answer/);
  assert.match(page, /href="\/corrections\/#form" aria-label=/);
});

test("every logged change says who moved, or that it is not known; today's are ours", () => {
  for (const c of changes) assert.ok('cause' in c, c.id);
  const dec24 = changes.filter((c) => c.date === '2026-12-24');
  assert.ok(
    dec24.filter((c) => c.cause === 'record').length > dec24.length / 2,
  );
  assert.ok(
    changes
      .filter((c) => c.date === '2026-12-28')
      .every((c) => c.cause === 'record'),
  );
});
