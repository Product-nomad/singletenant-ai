// The verification desk (docs/SPEC_phase1_desks.md 3.1): picks the source pages
// with the oldest verified dates, moves a date only for a claim whose exact quote
// is on the page as read, and edits the YAML text in place rather than
// re-serialising it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setAnswer } from '../src/lib/answers.mjs';
import { lateOn } from '../src/lib/late.mjs';
import { readPage } from '../src/lib/page-text.mjs';
import { quoteOnPage } from '../src/lib/quotes.mjs';
import {
  applyConfirmations,
  CANDIDATES,
  collectUnits,
  DAY_CHARS,
  dropSource,
  fitUnits,
  gapsFor,
  judge,
  partOverdue,
  pickDay,
  pickUnits,
  remember,
  secondItems,
  secondTries,
  settleOrHide,
  unchanged,
  upgradeQueue,
  withSecond,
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

test('each answer is one unit with every page it cites, dated by its oldest source', () => {
  const text = VENDOR.replace(
    'sources:\n',
    'sources:\n  - field: pricing\n    url: https://acme.example/terms\n    verified: "2026-11-15"\n',
  );
  const units = collectUnits([{ path: 'a.yaml', kind: 'vendor', text }]);
  assert.deepEqual(
    units.map((u) => [u.key, u.date, u.urls.length, u.claims.length]),
    [
      ['acme#regions', '2026-11-01', 1, 1],
      ['acme#compliance.SOC2_TYPE2', '2026-11-10', 1, 1],
      ['acme#pricing', '2026-11-15', 2, 1],
    ],
  );
  assert.deepEqual(units[0].claims[0].value, ['EU']);
  assert.deepEqual(
    units[1].claims[0].value,
    { cert: 'SOC2_TYPE2', level: 'stated' },
    'a new check date is not a new answer',
  );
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

test('a day reads whole pages up to its limit, oldest first, and never part of one', () => {
  const u = (key, n) => ({ key, pages: [{ size: n }] });
  const size = (pg) => ({ text: 'x'.repeat(pg.size) });
  const day = (...units) => fitUnits(units, size).map((x) => x.key);
  assert.deepEqual(day(u('a', 190_000), u('b', 190_000), u('c', 190_000)), [
    'a',
    'b',
  ]);
  assert.deepEqual(
    day(u('a', 190_000), u('long', 250_000), u('c', 9_000)),
    ['a', 'c'],
    'the long one is first tomorrow',
  );
  assert.deepEqual(
    day(u('long', DAY_CHARS * 2), u('b', 10)),
    ['long'],
    'and then read whole, by itself',
  );
  const shared = { url: 's', size: 190_000 };
  assert.deepEqual(
    day(
      { key: 'a', pages: [shared] },
      { key: 'b', pages: [shared, { url: 't', size: 180_000 }] },
    ),
    ['a', 'b'],
    'a page two answers share is read once',
  );
});

test('the oldest pages are picked first, up to the day count', () => {
  const units = collectUnits(files());
  const picked = pickUnits(units, 2, {}, '2026-12-19');
  assert.deepEqual(
    picked.map((u) => u.key),
    ['acme#regions', 'acme#compliance.SOC2_TYPE2'],
  );
});

test('a page that failed in the last 7 days waits, so it cannot pin the queue', () => {
  const units = collectUnits(files());
  const picked = pickUnits(
    units,
    1,
    { 'acme#regions': '2026-12-15' },
    '2026-12-19',
  );
  assert.deepEqual(
    picked.map((u) => u.key),
    ['acme#compliance.SOC2_TYPE2'],
  );
  const later = pickUnits(
    units,
    1,
    { 'acme#regions': '2026-12-11' },
    '2026-12-19',
  );
  assert.equal(later[0].key, 'acme#regions');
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

/** As if two readers had quoted every source of these claims. */
const every = (claims) =>
  claims.map((c) => ({ ...c, dated: c.rows.map((r) => r.index) }));

test('confirming a claim moves only that date, and last_verified follows the oldest', () => {
  const [regions] = collectUnits(files());
  assert.equal(
    applyConfirmations(VENDOR, regions.claims, '2026-12-19'),
    VENDOR,
    'no source named, no date',
  );
  const out = applyConfirmations(VENDOR, every(regions.claims), '2026-12-19');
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
  const trust = units.find((u) => u.key === 'acme#compliance.SOC2_TYPE2');
  const out = applyConfirmations(VENDOR, every(trust.claims), '2026-12-19');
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
          value: ['EU'],
        },
        {
          id: 'a#1',
          file: 'a.yaml',
          vendor: 'acme',
          field: 'notes',
          value: 'Runs in Paris.',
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
  p1: 'HTTP 200 https://acme.example/regions · read by chromium\n\nAvailable in Paris and Amsterdam today.',
  p2: 'UNREADABLE 3 blocked by a bot wall (we serve Paris and Amsterdam today)',
};
const text = (pg) => readPage(PAGES[pg.text_file]);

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

test('a difference becomes a proposal only with an on-page quote and an answer a second reader can check', () => {
  const differs = (id, answer, quote = 'Paris and Amsterdam today') =>
    judge(PLAN, [{ id, verdict: 'differs', quote, answer }], text);
  const p = differs('a#0', ['EU', 'GB']).proposals;
  assert.deepEqual([p.length, p[0].from, p[0].to], [1, 'EU', 'EU,GB']);
  assert.equal(differs('a#0', ['EU', 'Mars']).proposals.length, 0);
  assert.equal(differs('a#0', ['GB'], 'London and Leeds').proposals.length, 0);
  const words = differs('a#1', undefined);
  assert.equal(words.proposals.length, 0);
  assert.deepEqual(
    words.review.map((x) => x.id),
    ['a#1'],
    'our own words are flagged, never edited',
  );
  const empty = differs('a#0', 'unknown');
  assert.equal(empty.proposals.length, 0, 'one page never empties an answer');
  assert.equal(empty.review.length, 1);
});

test('a missing or malformed results file confirms nothing', () => {
  const r = judge(PLAN, { not: 'an array' }, text);
  assert.deepEqual(r.confirmed, []);
  assert.deepEqual(
    r.unconfirmed.map((u) => u.reason),
    ['no result', 'no result', 'source page unreadable'],
    'neither says anything about the vendor',
  );
});

test('with several sources, a difference counts only when every one of them was read in full', () => {
  const r = [
    {
      id: 'a#0',
      verdict: 'differs',
      quotes: ['Paris and Amsterdam today'],
      answer: ['GB'],
    },
  ];
  const plan = structuredClone(PLAN);
  plan.units[0].claims[0].urls = [
    'https://acme.example/regions',
    'https://acme.example/blocked',
  ];
  plan.units[0].pages.push(PLAN.units[1].pages[0]);
  const blocked = judge(plan, r, text);
  assert.deepEqual(blocked.proposals, []);
  assert.deepEqual(
    blocked.review.map((x) => x.id),
    ['a#0'],
  );
  const open = judge(plan, r, (pg) =>
    pg.text_file === 'p2' ? readPage('HTTP 200 x\nNothing here.') : text(pg),
  );
  assert.equal(open.proposals.length, 1);
});

test('a page cut short can confirm an answer but never show that something is missing', () => {
  const cut = (pg) => ({ ...text(pg), whole: false });
  const r = judge(
    PLAN,
    [
      { id: 'a#0', verdict: 'confirmed', quote: 'Paris and Amsterdam today' },
      { id: 'a#1', verdict: 'not_found', reason: 'the page is silent' },
    ],
    cut,
  );
  assert.deepEqual(r.confirmed, ['a#0']);
  assert.equal(r.unconfirmed[0].reason, 'page not read in full');
});

test('choosing where a workload runs never confirms data residency, whoever says it', () => {
  const plan = structuredClone(PLAN);
  Object.assign(plan.units[0].claims[0], {
    field: 'sovereignty.data_residency_guarantee',
    value: 'stated',
  });
  const say = (body, quote) =>
    judge(plan, [{ id: 'a#0', verdict: 'confirmed', quote }], () =>
      readPage(`HTTP 200 x\n${body}`),
    ).confirmed.length;
  assert.equal(
    say(
      'Choose the region your endpoint runs in.',
      'Choose the region your endpoint runs in',
    ),
    0,
  );
  assert.equal(
    say(
      'Your prompts stay in the region you choose.',
      'Your prompts stay in the region you choose',
    ),
    1,
  );
});

const both = (second) => {
  const first = judge(
    PLAN,
    [
      {
        id: 'a#0',
        verdict: 'differs',
        quote: 'Paris and Amsterdam today',
        answer: ['EU', 'GB'],
      },
    ],
    text,
  );
  const items = secondItems(PLAN, first);
  return withSecond(PLAN, first, items, () => second);
};
test('a change stands only when the second reader gives the same answer; otherwise ours stays and is flagged', () => {
  const yes = both({
    answer: 'EU,GB',
    quotes: [{ url: 'https://acme.example/regions', quote: 'q' }],
  });
  assert.deepEqual([yes.proposals.length, yes.held.length], [1, 0]);
  for (const other of [
    { answer: 'EU' },
    { answer: 'unknown' },
    { why: 'no second reading this time' },
  ]) {
    const no = both(other);
    assert.deepEqual([no.proposals.length, no.held.length], [0, 1]);
    assert.ok(no.held[0].why);
    assert.ok(
      no.incomplete_units.includes(PLAN.units[0].key),
      'read again in a week',
    );
  }
});

test('an answer only the second reader confirms keeps its old date, and is listed as not backed', () => {
  const first = judge(
    PLAN,
    [{ id: 'a#0', verdict: 'not_found', reason: 'unsure' }],
    text,
  );
  const items = secondItems(PLAN, first);
  assert.deepEqual(
    items.map((i) => [i.key, i.to]),
    [
      ['a#0', 'EU'],
      ['a#1', 'yes'],
    ],
    'nothing on an unreadable page',
  );
  const alone = withSecond(PLAN, first, items, () => ({ answer: 'EU' }));
  assert.deepEqual(alone.confirmed, []);
  assert.ok(alone.unconfirmed.some((u) => u.id === 'a#0'));
  assert.ok(alone.incomplete_units.includes(PLAN.units[0].key), 'read again');
  assert.deepEqual(
    [alone.split, alone.unbacked.map((u) => u.field)],
    [[], ['regions']],
    'one reader says the page does not show it: that is about the source, not two answers',
  );
  const neither = withSecond(PLAN, first, items, () => ({ answer: 'GB' }));
  assert.deepEqual([neither.confirmed, neither.split], [[], []]);
});

test('what we could not verify is asked once a vendor, on all its pages open that day', () => {
  const units = collectUnits(files()).slice(0, 2);
  const gaps = gapsFor(units, files());
  const iso = gaps.filter((g) => g.field === 'compliance.ISO27001');
  assert.deepEqual(
    iso.map((g) => g.urls),
    [['https://acme.example/regions', 'https://trust.acme.example/']],
  );
  assert.ok(!gaps.some((g) => g.field === 'compliance.SOC2_TYPE2'));
  const plan = {
    units: units.map((u) => ({
      ...u,
      pages: u.urls.map((url) => ({ url, text_file: url })),
    })),
    gaps,
  };
  const found = (body, quote) =>
    judge(
      plan,
      [
        {
          id: iso[0].id,
          verdict: 'found',
          answer: 'contractual/company',
          quotes: [quote],
        },
      ],
      (pg) => readPage(`HTTP 200 x\n${/trust/.test(pg.url) ? body : 'Hi.'}`),
    ).found;
  const q = 'We hold ISO 27001; ask for the certificate';
  assert.deepEqual(
    found(`${q}.`, q).map((f) => f.url),
    ['https://trust.acme.example/'],
  );
  assert.equal(found('We take security seriously.', q).length, 0);
});

test('a changed answer moves that answer and nothing else', () => {
  assert.equal(
    setAnswer(VENDOR, 'regions', 'EU,GB'),
    VENDOR.replace('  - EU\n', '  - EU\n  - GB\n'),
  );
  assert.equal(
    setAnswer(SHEET, 'offers[0]', '3.1'),
    SHEET.replace('price: 2.5', 'price: 3.1'),
  );
  assert.equal(
    setAnswer(VENDOR, 'pricing', 'false'),
    VENDOR.replace('public: true', 'public: false'),
  );
  assert.throws(() => setAnswer(VENDOR, 'notes', 'x'), /own words/);
  assert.throws(
    () => setAnswer(VENDOR, 'compliance.SOC2_TYPE2', 'absent'),
    /never removes/,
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

test('an answer is paid for once: the same words are the same evidence, and one new word is not', () => {
  const plan = structuredClone(PLAN);
  plan.units.pop();
  plan.units[0].claims.pop();
  const [u] = plan.units;
  const page =
    (t, more = '') =>
    () =>
      readPage(`HTTP 200 https://acme.example/regions${more}\n${t}`);
  const was = page('Available in Paris and Amsterdam today.');
  const day = (verdict) =>
    remember(
      {},
      plan,
      judge(
        plan,
        [{ id: 'a#0', verdict, quotes: ['Paris and Amsterdam today'] }],
        was,
      ),
      was,
      '2027-01-02',
    );
  const seen = day('confirmed');
  const again = (pageOf, on = '2027-02-20', unit = u) =>
    unchanged(unit, seen, pageOf, on);
  assert.deepEqual(again(page('Available  in Paris\nand Amsterdam today.')), [
    { id: 'a#0', verdict: 'confirmed', quotes: ['Paris and Amsterdam today'] },
  ]);
  assert.equal(
    again(page('Available in Paris and Amsterdam today. Not Milan.')),
    null,
  );
  assert.equal(
    again(
      page('Available in Paris and Amsterdam today.', ' · not read in full'),
    ),
    null,
  );
  assert.equal(again(was, '2027-06-20'), null, 'read afresh after four months');
  const ours = structuredClone(u);
  ours.claims[0].value = ['EU', 'GB'];
  assert.equal(again(was, '2027-02-20', ours), null, 'our answer changed');
  const moved = structuredClone(u);
  moved.claims[0].urls = ['https://acme.example/other'];
  assert.equal(again(was, '2027-02-20', moved), null, 'its sources changed');
  assert.deepEqual(day('not_found'), {}, 'only what was confirmed in full');
});

// ---------- an answer on all its sources together (Simon, 1 Jan 2027) ----------
const A = 'https://acme.example/terms';
const B = 'https://acme.example/docs';
const NOTE =
  'Capacity is sold in units. Data stays in the region you choose. Support is 24/7.';
const JOINT = `slug: acme
name: Acme
sources:
  - field: notes
    url: ${A}
    verified: "2026-11-01"
  - field: notes
    url: ${B}
    verified: "2026-11-02"
  - field: pricing
    url: ${B}
    verified: "2026-11-03"
  - field: pricing
    url: ${A}
    verified: "2026-11-04"
pricing:
  model: Per unit
  public: true
  evidence_url: ${B}
  verified: "2026-11-03"
notes: >-
  Capacity is sold in units. Data stays
  in the region you choose. Support is 24/7.
`;
const WORDS = {
  [A]: 'Data stays in the region you choose. One unit costs $5 an hour.',
  [B]: 'Capacity is sold in units. Support is 24/7. That is all.',
};
const joint = (only) => {
  const units = collectUnits([
    { path: 'acme.yaml', kind: 'vendor', text: JOINT },
  ])
    .filter((u) => u.key === `acme#${only}`)
    .map((u) => ({
      ...u,
      pages: u.urls.map((url) => ({ url, text_file: url })),
    }));
  return { units };
};
const on =
  (words = WORDS) =>
  (pg) =>
    readPage(words[pg.url] ? `HTTP 200 x\n${words[pg.url]}` : 'UNREADABLE 3');
const N = 'acme.yaml#notes';
const P = 'acme.yaml#pricing';

test('pages that each back their own part confirm the answer together', () => {
  const plan = joint('notes');
  const quotes = [
    'Capacity is sold in units. Support is 24/7',
    'Data stays in the region you choose',
  ];
  const r = judge(plan, [{ id: N, verdict: 'confirmed', quotes }], on());
  assert.deepEqual(r.confirmed, [N]);
  assert.deepEqual(r.backing[N].map((b) => b.url).sort(), [B, A].sort());
  assert.deepEqual(r.incomplete_units, []);
  const asked = secondItems(plan, r);
  assert.deepEqual(
    asked.map((i) => [i.key, i.to, i.statement]),
    [[N, 'yes', NOTE]],
    'an answer the first reader confirmed is asked too',
  );
  plan.units[0].same = [{ id: N, verdict: 'confirmed', quotes }];
  assert.deepEqual(
    secondItems(plan, r),
    [],
    'two readers have confirmed these very words before',
  );
  const both = applyConfirmations(
    JOINT,
    every(plan.units[0].claims),
    '2027-01-02',
  );
  assert.equal(both.match(/2027-01-02/g).length, 2);
});

test('a part no source backs is flagged by its own words; the sources that back the rest are dated', () => {
  const plan = joint('notes');
  const say = (missing, quotes = ['Data stays in the region you choose']) =>
    judge(plan, [{ id: N, verdict: 'partly', quotes, missing }], on());
  const r = say(['Support is 24/7.']);
  assert.deepEqual(r.confirmed, []);
  assert.deepEqual(r.partial, [{ id: N, parts: ['Support is 24/7.'] }]);
  assert.equal(
    r.unconfirmed[0].reason,
    'No source for this part: "Support is 24/7."',
  );
  assert.deepEqual(
    r.backing[N].map((b) => b.url),
    [A],
  );
  assert.deepEqual(r.incomplete_units, ['acme#notes']);
  const items = secondItems(plan, r);
  assert.equal(items.length, 1);
  const found = withSecond(plan, r, items, () => ({
    answer: 'yes',
    quotes: [{ url: B, quote: 'Support is 24/7' }],
  }));
  assert.deepEqual(
    [found.confirmed, found.partial],
    [[], []],
    'one yes neither closes the open part nor dates the rest',
  );
  for (const bad of [[], undefined, ['We never said this'], [NOTE]])
    assert.deepEqual(
      say(bad).partial,
      [],
      'a part must be named, in our words',
    );
  assert.deepEqual(say(['Support is 24/7.'], ['made-up words']).partial, []);
  const facts = judge(
    joint('pricing'),
    [
      {
        id: P,
        verdict: 'partly',
        quotes: ['One unit costs $5 an hour'],
        missing: ['Per unit'],
      },
    ],
    on(),
  );
  assert.deepEqual(facts.partial, [], 'a fact is right or open, never half');
});

test('a part missing from a page we could not read in full is our gap, not the answer’s', () => {
  const r = judge(
    joint('notes'),
    [
      {
        id: N,
        verdict: 'partly',
        quotes: ['Data stays in the region you choose'],
        missing: ['Support is 24/7.'],
      },
    ],
    on({ [A]: WORDS[A] }),
  );
  assert.deepEqual(r.partial, []);
  assert.equal(r.unconfirmed[0].reason, 'page not read in full');
});

test('a source that backs nothing comes off only when both readers give the answer without it', () => {
  const plan = joint('pricing');
  const first = judge(
    plan,
    [{ id: P, verdict: 'confirmed', quotes: ['One unit costs $5 an hour'] }],
    on(),
  );
  assert.deepEqual([first.confirmed, first.idle], [[P], { [P]: [B] }]);
  const items = secondItems(plan, first);
  assert.deepEqual(
    items.map((i) => [i.key, i.to, i.urls.length]),
    [[P, 'true', 2]],
  );
  const after = (second) => withSecond(plan, first, items, () => second);
  const q = { url: A, quote: 'One unit costs $5 an hour' };
  const yes = after({ answer: 'true', quotes: [q] });
  assert.deepEqual(yes.dropped, { [P]: [B] });
  assert.deepEqual(yes.incomplete_units, []);
  const used = after({
    answer: 'true',
    quotes: [q, { url: B, quote: 'Capacity is sold in units' }],
  });
  assert.deepEqual([used.dropped, used.idle], [{}, {}], 'one of them used it');
  for (const second of [{ answer: 'unknown' }, { why: 'no second reading' }]) {
    const r = after(second);
    assert.deepEqual([r.dropped, r.confirmed], [{}, []], 'one reader only');
    assert.deepEqual(r.incomplete_units, ['acme#pricing'], 'read again');
    assert.equal(
      !!r.unconfirmed[0].ours,
      !second.answer,
      'a reading we lack is not the page’s fault',
    );
  }
  const no = after({ answer: 'false' });
  assert.deepEqual([no.dropped, no.confirmed], [{}, []]);
  assert.match(no.unconfirmed[0].reason, /two readers differ/);
  const unread = judge(
    plan,
    [{ id: P, verdict: 'confirmed', quotes: ['One unit costs $5 an hour'] }],
    on({ [A]: WORDS[A] }),
  );
  assert.deepEqual(unread.idle, {}, 'an unread page is never called useless');
  assert.deepEqual(unread.incomplete_units, ['acme#pricing']);
});

test('taking a source off moves nothing else, and the shown link goes to one that backs the answer', () => {
  const dated = applyConfirmations(
    JOINT,
    [{ ...joint('pricing').units[0].claims[0], dated: [3] }],
    '2027-01-02',
  );
  const out = dropSource(dated, 'pricing', B, '2027-01-02');
  assert.equal(
    out,
    JOINT.replace(
      `  - field: pricing\n    url: ${B}\n    verified: "2026-11-03"\n`,
      '',
    )
      .replace('"2026-11-04"', '"2027-01-02"')
      .replace(
        `evidence_url: ${B}\n  verified: "2026-11-03"`,
        `evidence_url: ${A}\n  verified: "2027-01-02"`,
      ),
  );
  assert.equal(
    dropSource(out, 'pricing', A, '2027-01-02'),
    out,
    'an answer always keeps a source',
  );
});

test('a part without a source cannot keep an answer looking fresh for ever', () => {
  const q = upgradeQueue(
    '',
    [row('acme', 'notes', A, 'No source for this part: "x y z"')],
    [],
    '2027-01-02',
  );
  const over = (day) => partOverdue(q, 'acme', 'notes', day);
  assert.deepEqual([over('2027-03-02'), over('2027-03-03')], [false, true]);
  assert.equal(partOverdue(q, 'acme', 'pricing', '2027-09-01'), false);
  const later = upgradeQueue(
    q,
    [row('acme', 'notes', A, 'No source for this part: "z"')],
    [],
    '2027-02-01',
  );
  assert.match(later, /part: "z" \| 2027-01-02 \|/, 'its age is kept');
});

test('other answers on the pages opened today are checked too', () => {
  const units = [
    ...Array.from({ length: CANDIDATES + 2 }, (_, i) =>
      unit(`p${i}`, '2026-12-01'),
    ),
    { ...unit('rider', '2026-12-28'), urls: ['p0', 'p1'] },
    { ...unit('not', '2026-12-28'), urls: ['p0', 'z'] },
  ];
  const picked = keys(units, {}, '2027-01-02');
  assert.ok(picked.includes('rider') && !picked.includes('not'));
});

// ---------- which pages a day opens (Simon, 31 Dec 2026) ----------
function unit(key, date) {
  return { key, date, urls: [key], claims: [] };
}
const read = (on, more = {}) => ({ mark: 'x', on, claims: {}, ...more });
const keys = (units, seen, today) =>
  pickDay(units, seen, {}, today).map((u) => u.key);

test('the oldest answers come first, whatever else is waiting', () => {
  const units = Array.from({ length: 30 }, (_, i) =>
    unit(
      `p${String(i).padStart(2, '0')}`,
      `2026-12-${String(30 - i).padStart(2, '0')}`,
    ),
  );
  assert.deepEqual(
    keys(units, {}, '2027-01-02'),
    units
      .slice(-CANDIDATES)
      .reverse()
      .map((u) => u.key),
  );
});

test('a page that stays unconfirmed never keeps the others from being read', () => {
  // 1 January 2027: 5 of the first 6 pages couldn't confirm every answer. Each came back after a week with its old date and
  // was read again, ahead of pages nobody had read.
  const units = Array.from({ length: 60 }, (_, i) =>
    unit(
      `p${String(i).padStart(2, '0')}`,
      i < 30 ? '2026-12-05' : '2026-12-30',
    ),
  );
  const attempts = {};
  const order = [];
  for (let d = 1; order.length < 60; d++) {
    assert.ok(d <= 10, `only ${order.length} of 60 pages read after 10 days`);
    const today = `2027-01-${String(d).padStart(2, '0')}`;
    for (const u of pickDay(units, {}, attempts, today).slice(0, 6)) {
      assert.ok(!attempts[u.key], `${u.key} read twice before the rest`);
      attempts[u.key] = today;
      order.push(u.date);
    }
  }
  assert.deepEqual(order, [...order].sort(), 'still the oldest first');
});

test('a settled page is compared free, on top of the pages being read', () => {
  const units = [
    ...Array.from({ length: CANDIDATES + 2 }, (_, i) =>
      unit(`read${i}`, '2026-12-20'),
    ),
    unit('settled', '2026-12-30'),
  ];
  const picked = keys(units, { settled: read('2026-12-30') }, '2027-01-02');
  assert.equal(picked.length, CANDIDATES + 1);
  assert.ok(picked.includes('settled'));
});

test('a settled page that changed waits for a reading and stops being compared', () => {
  const units = [unit('a', '2026-12-30')];
  const seen = remember(
    { a: read('2026-12-20') },
    { units: [], moved: ['a'] },
    { incomplete_units: [], backing: {} },
    () => null,
    '2027-01-02',
  );
  assert.equal(seen.a.moved, true);
  const other = Array.from({ length: CANDIDATES }, (_, i) =>
    unit(`b${i}`, '2026-12-01'),
  );
  assert.ok(!keys([...units, ...other], seen, '2027-01-02').includes('a'));
  assert.deepEqual(keys(units, seen, '2027-01-02'), ['a']);
});

test('however often the words match, no answer is shown on a full reading older than 120 days', () => {
  const page = () => readPage('HTTP 200 https://a.example\nWords.');
  const u = { ...unit('a', '2027-03-02'), pages: [{ n: 1 }] };
  const seen = remember(
    {},
    { units: [u] },
    { incomplete_units: [], backing: {} },
    page,
    '2027-01-02',
  );
  const lastFree = '2027-03-03'; // day 60
  assert.deepEqual(unchanged(u, seen, page, lastFree), []);
  assert.equal(unchanged(u, seen, page, '2027-03-04'), null);
  assert.equal(lateOn(lastFree), '2027-05-02'); // day 120: hidden unless a reader has read it again
  // From then on it queues with the pages that need a reader, by age like any other.
  const older = Array.from({ length: CANDIDATES }, (_, i) =>
    unit(`p${i}`, '2027-02-01'),
  );
  assert.ok(!keys([u, ...older], seen, '2027-03-04').includes('a'));
  assert.ok(keys([u, ...older], seen, lastFree).includes('a'));
});

test('a change in how many menu lines the reader left out is not a change on the page', () => {
  const u = { key: 'a', pages: [{ n: 1 }], claims: [] };
  const page = (n) => () =>
    readPage(
      `HTTP 200 https://a.example\nWords.\n[${n} lines of the site's menu left out]`,
    );
  const seen = remember(
    {},
    { units: [u] },
    { incomplete_units: [], backing: {} },
    page(10),
    '2027-01-02',
  );
  assert.deepEqual(unchanged(u, seen, page(12), '2027-01-20'), []);
});

test('an answer is dated only when the first reader and a blind second one both give it', () => {
  const plan = joint('pricing');
  const first = judge(
    plan,
    [
      {
        id: P,
        verdict: 'confirmed',
        quotes: ['One unit costs $5 an hour', 'Capacity is sold in units'],
      },
    ],
    on(),
  );
  assert.deepEqual([first.confirmed, first.idle], [[P], {}]);
  const items = secondItems(plan, first);
  assert.deepEqual(
    items.map((i) => i.key),
    [P],
  );
  const after = (second) => withSecond(plan, first, items, () => second);
  const q = { url: A, quote: 'One unit costs $5 an hour' };
  const yes = after({ answer: 'true', quotes: [q] });
  assert.deepEqual(
    [yes.confirmed, yes.first_pass_confirmed, yes.split],
    [[P], 1, []],
  );
  const no = after({ answer: 'false', quotes: [q] });
  assert.deepEqual([no.confirmed, no.first_pass_confirmed], [[], 0]);
  assert.deepEqual(
    no.split.map((s) => [s.first, s.second]),
    [['yes', 'no']],
  );
  const silent = after({ why: 'no second reading' });
  assert.deepEqual([silent.split, silent.unbacked], [[], []]);
  const gone = after({ answer: 'unknown' });
  assert.deepEqual(
    [gone.split, gone.unbacked.map((u) => u.field)],
    [[], ['public price']],
    'the second reader finds no answer there',
  );
  assert.deepEqual(no.unbacked, [], 'never in both lists');
  assert.match(no.unconfirmed[0].reason, /two readers differ/);
  assert.ok(!no.unconfirmed[0].ours, 'flagged for the discovery desk');
  assert.deepEqual(no.incomplete_units, ['acme#pricing']);
});

test('an answer sent back to both readers comes first, whatever its date, and is never only compared', () => {
  const units = [
    ...Array.from({ length: CANDIDATES + 5 }, (_, i) =>
      unit(`old${String(i).padStart(2, '0')}`, '2026-12-05'),
    ),
    unit('mine', '2027-01-01'),
    unit('settled', '2026-12-30'),
    unit('tried', '2026-12-30'),
  ];
  const seen = { settled: read('2026-12-30') };
  const attempts = { tried: '2027-01-01' };
  const again = ['mine', 'settled', 'tried', 'gone-from-the-site'];
  const day = pickDay(units, seen, attempts, '2027-01-02', again);
  assert.deepEqual(
    day
      .slice(0, 3)
      .map((u) => u.key)
      .sort(),
    ['mine', 'settled', 'tried'],
  );
  assert.equal(day.length, CANDIDATES, 'the rest of the day is the oldest');
  const before = pickDay(units, seen, attempts, '2027-01-02').map((u) => u.key);
  assert.ok(!before.includes('mine') && !before.includes('tried'));
});

test('an answer two tries a week apart can’t settle is hidden, and comes back when both readers agree', () => {
  const row = (reason, since, field = 'isolation') =>
    upgradeQueue('', [{ vendor: 'acme', field, url: 'u', reason }], [], since);
  const open = row('two readers differ', '2027-01-02');
  const failed = [{ vendor: 'acme', field: 'isolation' }];
  const units = [
    { key: 'k', claims: [{ vendor: 'acme', field: 'isolation' }] },
  ];
  assert.deepEqual(secondTries(open, units, [], '2027-01-08'), []);
  assert.deepEqual(secondTries(open, units, [], '2027-01-09'), ['k']);
  assert.deepEqual(settleOrHide([], open, failed, [], '2027-01-05'), []); // too soon to be a second try
  const hidden = settleOrHide([], open, failed, [], '2027-01-09');
  assert.deepEqual(hidden, [
    { vendor: 'acme', field: 'isolation', since: '2027-01-09' },
  ]);
  assert.deepEqual(secondTries(open, units, hidden, '2027-01-10'), []);
  assert.deepEqual(settleOrHide(hidden, open, [], failed, '2027-02-01'), []);
  // A part of our own words, or a gap a page may fill, hides nothing.
  for (const r of ['No source for this part: "x"', 'May now be published: "x"'])
    assert.deepEqual(
      settleOrHide([], row(r, '2027-01-02'), failed, [], '2027-01-12'),
      [],
    );
  assert.deepEqual(
    settleOrHide(
      [],
      row('no', '2027-01-02', 'tagline'),
      [{ vendor: 'acme', field: 'tagline' }],
      [],
      '2027-01-12',
    ),
    [],
  );
});
