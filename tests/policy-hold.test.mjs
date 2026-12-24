import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { heldFiles, holdState } from '../src/lib/policy-hold.mjs';

const T0 = '2026-12-24T12:00:00Z';
const at = (h) => new Date(Date.parse(T0) + h * 3_600_000).toISOString();
const state = (names, over = {}) =>
  holdState({
    files: names.map((filename) => ({ filename })),
    openedAt: T0,
    seenAt: T0,
    now: at(1),
    ...over,
  });
const RULES =
  'editorial-policy methodology disclosure corrections privacy terms'
    .split(' ')
    .map((p) => `src/pages/${p}.astro`);
const SELF = [
  'src/lib/policy-hold.mjs',
  'scripts/policy-hold.mjs',
  '.github/workflows/policy-hold.yml',
];

test('every rule page, and the hold itself, is held', () => {
  for (const f of [...RULES, ...SELF]) {
    assert.ok(existsSync(f), `${f} exists`);
    assert.equal(state([f, 'data/changelog.yaml']).pass, false, f);
  }
});

test('other changes are not held', () => {
  const files = [
    'src/content/vendors/modal.yaml',
    'src/pages/about.astro',
    'docs/methodology.md',
    'src/content/articles/privacy.md',
  ];
  assert.equal(state(files).pass, true);
});

test('the hold ends by itself at 48 hours, not before', () => {
  assert.equal(state(RULES, { now: at(47.99) }).pass, false);
  assert.equal(state(RULES, { now: at(48) }).pass, true);
});

test('a new commit restarts the clock', () => {
  const s = state(RULES, { seenAt: at(47), now: at(49) });
  assert.equal(s.pass, false);
  assert.equal(s.until, at(95));
});

test('a commit seen before the pull request opened gains no time', () => {
  assert.equal(state(RULES, { seenAt: at(-100), now: at(1) }).pass, false);
});

test('a rule page renamed away is still held', () => {
  const files = [{ filename: 'docs/x.md', previous_filename: RULES[0] }];
  assert.deepEqual(heldFiles(files), [RULES[0]]);
});

test('a file list that may be cut short, or a bad date, holds', () => {
  assert.equal(
    state(Array.from({ length: 300 }, (_, i) => `a${i}`)).pass,
    false,
  );
  assert.equal(state(RULES, { seenAt: 'x', now: at(999) }).pass, false);
});
