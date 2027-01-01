import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  AZURE_GUIDE,
  breakEven,
  COST_GUIDE,
  checkConclusions,
  computeGuides,
  PAY_GUIDE,
  PTU_GUIDES,
  ptuIssues,
} from '../src/lib/ptu.mjs';

// GPT-5.5 on Global, from Microsoft's price page and sizing guide on 1 January 2027.
const M = {
  units: 15,
  hourly: 1,
  monthly: 260,
  yearly: 2652,
  input: 5,
  cached: 0.5,
  output: 30,
  tpm: 1200,
  outputWeight: 6,
  cachedWeight: 0,
};
const pct = (x) => Math.round(x * 100);
const files = () =>
  Object.fromEntries(PTU_GUIDES.map((p) => [p, readFileSync(p, 'utf8')]));

test('at 90% cached, monthly breaks even at 52% busy and yearly at 44% (Simon, 1 Jan 2027)', () => {
  const b = breakEven(M, 0.9);
  assert.equal(pct(b.monthly), 52);
  assert.equal(pct(b.yearly), 44);
});

test('the other cached shares, worked by hand: $3,900 over 730 hours against a full hour on Standard', () => {
  // 1.08m uncached tokens an hour at $5, plus the cached tokens that come with them at $0.50.
  const full = (c) => 1.08 * 5 + 1.08 * (c / (1 - c)) * 0.5;
  for (const c of [0, 0.5, 0.8, 0.9, 0.95]) {
    assert.ok(Math.abs(breakEven(M, c).full - full(c)) < 1e-9);
    assert.ok(Math.abs(breakEven(M, c).monthly - 3900 / 730 / full(c)) < 1e-9);
  }
  assert.deepEqual(
    [0, 0.5, 0.8, 0.9, 0.95].map((c) => pct(breakEven(M, c).monthly)),
    [99, 90, 71, 52, 34],
  );
  assert.ok(breakEven(M, 0.9).hourly > 1);
  assert.equal(pct(breakEven(M, 0.95).hourly), 96);
});

test("Microsoft's own example of normalised tokens: output dilutes the gain from caching", () => {
  assert.equal(pct(breakEven(M, 0.9, 20).monthly), 81);
  assert.equal(pct(breakEven(M, 0.9, 4).monthly), 94);
  assert.equal(pct(breakEven(M, 0, 4).monthly), 99);
});

test('from GPT-6 cached tokens count by price, so caching changes nothing', () => {
  const g6 = {
    ...M,
    input: 2,
    cached: 0.2,
    output: 10,
    tpm: 3000,
    outputWeight: 5,
    cachedWeight: 0.1,
  };
  for (const c of [0, 0.9]) assert.equal(pct(breakEven(g6, c, 20).monthly), 99);
});

test('the published guides match their recorded prices', () => {
  assert.deepEqual(ptuIssues(files()), []);
});

test('a new price on one guide is carried to all three, figures and all', () => {
  const f = files();
  f[COST_GUIDE] = f[COST_GUIDE].replace(
    'as_of: "2027-01-01"\n    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/\n    quote: "GPT-5.5 Global 15 $1 $260 $2,652"',
    'as_of: "2027-02-01"\n    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/\n    quote: "GPT-5.5 Global 15 $1 $250 $2,652"',
  );
  assert.equal(ptuIssues(f).length, 3);
  const out = computeGuides(f);
  for (const p of PTU_GUIDES) {
    assert.match(out[p], /GPT-5\.5 Global 15 \$1 \$250 \$2,652/, p);
    assert.match(out[p], /1 February 2027/, p);
    assert.match(out[p], /\| 50%/, p);
  }
  assert.match(out[AZURE_GUIDE], /\$3,750/);
  assert.deepEqual(ptuIssues(out), []);
});

test('a hand-edited figure, a missing block or a price that breaks the wording stops the build', () => {
  const edited = files();
  edited[PAY_GUIDE] = edited[PAY_GUIDE].replace('| 52% |', '| 42% |');
  assert.match(ptuIssues(edited)[0], /don't match the recorded prices/);
  const gone = files();
  gone[PAY_GUIDE] = gone[PAY_GUIDE].replaceAll('ptu:break-even', 'ptu:other');
  assert.match(ptuIssues(gone)[0], /unknown block/);
  const g6 = { ...M, outputWeight: 6, cachedWeight: 0.1 };
  assert.deepEqual(checkConclusions({ gpt55: M, gpt6: g6 }), []);
  assert.match(
    checkConclusions({ gpt55: { ...M, monthly: 100 }, gpt6: g6 })[0],
    /nothing cached/,
  );
});
