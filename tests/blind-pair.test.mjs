import assert from 'node:assert/strict';
import test from 'node:test';
import { asVerdicts, blindItems } from '../src/lib/blind-pair.mjs';
import { secondQuestions } from '../src/lib/second-reader.mjs';
import { judge } from '../src/lib/verify-desk.mjs';

const PAGE = {
  n: 1,
  url: 'https://docs.example.com/security',
  text_file: 'x',
};
const TEXT =
  'The GPUs serve only you: no other customer shares the GPUs. We hold a SOC 2 Type II report. Our HIPAA business associate agreement covers this service.';
const pageOf = () => ({ ok: true, whole: true, text: TEXT });
const claim = (id, field, value) => ({
  id,
  file: 'src/content/vendors/x.yaml',
  vendor: 'x',
  name: 'X',
  field,
  value,
  urls: [PAGE.url],
});
const units = [
  {
    key: 'u',
    kind: 'vendor',
    pages: [PAGE],
    claims: [
      claim('iso', 'isolation', { level: 'dedicated-nodes' }),
      claim('tag', 'tagline', 'GPUs that serve only you, with a free tier'),
      claim('same', 'isolation', { level: 'dedicated-gpus' }),
    ],
  },
];
const gaps = [
  {
    id: 'gap:x:compliance.HIPAA_BAA',
    vendor: 'x',
    field: 'compliance.HIPAA_BAA',
    urls: [PAGE.url],
  },
];
const items = blindItems(units, gaps);
const QUOTE = 'no other customer shares the GPUs';

test('the first seat is asked every answer and every gap, and never told what we publish', () => {
  const asked = secondQuestions(items);
  assert.equal(asked.length, 4);
  assert.deepEqual(
    items.map((i) => i.as),
    [1, 2, 3, 'g1'],
  );
  assert.equal(asked[0].question, asked[2].question);
  assert.ok(!JSON.stringify(asked[0]).includes('"value"'));
  // our own words can only be confirmed, so they have to be shown
  assert.match(asked[1].question, /with a free tier/);
});

test('a blind reply is judged like the first reader’s: the same, another answer, a part open, and a gap filled', () => {
  const rows = [
    { id: 1, answer: 'dedicated-gpus', quotes: [QUOTE] },
    {
      id: 2,
      answer: 'no',
      quotes: [QUOTE],
      missing: ['with a free tier'],
    },
    { id: 3, answer: 'dedicated-gpus', quotes: [QUOTE] },
    {
      id: 4,
      answer: 'contractual/service',
      quotes: ['Our HIPAA business associate agreement covers this service.'],
    },
  ];
  const ids = ['iso', 'tag', 'same'];
  const verdicts = asVerdicts(items, rows).map((r) => ({
    ...r,
    id: typeof r.id === 'string' ? gaps[0].id : ids[r.id - 1],
  }));
  const report = judge({ units, gaps }, verdicts, pageOf);
  assert.deepEqual(report.confirmed, ['same']);
  assert.deepEqual(
    report.proposals.map((p) => [p.id, p.from, p.to]),
    [['iso', 'dedicated-nodes', 'dedicated-gpus']],
  );
  assert.deepEqual(report.partial, [
    { id: 'tag', parts: ['with a free tier'] },
  ]);
  assert.equal(report.found.length, 1);
});

test('one quote, in either form a reader may give it, carries a correction', () => {
  for (const said of [{ quote: QUOTE }, { quotes: [QUOTE] }]) {
    const verdicts = asVerdicts(items, [
      { id: 1, answer: 'dedicated-gpus', ...said },
    ]).map((r) => ({ ...r, id: 'iso' }));
    const report = judge({ units, gaps: [] }, verdicts, pageOf);
    assert.equal(report.proposals.length, 1, JSON.stringify(said));
  }
});

test('a blind answer without a quote that is on the page confirms nothing', () => {
  const verdicts = asVerdicts(items, [
    { id: 3, answer: 'dedicated-gpus', quotes: ['words the page never says'] },
  ]).map((r) => ({ ...r, id: 'same' }));
  const report = judge({ units, gaps: [] }, verdicts, pageOf);
  assert.deepEqual(report.confirmed, []);
});

test('unknown, absent, unusable and missing answers settle nothing', () => {
  const rows = [
    { id: 1, answer: 'unknown' },
    { id: 2, answer: 'unknown' },
    { id: 3, answer: 'something else' },
    { id: 4, answer: 'absent' },
  ];
  assert.deepEqual(
    asVerdicts(items, rows).map((r) => r.verdict),
    ['not_found', 'not_found', 'not_found'],
  );
  assert.deepEqual(asVerdicts(items, []), []);
});
