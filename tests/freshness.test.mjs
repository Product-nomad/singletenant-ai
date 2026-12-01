// The freshness check behind the daily health alert: /editorial-policy/#cadence
// promises every field is re-checked at least every 60 days, so a profile whose
// last_verified is nearing or past that line must be reported.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { freshness } from '../src/lib/freshness.mjs';

const v = (slug, last_verified) => ({ slug, last_verified });

test('a profile past the warning age is reported as due', () => {
  const r = freshness([v('old', '2026-10-17')], '2026-12-06', 50, 60);
  assert.deepEqual(r.due, [
    { slug: 'old', last_verified: '2026-10-17', age: 50 },
  ]);
  assert.deepEqual(r.breached, []);
});

test('a profile past the 60-day line is reported as breached, not due', () => {
  const r = freshness([v('old', '2026-10-17')], '2026-12-16', 50, 60);
  assert.deepEqual(r.breached, [
    { slug: 'old', last_verified: '2026-10-17', age: 60 },
  ]);
  assert.deepEqual(r.due, []);
});

test('fresh profiles are not reported', () => {
  const r = freshness([v('new', '2026-12-01')], '2026-12-06', 50, 60);
  assert.deepEqual(r, { due: [], breached: [] });
});

test('reported profiles are oldest first', () => {
  const r = freshness(
    [v('b', '2026-10-17'), v('a', '2026-10-10'), v('c', '2026-12-01')],
    '2026-12-06',
    50,
    60,
  );
  assert.deepEqual(
    r.due.map((x) => x.slug),
    ['a', 'b'],
  );
});

test('ages count whole days across a clock change', () => {
  const r = freshness([v('x', '2026-10-17')], '2026-11-01', 1, 60);
  assert.equal(r.due[0].age, 15);
});
