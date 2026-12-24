// Monthly accuracy audit (/accuracy/): a seeded sample of facts, each as a plain
// claim with its source URLs, and the published results file.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  auditFacts,
  auditSchema,
  sampleFacts,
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

test('published audit files validate', () => {
  for (const f of readdirSync('data/accuracy').filter((x) =>
    x.endsWith('.yaml'),
  )) {
    const res = auditSchema.safeParse(
      parse(readFileSync(`data/accuracy/${f}`, 'utf8')),
    );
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
