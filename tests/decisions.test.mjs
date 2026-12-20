import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const entries = () =>
  read('docs/DECISIONS.md')
    .split('\n')
    .filter((l) => l.startsWith('- **'));

test('every decision line is dated and the log is newest first', () => {
  const dates = entries().map((l) => {
    const m = l.match(/^- \*\*(\d{4}-\d\d-\d\d)\*\* · \S/);
    assert.ok(m, `undated or badly formatted line: ${l}`);
    return m[1];
  });
  assert.ok(dates.length > 0);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test('runs and interactive sessions are told to read the ledger at start-up', () => {
  assert.match(
    read('ops/prompts/_rules.md'),
    /Read first, in this order: `OWNERSHIP\.md` \(binding\), `docs\/DECISIONS\.md`/,
  );
  assert.match(read('OWNERSHIP.md'), /then `docs\/DECISIONS\.md`/);
});

test('the desks spec is recorded as approved', () => {
  assert.match(
    read('docs/SPEC_phase1_desks.md'),
    /^Status: approved by Simon 2026-12-12/m,
  );
});
