// Retired vendors: a vendor removed under the inclusion criteria keeps its
// slug valid in the changelog, renders unlinked there, and its old profile and
// compare URLs redirect instead of 404ing.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  retiredProblems,
  retiredRedirectLines,
  retiredSchema,
} from '../src/lib/retired.mjs';
import { changelogSchema } from '../src/schemas/changelog.mjs';

const entry = (o = {}) => ({
  slug: 'gone-ai',
  name: 'Gone AI',
  removed: '2026-12-14',
  reason: 'No longer publicly documents a dedicated deployment option.',
  source: 'https://example.com/docs',
  ...o,
});
const removal = (o = {}) => ({
  date: '2026-12-14',
  type: 'removed',
  vendors: ['gone-ai'],
  summary: 'Gone AI removed.',
  sources: [],
  ...o,
});

test('a well-formed retired entry parses', () => {
  assert.equal(retiredSchema.safeParse([entry()]).success, true);
});

test('a retired entry without a reason or source is rejected', () => {
  assert.equal(retiredSchema.safeParse([entry({ reason: '' })]).success, false);
  assert.equal(
    retiredSchema.safeParse([entry({ source: 'not a url' })]).success,
    false,
  );
});

test('a retired slug that still has a vendor file is a problem', () => {
  const p = retiredProblems([entry()], new Set(['gone-ai']), [removal()]);
  assert.match(p.join('\n'), /gone-ai.*still has a vendor file/);
});

test('a retired slug needs a "removed" changelog entry on its date', () => {
  assert.match(
    retiredProblems([entry()], new Set(), []).join('\n'),
    /no "removed" changelog entry/,
  );
  assert.match(
    retiredProblems([entry()], new Set(), [
      removal({ type: 'corrected' }),
    ]).join('\n'),
    /no "removed" changelog entry/,
  );
  assert.deepEqual(retiredProblems([entry()], new Set(), [removal()]), []);
});

test('redirects cover the profile and both orderings of every compare pair', () => {
  const lines = retiredRedirectLines([entry()], ['alpha', 'zeta']);
  assert.ok(lines.includes('/vendors/gone-ai/  /vendors/  301'));
  for (const live of ['alpha', 'zeta']) {
    assert.ok(lines.includes(`/compare/gone-ai-vs-${live}/  /compare/  301`));
    assert.ok(lines.includes(`/compare/${live}-vs-gone-ai/  /compare/  301`));
  }
  assert.equal(lines.length, 1 + 2 * 2);
});

test('the repo data is consistent: retired list, vendor files and changelog', () => {
  const retired = retiredSchema.parse(
    parse(readFileSync('data/retired-vendors.yaml', 'utf8')) ?? [],
  );
  const live = new Set(
    readdirSync('src/content/vendors')
      .filter((f) => f.endsWith('.yaml'))
      .map((f) => f.replace(/\.yaml$/, '')),
  );
  const changelog = changelogSchema.parse(
    parse(readFileSync('data/changelog.yaml', 'utf8')),
  );
  assert.deepEqual(retiredProblems(retired, live, changelog), []);
});
