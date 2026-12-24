// Volume limits (spec 5.2): merges per ISO week (Monday to Sunday, by merge
// date) for each desk label.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LIMITS, volume } from '../src/lib/volume.mjs';

const pr = (mergedAt, ...labels) => ({
  mergedAt,
  labels: labels.map((name) => ({ name })),
});

test('limits per week are 1 article, 1 brief, 3 vendors, 2 reviews', () => {
  assert.deepEqual(LIMITS, { article: 1, brief: 1, vendor: 3, review: 2 });
});

test('counting follows the ISO week across the year boundary', () => {
  const prs = [
    pr('2026-12-27T21:00:00Z', 'desk:article'), // Sunday, week 2026-52
    pr('2026-12-28T08:00:00Z', 'desk:vendor'), // Monday, week 2026-53
    pr('2027-01-03T20:00:00Z', 'desk:vendor'), // Sunday, still week 2026-53
    pr('2027-01-04T08:00:00Z', 'desk:vendor'), // Monday, week 2027-01
  ];
  assert.deepEqual(volume(prs, 'article', '2026-12-29'), {
    desk: 'article',
    week: '2026-53',
    count: 0,
    limit: 1,
    atLimit: false,
  });
  assert.equal(volume(prs, 'article', '2026-12-27').count, 1);
  assert.equal(volume(prs, 'vendor', '2027-01-01').count, 2);
  assert.equal(volume(prs, 'vendor', '2027-01-04').count, 1);
});

test('the 4th vendor of a week is refused', () => {
  const prs = ['2026-12-21', '2026-12-22', '2026-12-23'].map((d) =>
    pr(`${d}T09:00:00Z`, 'desk:vendor', 'autopilot-48h'),
  );
  assert.equal(volume(prs, 'vendor', '2026-12-24').atLimit, true);
  assert.equal(volume(prs.slice(0, 2), 'vendor', '2026-12-24').atLimit, false);
});

test('unmerged PRs, other labels and plain string labels', () => {
  const prs = [
    { mergedAt: null, labels: [{ name: 'desk:article' }] },
    pr('2026-12-22T09:00:00Z', 'autopilot-low'),
    { mergedAt: '2026-12-22T09:00:00Z', labels: ['desk:article'] },
  ];
  assert.equal(volume(prs, 'article', '2026-12-23').count, 1);
  assert.throws(() => volume([], 'essay', '2026-12-23'));
});
