// "Not stated" only when we looked everywhere (Simon, 2 Jan 2027).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadChanges } from '../src/lib/change-log.mjs';
import {
  howRead,
  KINDS,
  loadMustRead,
  mayNotState,
  notCovered,
  pagesDue,
  record,
} from '../src/lib/coverage.mjs';
import { withoutUnsettled } from '../src/lib/late.mjs';
import { openQuestions } from '../src/lib/open-questions.mjs';
import { readPage } from '../src/lib/page-text.mjs';
import {
  cell,
  loadSharedParts,
  sharedPartQuestions,
} from '../src/lib/shared-parts.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const TODAY = '2027-01-02';
const must = {
  acme: Object.fromEntries(
    KINDS.map((k) => [k, [`https://acme.example/${k}`]]),
  ),
};
const all = (how, on = TODAY) =>
  Object.fromEntries(
    KINDS.map((k) => [`https://acme.example/${k}`, { on, how }]),
  );

test('every kind of page must be found and read to the end', () => {
  assert.ok(mayNotState('acme', TODAY, must, all('full')));
  for (const [pages, why] of [
    [
      {
        ...all('full'),
        'https://acme.example/trust': { on: TODAY, how: 'part' },
      },
      'not read in full',
    ],
    [
      {
        ...all('full'),
        'https://acme.example/trust': { on: TODAY, how: 'failed' },
      },
      'could not be read',
    ],
    [
      {
        ...all('full'),
        'https://acme.example/trust': { on: '2026-11-01', how: 'full' },
      },
      'read too long ago',
    ],
  ])
    assert.deepEqual(
      notCovered('acme', TODAY, must, pages).map((m) => m.why),
      [why],
    );
  const gap = { acme: { ...must.acme, agreement: [] } };
  assert.deepEqual(notCovered('acme', TODAY, gap, all('full')), [
    { kind: 'agreement', why: 'not found' },
  ]);
  assert.equal(mayNotState('unknown-vendor', TODAY, must, all('full')), false);
});

test('a page counts only when the reader got all of it', () => {
  const words = 'word '.repeat(100);
  assert.equal(howRead(readPage(`HTTP 200 https://a\n${words}`)), 'full');
  assert.equal(
    howRead(readPage(`HTTP 200 https://a · not read in full\n${words}`)),
    'part',
  );
  assert.equal(
    howRead(readPage('HTTP 200 https://a\nEnable JavaScript')),
    'failed',
  );
  assert.equal(howRead(readPage('HTTP 404 https://a')), 'failed');
  const was = { u: { on: '2026-12-20', how: 'full' } };
  assert.deepEqual(record(was, TODAY, { u: 'failed' }), was); // one bad visit loses nothing
  assert.deepEqual(pagesDue('2026-12-30', { a: { terms: ['u'] } }, was), []);
  assert.deepEqual(pagesDue('2027-01-10', { a: { terms: ['u'] } }, was), ['u']);
});

test('every vendor has a list, and the site says "Not stated" only for those read in full', () => {
  const vendors = readVendors();
  assert.deepEqual(
    Object.keys(loadMustRead()).sort(),
    vendors.map((v) => v.slug).sort(),
  );
  const silent = (covered) =>
    [...loadSharedParts(TODAY, {}, undefined, () => covered).values()].flatMap(
      (d) => d.parts.map((p) => cell(p).word),
    );
  assert.ok(!silent(false).includes('Not stated'));
  assert.ok(silent(true).includes('Not stated'));
});

test('a changed page two readings couldn’t settle becomes a question for the vendor', () => {
  const key = 'baseten/main/gpu';
  const load = (today) =>
    loadSharedParts(
      today,
      {
        [key]: {
          checked: '2026-12-30',
          read: '2026-12-30',
          flag: { why: 'quote', since: '2026-12-31' },
        },
      },
      undefined,
      () => true,
    ).get('baseten');
  const gpu = (d) => d.parts.find((p) => p.part === 'gpu');
  const before = load('2027-01-02');
  const after = load('2027-01-12');
  if (gpu(after).read && gpu(before).flag) {
    assert.equal(cell(gpu(before)).word, 'Being re-checked');
    assert.equal(cell(gpu(after)).word, 'Not verified');
    assert.ok(
      sharedPartQuestions(after, 'Baseten').some(
        (q) => q.field === 'shared-parts.gpu' && q.since,
      ),
    );
  }
});

test('an unsettled answer leaves the record, and its question opens the day we gave up', () => {
  const v = readVendors().find((x) => x.slug === 'infercom');
  const rows = [
    { vendor: 'infercom', field: 'compliance.ISO27001', since: TODAY },
  ];
  const shown = withoutUnsettled(v, rows);
  assert.ok(!shown.compliance.some((c) => c.cert === 'ISO27001'));
  assert.ok(!shown.sources.some((s) => s.field === 'compliance.ISO27001'));
  assert.ok(
    v.compliance.some((c) => c.cert === 'ISO27001'),
    'the record itself is untouched',
  );
  const q = openQuestions([shown], loadChanges(), [
    {
      vendor: 'infercom',
      cert: 'ISO27001',
      field: 'compliance.ISO27001',
      looked: TODAY,
    },
  ]).find((x) => x.field === 'compliance.ISO27001');
  assert.equal(q.since, TODAY);
  assert.match(q.send, /ISO 27001/);
  assert.equal(withoutUnsettled(v, []), v);
});
