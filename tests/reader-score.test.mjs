// The readers' score (Simon, 2 Jan 2027): mistakes are counted by kind and never averaged, and no change to what the readers are told
// goes live unless it was scored and says too much no more often than the one before it.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  agreedWrong,
  causes,
  firstAnswers,
  grade,
  mayGoLive,
  newCases,
  planOf,
  saysMore,
  scorecard,
  tally,
} from '../src/lib/reader-score.mjs';
import {
  fingerprint,
  readers,
  readingRules,
  rulebook,
} from '../src/lib/reading.mjs';
import { firstAsk } from '../src/lib/verify-desk.mjs';

const RES = 'sovereignty.data_residency_guarantee';
const SOC = 'compliance.SOC2_TYPE2';

test('each kind of mistake has its own name', () => {
  for (const [field, truth, got, kind] of [
    [SOC, 'contractual/company', 'absent', 'missed'],
    [SOC, 'contractual/company', 'stated/company', 'missed'],
    [SOC, 'absent', 'stated/company', 'over'],
    [SOC, 'stated/company', 'contractual/company', 'over'],
    [SOC, 'stated/company', 'stated/product', 'type'],
    [RES, 'unknown', 'stated', 'over'],
    [RES, 'contractual', 'stated', 'missed'],
    ['regions', 'CA,EU,US', 'EU,US', 'missed'],
    ['regions', 'EU,US', 'EU,GB,US', 'over'],
    ['isolation', 'dedicated-gpus', 'dedicated-nodes', 'over'],
    ['isolation', 'dedicated-nodes', 'dedicated-gpus', 'missed'],
    ['pricing', 'false', 'true', 'over'],
    ['category', 'dedicated-gpu', 'managed-selfhost', 'type'],
    [SOC, 'absent', 'unknown', 'right'],
  ])
    assert.equal(grade(field, truth, got), kind, `${field} ${truth} ${got}`);
  assert.equal(
    grade(SOC, 'stated/company', 'stated/unclear', ['stated/unclear']),
    'right',
  );
});

const CASES = [
  {
    id: 'a',
    vendor: 'a',
    name: 'A',
    field: RES,
    truth: 'stated',
    accept: [],
    published: null,
    urls: ['https://docs.a.example/x'],
  },
  {
    id: 'b',
    vendor: 'b',
    name: 'B',
    field: SOC,
    truth: 'absent',
    accept: [],
    published: { cert: 'SOC2_TYPE2', level: 'stated', scope: 'company' },
    urls: ['https://docs.b.example/y'],
    hidden: true,
  },
  {
    id: 'c',
    vendor: 'c',
    name: 'C',
    field: RES,
    truth: 'contractual',
    accept: [],
    published: 'contractual',
    urls: ['https://docs.a.example/x'],
  },
];
const PAGE = {
  ok: true,
  whole: true,
  text: 'Your data stays in the region you choose. We have a SOC 2 Type II report.',
};

test('the first reader is graded by the daily check’s own rules', () => {
  const plan = planOf(CASES, (u) => u);
  assert.equal(firstAsk(plan.units, plan.gaps).count, 2);
  const answers = firstAnswers(
    CASES,
    plan,
    [
      {
        id: 'g1',
        verdict: 'found',
        answer: 'stated',
        quotes: ['Your data stays in the region you choose.'],
      },
      {
        id: 1,
        verdict: 'confirmed',
        quotes: ['We have a SOC 2 Type II report.'],
      },
      { id: 2, verdict: 'confirmed', quotes: ['words that are on no page'] },
    ],
    () => PAGE,
  );
  assert.equal(answers.get('a'), 'stated');
  assert.equal(answers.get('b'), 'stated/company');
  assert.equal(answers.get('c'), 'unknown'); // its quote isn't on the page, so it found nothing
  const t = tally(CASES, [answers]);
  assert.deepEqual([t.missed.each, t.over.each, t.type.each], [[1], [1], [0]]);
  assert.equal(t.missed.of, 2); // only answers that exist can be missed
  assert.deepEqual(agreedWrong(CASES, [answers], [answers]).each, [2]);
  const card = scorecard(CASES, [answers], [new Map()]);
  assert.equal(card.agreed.each[0], 0);
  assert.equal(card.hidden.over.each[0], 1);
  assert.ok(
    !JSON.stringify(causes(CASES, [answers])).includes('SOC2'),
    'hidden cases are never named',
  );
});

const card = (over, missed, hidden = 0) => {
  const s = {
    missed: { each: [missed] },
    over: { each: [over] },
    type: { each: [0] },
  };
  return {
    first: s,
    second: s,
    agreed: { each: [0] },
    agreed_over: { each: [0] },
    hidden: { over: { each: [hidden] } },
  };
};
test('a version that says too much more often never goes live, however much it finds', () => {
  assert.equal(mayGoLive(card(1, 5), card(2, 0)).ok, false);
  assert.equal(mayGoLive(card(1, 5), card(1, 4)).ok, true);
  assert.equal(mayGoLive(card(1, 5), card(1, 5)).ok, false);
  assert.equal(mayGoLive(card(1, 5, 0), card(0, 1, 1)).ok, false); // worse on the cases nobody tunes to
});

const scores = JSON.parse(readFileSync('data/reader-score.json', 'utf8'));
test('what the live readers are told has been scored, and says too much no more often than what it replaced', () => {
  const id = fingerprint();
  const s = scores.scores[id];
  assert.ok(
    s,
    `a prompt, question or rulebook the readers use has changed (${id}) and has no score. Put the change in a new version in data/readers.json, or score it: scripts/reader-score.mjs`,
  );
  if (s.against)
    assert.ok(
      !saysMore(scores.scores[s.against], s),
      'it says too much more often than the version before it',
    );
});

test('released rulebooks are frozen, and docs/RULEBOOK.md shows the newest', async () => {
  for (const f of readdirSync('data/rulebook')) {
    const n = f.replace('.yaml', '');
    const sha = createHash('sha256')
      .update(readFileSync(`data/rulebook/${f}`))
      .digest('hex');
    assert.equal(
      readers().rulebooks[n],
      sha,
      `data/rulebook/${f} is frozen: put a change in a new file and a new version`,
    );
  }
  const { rulebookPage } = await import('../src/lib/reading.mjs');
  const newest = Math.max(
    ...readdirSync('data/rulebook').map((f) => Number.parseInt(f, 10)),
  );
  assert.equal(readFileSync('docs/RULEBOOK.md', 'utf8'), rulebookPage(newest));
});

test('every rule has a yes and a no, and only the kinds asked about reach a reader', () => {
  for (const r of rulebook(1).rules)
    assert.ok(r.means && r.yes.answer && r.no.answer, r.field);
  const v = Object.keys(readers().versions).find(
    (x) => readers().versions[x].rulebook,
  );
  const text = readingRules([RES], v);
  assert.match(text, /reasonable efforts/);
  assert.doesNotMatch(text, /Business Associate/);
  assert.ok(text.length > readingRules([RES], 'v1').length);
});

test('every correction that went live becomes a case, with our old answer and the new one', () => {
  const v = {
    slug: 'acme',
    name: 'Acme',
    isolation: { level: 'dedicated-gpus' },
    compliance: [{ cert: 'SOC3', level: 'stated', scope: 'company' }],
    sovereignty: {},
    sources: [
      { field: 'isolation', url: 'https://docs.acme.example/i' },
      { field: 'compliance.SOC3', url: 'https://trust.acme.example' },
    ],
  };
  const row = (field, old, date, cause = 'record') => ({
    vendor: 'acme',
    field,
    old,
    date,
    cause,
  });
  const rows = [
    row('isolation', 'dedicated-nodes', '2027-01-09'),
    row('isolation', 'unknown', '2027-01-08'), // an older change of the same answer
    row('compliance.SOC3', 'contractual, scope: product', '2027-01-07'),
    row(
      'compliance.HIPAA_BAA',
      'stated (on Enterprise plans), scope: company',
      '2027-01-07',
    ),
    row('regions', ['US'], '2027-01-07', 'vendor'), // the vendor changed; we weren't wrong
    row('notes', 'our words', '2027-01-07'),
    row('pricing', { public: true }, '2026-12-01'),
  ];
  const looked = [
    {
      vendor: 'acme',
      cert: 'HIPAA_BAA',
      where: ['https://acme.example/legal'],
    },
  ];
  const got = newCases(rows, [v], [], '2027-01-03', looked);
  assert.deepEqual(
    got.map((c) => [c.field, c.truth, c.published, c.urls.length]),
    [
      ['isolation', 'dedicated-gpus', { level: 'dedicated-nodes' }, 1],
      [
        'compliance.SOC3',
        'stated/company',
        { cert: 'SOC3', level: 'contractual', scope: 'product' },
        1,
      ],
      [
        'compliance.HIPAA_BAA',
        'absent',
        { cert: 'HIPAA_BAA', level: 'stated', scope: 'company' },
        1,
      ],
    ],
  );
  assert.equal(
    newCases(rows, [v], got, '2027-01-03', looked).length,
    0,
    'never twice',
  );
});
