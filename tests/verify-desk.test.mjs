// The verification desk (docs/SPEC_phase1_desks.md 3.1): picks the source pages
// with the oldest verified dates, moves a date only for a claim whose exact quote
// is on the page as read, and edits the YAML text in place rather than
// re-serialising it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyConfirmations,
  applyTextEdit,
  collectUnits,
  dailyPageCount,
  judge,
  mergeResults,
  passagesFor,
  pickUnits,
  quoteOnPage,
  secondPassPlan,
  upgradeQueue,
} from '../src/lib/verify-desk.mjs';

const VENDOR = `slug: acme
name: Acme
last_verified: "2026-11-01"
sources:
  - field: regions
    url: https://acme.example/regions
    verified: "2026-11-01"
  - field: pricing
    url: https://acme.example/pricing
    verified: "2026-11-20"
  - field: compliance.SOC2_TYPE2
    url: https://trust.acme.example/
    verified: "2026-11-10"

# Regions re-checked 2026-11-01 against the regions page.
regions:
  - EU

compliance:
  - cert: SOC2_TYPE2
    level: stated
    evidence_url: https://trust.acme.example/
    verified: "2026-11-10"

pricing:
  model: Per-hour GPU billing
  public: true
  evidence_url: https://acme.example/pricing
  verified: "2026-11-20"

notes: >-
  A folded note that a YAML rewrite
  would reflow.
`;

const SHEET = `vendor: acme
checked: "2026-11-05"
currency: USD
sources:
  - url: https://acme.example/pricing
    covers: GPU rates
offers:
  - { gpu: H100, deployment: dedicated, price: 2.5, per: hour, source: "https://acme.example/pricing" }
`;

const files = () => [
  { path: 'src/content/vendors/acme.yaml', kind: 'vendor', text: VENDOR },
];

test('every cited URL becomes one page dated by its oldest claim', () => {
  const units = collectUnits(files());
  assert.deepEqual(
    units.map((u) => [u.key, u.date, u.urls.length, u.claims.length]),
    [
      ['https://acme.example/regions', '2026-11-01', 1, 1],
      ['https://trust.acme.example/', '2026-11-10', 1, 1],
      ['https://acme.example/pricing', '2026-11-20', 1, 1],
    ],
  );
  assert.deepEqual(units[0].claims[0].value, ['EU']);
});

test('a pricing sheet is one unit dated by checked, with one claim per offer', () => {
  const units = collectUnits([
    { path: 'data/pricing/acme.yaml', kind: 'pricing', text: SHEET },
  ]);
  assert.equal(units.length, 1);
  assert.equal(units[0].key, 'pricing:acme');
  assert.equal(units[0].date, '2026-11-05');
  assert.deepEqual(units[0].urls, ['https://acme.example/pricing']);
  assert.ok(units[0].claims.some((c) => /H100/.test(JSON.stringify(c.value))));
});

test('4 pages a day while the cycle fits in 45 days, 6 beyond that', () => {
  assert.equal(dailyPageCount(100), 4);
  assert.equal(dailyPageCount(120), 4);
  assert.equal(dailyPageCount(121), 6);
});

test('the oldest pages are picked first, up to the day count', () => {
  const units = collectUnits(files());
  const picked = pickUnits(units, 2, {}, '2026-12-19');
  assert.deepEqual(
    picked.map((u) => u.key),
    ['https://acme.example/regions', 'https://trust.acme.example/'],
  );
});

test('a page that failed in the last 7 days waits, so it cannot pin the queue', () => {
  const units = collectUnits(files());
  const picked = pickUnits(
    units,
    1,
    { 'https://acme.example/regions': '2026-12-15' },
    '2026-12-19',
  );
  assert.deepEqual(
    picked.map((u) => u.key),
    ['https://trust.acme.example/'],
  );
  const later = pickUnits(
    units,
    1,
    { 'https://acme.example/regions': '2026-12-11' },
    '2026-12-19',
  );
  assert.equal(later[0].key, 'https://acme.example/regions');
});

test('a quote counts only if it is on the page, whitespace and quote marks aside', () => {
  const page = 'Regions:\n  Paris,   Amsterdam and “Frankfurt”\nMore text';
  assert.equal(quoteOnPage(page, 'Paris, Amsterdam and "Frankfurt"'), true);
  assert.equal(quoteOnPage(page, 'Paris, Milan and Frankfurt'), false);
  assert.equal(
    quoteOnPage(page, 'Paris'),
    false,
    'too short to prove anything',
  );
  assert.equal(quoteOnPage(page, ''), false);
});

test('confirming a claim moves only that date, and last_verified follows the oldest', () => {
  const [regions] = collectUnits(files());
  const out = applyConfirmations(VENDOR, [regions.claims[0]], '2026-12-19');
  assert.match(
    out,
    /field: regions\n {4}url: https:\/\/acme.example\/regions\n {4}verified: "2026-12-19"/,
  );
  assert.match(out, /last_verified: "2026-11-10"/, 'now the SOC 2 date');
  assert.match(out, /field: pricing\n.*\n {4}verified: "2026-11-20"/);
  // Everything else is byte for byte the same: comments and folded text survive.
  const strip = (s) => s.replace(/\d{4}-\d{2}-\d{2}/g, 'D');
  assert.equal(strip(out), strip(VENDOR));
});

test('a confirmed evidence URL also moves its block date', () => {
  const units = collectUnits(files());
  const trust = units.find((u) => u.key === 'https://trust.acme.example/');
  const out = applyConfirmations(VENDOR, trust.claims, '2026-12-19');
  assert.match(
    out,
    /evidence_url: https:\/\/trust.acme.example\/\n {4}verified: "2026-12-19"/,
  );
  assert.match(
    out,
    /evidence_url: https:\/\/acme.example\/pricing\n {2}verified: "2026-11-20"/,
  );
});

test('a pricing sheet moves checked only when every claim is confirmed', () => {
  const [unit] = collectUnits([
    { path: 'data/pricing/acme.yaml', kind: 'pricing', text: SHEET },
  ]);
  const all = applyConfirmations(SHEET, unit.claims, '2026-12-19', unit.claims);
  assert.match(all, /checked: "2026-12-19"/);
  const some = applyConfirmations(
    SHEET,
    unit.claims.slice(1),
    '2026-12-19',
    unit.claims,
  );
  assert.match(some, /checked: "2026-11-05"/);
});

test('a text edit applies only when the old text occurs exactly once', () => {
  assert.equal(applyTextEdit('a b c', 'b', 'x'), 'a x c');
  assert.throws(() => applyTextEdit('a b b', 'b', 'x'), /exactly once/);
  assert.throws(() => applyTextEdit('a b c', 'z', 'x'), /exactly once/);
  assert.throws(() => applyTextEdit('a b c', '', 'x'), /exactly once/);
});

const PLAN = {
  units: [
    {
      key: 'https://acme.example/regions',
      pages: [{ n: 1, url: 'https://acme.example/regions', text_file: 'p1' }],
      claims: [
        {
          id: 'a#0',
          file: 'a.yaml',
          vendor: 'acme',
          field: 'regions',
          url: 'https://acme.example/regions',
        },
        {
          id: 'a#1',
          file: 'a.yaml',
          vendor: 'acme',
          field: 'notes',
          url: 'https://acme.example/regions',
        },
      ],
    },
    {
      key: 'https://acme.example/blocked',
      pages: [{ n: 2, url: 'https://acme.example/blocked', text_file: 'p2' }],
      claims: [
        {
          id: 'a#2',
          file: 'a.yaml',
          vendor: 'acme',
          field: 'pricing',
          url: 'https://acme.example/blocked',
        },
      ],
    },
  ],
};
const PAGES = {
  p1: 'Chromium\nAvailable in Paris and Amsterdam today.',
  p2: 'UNREADABLE 3 blocked by a bot wall (we serve Paris and Amsterdam today)',
};
const text = (pg) => PAGES[pg.text_file];

test('a claim is confirmed only when its quote is on its own readable page', () => {
  const r = judge(
    PLAN,
    [
      { id: 'a#0', verdict: 'confirmed', quote: 'Paris and Amsterdam today' },
      { id: 'a#1', verdict: 'confirmed', quote: 'Paris, Milan and Madrid' },
      { id: 'a#2', verdict: 'confirmed', quote: 'Paris and Amsterdam today' },
      { id: 'zz', verdict: 'confirmed', quote: 'Paris and Amsterdam today' },
    ],
    text,
  );
  assert.deepEqual(r.confirmed, ['a#0']);
  assert.deepEqual(
    r.unconfirmed.map((u) => [u.id, u.reason]),
    [
      ['a#1', 'quote not found on the page'],
      ['a#2', 'source page unreadable'],
    ],
  );
  assert.deepEqual(r.unreadable, ['https://acme.example/blocked']);
  assert.deepEqual(
    r.incomplete_units,
    PLAN.units.map((u) => u.key),
  );
});

test('a difference becomes a proposal only with an on-page quote and an edit', () => {
  const r = judge(
    PLAN,
    [
      {
        id: 'a#0',
        verdict: 'differs',
        quote: 'Paris and Amsterdam today',
        old_text: '- EU',
        new_text: '- EU\n  - GB',
        summary: 's',
      },
      { id: 'a#1', verdict: 'differs', quote: 'Paris and Amsterdam today' },
    ],
    text,
  );
  assert.equal(r.proposals.length, 1);
  assert.equal(r.proposals[0].id, 'a#0');
  assert.deepEqual(
    r.unconfirmed.map((u) => u.id),
    ['a#1', 'a#2'],
  );
});

test('a missing or malformed results file confirms nothing', () => {
  const r = judge(PLAN, { not: 'an array' }, text);
  assert.deepEqual(r.confirmed, []);
  assert.deepEqual(
    r.unconfirmed.map((u) => u.reason),
    ['no result', 'no result', 'source page unreadable'],
    'an unreadable source still needs an upgrade; a missing result alone is not evidence',
  );
});

test('a difference on a field with other sources goes to review, never to an edit', () => {
  const plan = structuredClone(PLAN);
  plan.units[0].claims[0].fieldSources = 2;
  const r = judge(
    plan,
    [
      {
        id: 'a#0',
        verdict: 'differs',
        quote: 'Paris and Amsterdam today',
        old_text: '- EU',
        new_text: '- GB',
        summary: 's',
      },
    ],
    text,
  );
  assert.deepEqual(r.proposals, []);
  assert.deepEqual(
    r.review.map((x) => x.id),
    ['a#0'],
  );
});

test('the second pass only fills in what the first pass did not confirm', () => {
  const first = [
    { id: 'a', verdict: 'confirmed', quote: 'q1' },
    { id: 'b', verdict: 'not_found' },
    { id: 'c', verdict: 'not_found' },
  ];
  const second = [
    { id: 'a', verdict: 'not_found' },
    { id: 'b', verdict: 'confirmed', quote: 'q2' },
  ];
  assert.deepEqual(
    mergeResults(first, second).map((r) => [r.id, r.verdict, r.pass]),
    [
      ['a', 'confirmed', 1],
      ['b', 'confirmed', 2],
      ['c', 'not_found', 1],
    ],
  );
  assert.equal(mergeResults(first, 'garbage').length, 3);
});

test('the second pass re-checks unconfirmed claims on readable pages only', () => {
  const report = judge(
    PLAN,
    [{ id: 'a#0', verdict: 'confirmed', quote: 'Paris and Amsterdam today' }],
    text,
  );
  const plan2 = secondPassPlan(PLAN, report, text);
  assert.deepEqual(
    plan2.units.flatMap((u) => u.claims.map((c) => c.id)),
    ['a#1'],
    'a#0 is confirmed; a#2 sits on an unreadable page',
  );
});

const QUEUE_HEAD = '# Source upgrades\n\nIntro.\n\n';
const row = (vendor, field, url, reason) => ({ vendor, field, url, reason });

test('unconfirmed claims join the source-upgrade queue once, and leave when confirmed', () => {
  const one = upgradeQueue(
    QUEUE_HEAD,
    [
      row(
        'acme',
        'category',
        'https://acme.example/terms',
        'not_found: no | product named',
      ),
    ],
    [],
    '2026-12-19',
  );
  assert.match(
    one,
    /\| acme \| category \| https:\/\/acme.example\/terms \| not_found: no \\\| product named \| 2026-12-19 \|/,
  );
  const again = upgradeQueue(
    one,
    [
      row(
        'acme',
        'category',
        'https://acme.example/terms',
        'a different reason',
      ),
    ],
    [],
    '2026-12-20',
  );
  assert.equal(again, one, 'same claim again: no change, no daily churn');
  const gone = upgradeQueue(
    again,
    [],
    [row('acme', 'category', 'https://acme.example/terms')],
    '2026-12-21',
  );
  assert.doesNotMatch(gone, /acme \| category/);
  assert.match(gone, /^# Source upgrades/);
});

test('an empty or missing queue file gets its heading and table', () => {
  const out = upgradeQueue(
    '',
    [row('acme', 'notes', 'https://a.example/', 'x')],
    [],
    '2026-12-19',
  );
  assert.match(out, /^# Source upgrades/);
  assert.match(
    out,
    /\| Vendor \| Field \| Cited source \| Why not confirmed \| Since \|/,
  );
});

test('passages for a claim are the page lines that share its words, best first', () => {
  const page = [
    'Chromium',
    'Navigation Home Pricing',
    'You may specify the AWS regions in which Your Content will be stored.',
    'We will not move Your Content from the AWS regions selected by you.',
    'Cookie preferences',
    `${'x'.repeat(900)} regions`,
  ].join('\n');
  const out = passagesFor(
    { field: 'sovereignty.data_residency_guarantee', value: 'contractual' },
    page,
  );
  assert.deepEqual(out.slice(0, 2).sort(), [
    'We will not move Your Content from the AWS regions selected by you.',
    'You may specify the AWS regions in which Your Content will be stored.',
  ]);
  assert.ok(!out.includes('Cookie preferences'));
  assert.ok(
    out.every((l) => l.length <= 600),
    'long lines are cut',
  );
  assert.ok(page.includes(out[0]), 'passages are verbatim page text');
});

test('value words find passages for prose claims', () => {
  const out = passagesFor(
    {
      field: 'tagline',
      value: 'Dedicated model capacity billed per Model Unit hourly',
    },
    'Intro\nProvisioned Throughput is billed hourly per Model Unit.\nOther',
  );
  assert.deepEqual(out, [
    'Provisioned Throughput is billed hourly per Model Unit.',
  ]);
});

test('a second-pass result counts for a claim the first pass skipped', () => {
  const merged = mergeResults(
    [{ id: 'a', verdict: 'confirmed', quote: 'q' }],
    [{ id: 'b', verdict: 'not_found', reason: 'page silent' }],
  );
  assert.deepEqual(
    merged.map((r) => [r.id, r.verdict, r.pass]),
    [
      ['a', 'confirmed', 1],
      ['b', 'not_found', 2],
    ],
  );
});
