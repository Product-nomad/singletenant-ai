// Hand-written search titles and descriptions for pages whose generated ones
// don't match what people search for (data/search-overrides.yaml, CTR work
// from 14 Dec 2026). Each must fit a results page and point at a real page.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import {
  loadSearchOverrides,
  overridesSchema,
  searchOverride,
} from '../src/lib/search-overrides.mjs';

const ok = {
  path: '/vendors/alpha/',
  title: 'Alpha pricing',
  description: 'What Alpha costs.',
  queries: ['alpha pricing'],
};

test('an override needs a path, a title, a description and its queries', () => {
  assert.ok(overridesSchema.safeParse([ok]).success);
  for (const key of ['path', 'title', 'description', 'queries'])
    assert.equal(
      overridesSchema.safeParse([{ ...ok, [key]: undefined }]).success,
      false,
      key,
    );
});

test('titles fit in 60 characters and descriptions in 160', () => {
  assert.equal(
    overridesSchema.safeParse([{ ...ok, title: 'x'.repeat(61) }]).success,
    false,
  );
  assert.equal(
    overridesSchema.safeParse([{ ...ok, description: 'x'.repeat(161) }])
      .success,
    false,
  );
});

test('a path is listed once', () => {
  assert.equal(overridesSchema.safeParse([ok, ok]).success, false);
});

test('searchOverride finds a page by path and ignores the rest', () => {
  assert.equal(searchOverride([ok], '/vendors/alpha/')?.title, 'Alpha pricing');
  assert.equal(searchOverride([ok], '/vendors/beta/'), undefined);
});

test('every override in the data file points at an existing page', () => {
  const overrides = loadSearchOverrides();
  assert.ok(overrides.length <= 10, 'at most 10 pages a week');
  for (const { path } of overrides) {
    const m = path.match(/^\/(vendors|guides|compare)\/([a-z0-9-]+)\/$/);
    assert.ok(m, `${path} is a vendor, guide or compare page`);
    const [, kind, slug] = m;
    if (kind === 'vendors')
      assert.ok(existsSync(`src/content/vendors/${slug}.yaml`), path);
    if (kind === 'guides')
      assert.ok(existsSync(`src/content/guides/${slug}.md`), path);
    if (kind === 'compare') {
      const known = (s) => existsSync(`src/content/vendors/${s}.yaml`);
      const ok = [...slug.matchAll(/-vs-/g)].some(
        ({ index }) =>
          known(slug.slice(0, index)) && known(slug.slice(index + 4)),
      );
      assert.ok(ok, path);
    }
  }
});
