// The readers' score (Simon, 2 Jan 2027): mistakes are counted by kind and never averaged, and no change to what the readers are told
// goes live unless it makes fewer mistakes of one kind than the version before it, beyond chance, and no more of any other.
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
  mayPublish,
  newCases,
  planOf,
  scorecard,
  tally,
} from '../src/lib/reader-score.mjs';
import {
  fingerprint,
  readers,
  readingRules,
  rulebook,
  taughtBy,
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
  assert.equal(card.hidden.first.over.each[0], 1);
  assert.equal(card.shown.first.over.each[0], 0);
  assert.equal(card.shown.first.missed.each[0], 1);
  // a case the rulebook gives away is counted, but never decides between two versions
  const told = scorecard(CASES, [answers], [new Map()], [CASES[2]]);
  assert.equal(told.first.missed.each[0], 1);
  assert.equal(told.shown.first.missed.each[0], 0);
  assert.ok(
    !JSON.stringify(causes(CASES, [answers])).includes('SOC2'),
    'hidden cases are never named',
  );
});

/** Five readings by each reader; every count is the same in each reading unless a list is given. */
const five = (n) => (Array.isArray(n) ? n : Array(5).fill(n));
const card = ({ hidden = {}, agreed = 0, set = 's', ...shown } = {}) => {
  const part = (n = {}) =>
    Object.fromEntries(
      ['missed', 'over', 'type'].map((k) => [k, { each: five(n[k] ?? 0) }]),
    );
  const readers = (p) => ({ first: part(p.first), second: part(p.second) });
  return {
    set,
    shown: readers({ first: shown, second: shown.second ?? shown }),
    hidden: readers({ first: hidden, second: hidden.second ?? hidden }),
    agreed_over: { each: five(agreed) },
  };
};
const LIVE = { missed: 5, over: 2, type: 1, hidden: { missed: 2, over: 1 } };
const goes = (next, live = LIVE) => mayGoLive(card(live), card(next));

test('a version that misses more facts is refused, even though it overclaims no more', () => {
  const more = goes({ ...LIVE, missed: 6 });
  assert.equal(more.ok, false);
  assert.match(more.why, /misses more/);
  // also when it overclaims less, and makes fewer mistakes in all
  const fewer = goes({ ...LIVE, missed: 6, over: 0, type: 0 });
  assert.equal(fewer.ok, false);
  assert.match(fewer.why, /misses more/);
});

test('none of the three kinds may get worse, in either reader, on the shown cases or on the hidden ones', () => {
  for (const kind of ['missed', 'over', 'type']) {
    const better = { missed: 2, over: 1, type: 0 };
    const worse = { ...better, [kind]: LIVE[kind] + 1 };
    const same = LIVE.hidden;
    assert.equal(goes({ ...better, hidden: same }).ok, true);
    for (const [what, next] of [
      ['first reader', { ...worse, second: better, hidden: same }],
      ['second reader', { ...better, second: worse, hidden: same }],
      ['hidden', { ...better, hidden: { ...same, [kind]: 3 } }],
    ])
      assert.equal(goes(next).ok, false, `${kind}, ${what}`);
  }
  const agreed = mayGoLive(card(LIVE), card({ ...LIVE, missed: 2, agreed: 1 }));
  assert.equal(agreed.ok, false, 'both saying the same thing too much');
});

test('a difference that could be chance keeps the old version', () => {
  assert.equal(goes(LIVE).ok, false, 'no difference');
  assert.equal(goes(LIVE).verdict, 'same');
  const live = { ...LIVE, missed: [5, 4, 5, 6, 5] };
  const luck = goes({ ...LIVE, missed: [5, 4, 5, 5, 5] }, live);
  assert.equal(luck.ok, false);
  assert.match(luck.why, /could be chance/);
  const unlucky = goes({ ...LIVE, missed: [5, 4, 5, 7, 5] }, live);
  assert.equal(unlucky.verdict, 'same', 'a little worse by luck is not worse');
  assert.equal(goes({ ...LIVE, missed: [3, 2, 3, 3, 4] }, live).ok, true);
  // three readings each are too few to tell, however clear they look
  const short = (c) =>
    JSON.parse(JSON.stringify(c), (k, v) => (k === 'each' ? v.slice(0, 3) : v));
  assert.equal(
    mayGoLive(short(card(LIVE)), short(card({ ...LIVE, missed: 0 }))).ok,
    false,
  );
});

// Ten real readings by each reader of the version that was live on 2 January 2027, in counts.
const TODAY = {
  shown: {
    first: {
      missed: [6, 4, 6, 7, 4, 5, 5, 4, 5, 4],
      over: Array(10).fill(0),
      type: [1, 1, 1, 1, 1, 1, 0, 1, 0, 1],
    },
    second: {
      missed: [2, 3, 3, 3, 4, 2, 3, 2, 2, 2],
      over: Array(10).fill(0),
      type: Array(10).fill(0),
    },
  },
  hidden: {
    first: {
      missed: [0, 3, 3, 4, 2, 3, 3, 2, 3, 3],
      over: [0, 1, 1, 1, 1, 1, 0, 1, 1, 1],
      type: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
    second: {
      missed: Array(10).fill(0),
      over: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0],
      type: Array(10).fill(0),
    },
  },
  agreed_over: Array(10).fill(0),
};
const take = (runs, change = () => 0) => ({
  set: 's',
  ...Object.fromEntries(
    ['shown', 'hidden'].map((p) => [
      p,
      Object.fromEntries(
        ['first', 'second'].map((w) => [
          w,
          Object.fromEntries(
            ['missed', 'over', 'type'].map((k) => [
              k,
              {
                each: runs.map((i) =>
                  Math.max(0, TODAY[p][w][k][i] + change(p, w, k)),
                ),
              },
            ]),
          ),
        ]),
      ),
    ]),
  ),
  agreed_over: { each: runs.map((i) => TODAY.agreed_over[i]) },
});
const ONE = [0, 1, 2, 3, 4];
const TWO = [5, 6, 7, 8, 9];

test('today’s version against itself is neither better nor worse', () => {
  assert.equal(mayGoLive(take(ONE), take(TWO)).verdict, 'same');
  assert.equal(mayGoLive(take(TWO), take(ONE)).verdict, 'same');
  // every other way to split its ten readings in two fives: luck may fool the rule in under 5 in 100
  const said = { better: 0, worse: 0, same: 0 };
  for (let bits = 0; bits < 1024; bits++) {
    const a = [...Array(10).keys()].filter((i) => (bits >> i) & 1);
    if (a.length !== 5) continue;
    const b = [...Array(10).keys()].filter((i) => !a.includes(i));
    said[mayGoLive(take(a), take(b)).verdict]++;
  }
  assert.equal(said.better + said.worse + said.same, 252);
  assert.ok(
    said.better / 252 < 0.05 && said.worse / 252 < 0.05,
    JSON.stringify(said),
  );
});

test('a factual correction needs nothing worse; any other change needs something better', () => {
  const same = mayPublish(
    take(ONE),
    take(TWO),
    'the meaning of a group was wrong',
  );
  assert.ok(same.ok);
  assert.match(same.why, /factual correction/);
  assert.equal(mayPublish(take(ONE), take(TWO)).ok, false);
  const more = (_p, w, k) => (w === 'second' && k === 'missed' ? 3 : 0);
  const worse = mayPublish(
    take(ONE),
    take(TWO, more),
    'the meaning of a group was wrong',
  );
  assert.equal(worse.ok, false);
  assert.match(worse.why, /misses more/);
  const other = { ...take(TWO), set: 'other' };
  assert.equal(
    mayPublish(take(ONE), other, 'the meaning of a group was wrong').ok,
    false,
  );
});

test('with today’s real scatter, a version that misses more, overclaims more or answers in the wrong kind is still caught', () => {
  for (const p of ['shown', 'hidden'])
    for (const w of ['first', 'second'])
      for (const k of ['missed', 'over', 'type']) {
        const by =
          (n) =>
          (...at) =>
            at.join() === [p, w, k].join() ? n : 0;
        const verdict = mayGoLive(
          take(ONE),
          take(TWO, by(k === 'missed' ? 3 : 2)),
        ).verdict;
        assert.equal(verdict, 'worse', `${p} ${w} ${k}`);
      }
  const fewer = (p, _w, k) => (k === 'missed' && p === 'shown' ? -2 : 0);
  assert.equal(mayGoLive(take(ONE), take(TWO, fewer)).verdict, 'better');
});

test('only scores on the same cases are compared, and a score with a part missing never passes', () => {
  const better = { ...LIVE, missed: 2 };
  assert.match(
    mayGoLive(card(LIVE), card({ ...better, set: 'x' })).why,
    /same cases/,
  );
  const { hidden: _, ...without } = card(better);
  assert.equal(mayGoLive(card(LIVE), without).ok, false);
});

const scores = JSON.parse(readFileSync('data/reader-score.json', 'utf8'));
test('what the live readers are told has been scored, and passed against what it replaced', () => {
  const id = fingerprint();
  const s = scores.scores[id];
  assert.ok(
    s,
    `a prompt, question or rulebook the readers use has changed (${id}) and has no score. Put the change in a new version in data/readers.json, or score it: scripts/reader-score.mjs`,
  );
  if (s.against) {
    const verdict = mayPublish(scores.scores[s.against], s, s.correction);
    assert.ok(verdict.ok, verdict.why);
  }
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

test('a case whose vendor and answer a rulebook shows is known as given away', () => {
  const c = (name, field) => ({ name, field });
  const taught = taughtBy(rulebook(1), [
    c('NScale', 'isolation'),
    c('RunPod', 'compliance.HIPAA_BAA'),
    c('RunPod', 'compliance.SOC3'),
    c('Modal', 'isolation'),
  ]);
  assert.deepEqual(
    taught.map((x) => `${x.name} ${x.field}`),
    ['NScale isolation', 'RunPod compliance.HIPAA_BAA'],
  );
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
