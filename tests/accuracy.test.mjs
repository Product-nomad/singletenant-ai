// Monthly accuracy audit (/accuracy/): a seeded sample of facts, each as a plain
// claim with its source URLs, and the published results file.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  auditFacts,
  auditSchema,
  correctionCounts,
  errorRate,
  factsOutsideSample,
  sampleFacts,
  settle,
  summarise,
  wilson,
} from '../src/lib/accuracy.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const vendors = readVendors();

test('every audited fact is a plain claim with at least one source URL', () => {
  const facts = auditFacts(vendors);
  assert.ok(facts.length > 50);
  for (const f of facts) {
    assert.match(f.claim, /\S{3,}/);
    assert.ok(
      f.urls.length > 0 && f.urls.every((u) => /^https?:\/\//.test(u)),
      f.key,
    );
    assert.doesNotMatch(f.claim, /singletenant/i);
  }
  const fields = new Set(facts.map((f) => f.field.split('.')[0]));
  for (const skip of ['notes', 'tagline', 'category'])
    assert.ok(!fields.has(skip), `${skip} is editorial, not audited`);
});

test('a certification claim names the vendor, the cert and the evidence level', () => {
  const f = auditFacts(vendors).find((x) => x.field.startsWith('compliance.'));
  assert.match(f.claim, /^.+ (holds|has|signs|offers|is) /);
});

test('a certification with a condition is audited with the condition in the claim', () => {
  const v = structuredClone(vendors[0]);
  v.compliance = [
    {
      cert: 'GDPR_DPA',
      level: 'stated',
      evidence_url: 'https://acme.example/dpa',
      verified: '2026-12-20',
      condition: 'with an Enterprise plan',
    },
  ];
  v.sources = [
    {
      field: 'compliance.GDPR_DPA',
      url: 'https://acme.example/dpa',
      verified: '2026-12-20',
    },
  ];
  const [f] = auditFacts([v]).filter((x) => x.field === 'compliance.GDPR_DPA');
  assert.match(
    f.claim,
    /data processing agreement with an Enterprise plan, as stated/,
  );
});

test('the sample is reproducible from its seed and has no repeats', () => {
  const facts = auditFacts(vendors);
  const a = sampleFacts(facts, '2026-12', 20);
  assert.deepEqual(a, sampleFacts(facts, '2026-12', 20));
  assert.notDeepEqual(a, sampleFacts(facts, '2027-01', 20));
  assert.equal(new Set(a.map((f) => f.key)).size, 20);
});

test('summary counts each verdict and the support rate excludes unreachable sources', () => {
  const s = summarise([
    { verdict: 'supported' },
    { verdict: 'supported' },
    { verdict: 'unsupported' },
    { verdict: 'unreachable' },
  ]);
  assert.deepEqual(s, {
    sampled: 4,
    supported: 2,
    unsupported: 1,
    unreachable: 1,
    support_rate: 2 / 3,
  });
});

test('a full audit covers every fact the sample did not, and nothing twice', () => {
  const facts = auditFacts(vendors);
  const sample = sampleFacts(facts, '2026-12', 20);
  const rest = factsOutsideSample(facts, sample);
  assert.equal(rest.length, facts.length - 20);
  const keys = new Set(sample.map((f) => f.key));
  assert.ok(rest.every((f) => !keys.has(f.key)));
});

test('published audit files validate, monthly samples and full audits', () => {
  const files = [
    ...readdirSync('data/accuracy')
      .filter((x) => x.endsWith('.yaml'))
      .map((f) => `data/accuracy/${f}`),
    ...readdirSync('data/accuracy/full')
      .filter((x) => x.endsWith('.yaml'))
      .map((f) => `data/accuracy/full/${f}`),
  ];
  for (const f of files) {
    const doc = parse(readFileSync(f, 'utf8'));
    assert.equal(doc.kind === 'full', f.includes('/full/'), `${f}: kind`);
    const res = auditSchema.safeParse(doc);
    assert.ok(
      res.success,
      `${f}: ${JSON.stringify(res.error?.issues?.slice(0, 3))}`,
    );
  }
});

test('the Wilson interval for 18 of 20 is about 70% to 97%', () => {
  const [lo, hi] = wilson(18, 20);
  assert.ok(
    Math.abs(lo - 0.699) < 0.002 && Math.abs(hi - 0.972) < 0.002,
    `${lo} ${hi}`,
  );
  assert.deepEqual(wilson(0, 0), [null, null]);
});

test('correctionCounts tallies the outcome of every unsupported fact, and single readings', () => {
  const c = (status) => ({ status, detail: 'x', date: '2026-12-24' });
  const items = [
    { verdict: 'supported', note: null, correction: null },
    { verdict: 'unsupported', note: 'a', correction: c('corrected') },
    {
      verdict: 'unsupported',
      note: 'b No second reading was made (limit).',
      correction: c('no change'),
    },
    { verdict: 'unsupported', note: 'c', correction: null },
    { verdict: 'unreachable', note: 'd', correction: c('corrected') },
  ];
  assert.deepEqual(correctionCounts(items), {
    corrected: 2,
    unchanged: 1,
    open: 1,
    singleReading: 1,
  });
});

const published = (p) => parse(readFileSync(p, 'utf8')).items;

test("December's 34 changes split into wrong facts, wrong sources and scope-only", () => {
  const e = errorRate([
    ...published('data/accuracy/2026-12.yaml'),
    ...published('data/accuracy/full/2026-12-24.yaml'),
  ]);
  assert.deepEqual(
    [e.audited, e.fact, e.source, e.scope, e.pending, e.met],
    [153, 21, 5, 8, 0, false],
  );
});

test('the target is missed by one error in 20, and undecided while a failure is waiting', () => {
  const ok = { correction: null };
  const bad = { correction: { status: 'corrected', effect: 'fact' } };
  const scope = { correction: { status: 'corrected', effect: 'scope' } };
  const wait = { correction: { status: 'pending' } };
  const month = (...x) => [...x, ...Array(20 - x.length).fill(ok)];
  assert.equal(errorRate(month(bad)).met, false);
  assert.equal(errorRate(month(scope)).met, true);
  assert.equal(errorRate(month(wait)).met, null);
  assert.equal(errorRate(month(bad, wait)).met, false);
  assert.equal(errorRate(month()).met, true);
});

test('a waiting failure is settled only by a real change or a later check', () => {
  const item = {
    key: 'a:pricing',
    claim: 'A charges by the hour.',
    urls: ['https://a.example/p'],
    correction: { status: 'pending', detail: 'x', date: null },
  };
  const fact = { ...item, verified: '2027-01-03' };
  const after = (facts) =>
    settle([item], facts, '2027-01-03', '2027-01-09')[0].correction;
  assert.equal(after([fact]).status, 'pending', 'nothing has happened yet');
  assert.equal(after([]).effect, 'fact', 'withdrawn');
  assert.equal(
    after([{ ...fact, claim: 'A charges by token.' }]).effect,
    'fact',
  );
  assert.equal(
    after([{ ...fact, urls: ['https://a.example/q'] }]).effect,
    'source',
  );
  assert.equal(
    after([{ ...fact, verified: '2027-01-05' }]).status,
    'no change',
  );
});
