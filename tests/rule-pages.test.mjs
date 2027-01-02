import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const page = (p) =>
  readFileSync(new URL(`../src/pages/${p}.astro`, import.meta.url), 'utf8')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

test('no page claims a person reviews or approves changes', () => {
  for (const p of [
    'editorial-policy',
    'methodology',
    'about',
    'disclosure',
    'corrections',
  ])
    assert.doesNotMatch(
      page(p),
      /weekly digest|Simon (reviews|approves|checks)|reviewed change|reviewed in that/i,
      p,
    );
  assert.match(
    page('editorial-policy'),
    /does not review or approve individual changes/,
  );
});

test('the policy states the 48-hour hold and the 60-day limit the build enforces', () => {
  assert.match(page('editorial-policy'), /waits at least 48 hours in public/);
  assert.match(page('editorial-policy'), /The limit is 60 days/);
  for (const p of ['editorial-policy', 'methodology']) {
    assert.match(page(p), /"Being\s+re-checked"/);
    assert.match(page(p), /more\s+than a third of all facts/);
    assert.doesNotMatch(page(p), /can't be updated while/);
  }
});
