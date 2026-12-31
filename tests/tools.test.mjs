// The three buyer tools (Simon, 30 Dec 2026): easy to find, described truthfully to search engines, and which comparison
// pages Google may list.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { comparePath, pairIsIndexable } from '../src/lib/compare.mjs';
import {
  ALREADY_OUT,
  KEPT_OUT,
  NO_VIEWS,
  REVIEWED,
} from '../src/lib/compare-search.mjs';
import {
  organization,
  SAME_AS,
  sharedPartsSchema,
  toolSchema,
} from '../src/lib/schema.mjs';
import { TOOLS } from '../src/lib/tools.mjs';

const vendors = readdirSync('src/content/vendors').map((f) =>
  parse(readFileSync(`src/content/vendors/${f}`, 'utf8')),
);
const bySlug = new Map(vendors.map((v) => [v.slug, v]));

test('the homepage and llms.txt lead with the three tools', () => {
  assert.deepEqual(
    TOOLS.map((t) => t.path),
    ['/shortlist/', '/check-claim/', '/dedicated-or-shared/'],
  );
  const home = readFileSync('src/pages/index.astro', 'utf8');
  assert.ok(home.indexOf('TOOLS.map') < home.indexOf('<VendorMatrix'));
  const llms = readFileSync('src/llms-base.txt', 'utf8');
  for (const { path } of TOOLS) {
    const at = llms.indexOf(`https://singletenant.ai${path})`);
    assert.ok(at > 0 && at < llms.indexOf('## Data'), path);
  }
});

test('the organisation points to the repo and the MCP registry only', () => {
  assert.deepEqual(organization().sameAs, SAME_AS);
  assert.deepEqual(
    SAME_AS.map((u) => new URL(u).hostname),
    ['github.com', 'registry.modelcontextprotocol.io'],
  );
  assert.equal(organization().founder.sameAs, undefined);
});

test('structured data claims no price, rating or review, and no fresher date than the table', () => {
  const tool = toolSchema({ path: '/x/', name: 'X', description: 'Y' });
  const shared = sharedPartsSchema({
    path: '/dedicated-or-shared/',
    name: 'N',
    description: 'D',
    parts: ['GPU'],
    rows: [
      { vendor: 'a', name: 'A', checked: '2026-12-30' },
      { vendor: 'b', name: 'B', checked: '2026-12-01' },
    ],
  });
  assert.doesNotMatch(
    JSON.stringify([tool, shared]),
    /"(offers|aggregateRating|review)"|DataDownload/,
  );
  assert.equal(tool['@graph'][0].isAccessibleForFree, true);
  assert.equal(shared['@graph'][0].dateModified, '2026-12-01');
  assert.equal(shared['@graph'][1].numberOfItems, 2);
});

test('every pair kept out of search is a real, canonical pair of reviewed vendors, listed once', () => {
  assert.equal(KEPT_OUT.size, NO_VIEWS.length + ALREADY_OUT.length);
  for (const pair of KEPT_OUT) {
    const [a, b] = pair.split('-vs-');
    assert.ok(REVIEWED.has(a) && REVIEWED.has(b), pair);
    assert.equal(comparePath(a, b), `/compare/${pair}/`);
    assert.equal(pairIsIndexable(bySlug.get(a), bySlug.get(b)), false, pair);
  }
});

test('a corrected fact no longer moves a reviewed page in or out of search', () => {
  const [a, b] = ['aws-bedrock-provisioned', 'runpod'].map((s) =>
    bySlug.get(s),
  );
  const alike = { ...a, slug: b.slug, name: b.name };
  assert.equal(pairIsIndexable(a, b), true);
  assert.equal(pairIsIndexable(a, alike), true);
});

test('a pair with a new vendor still goes by the score', () => {
  const a = bySlug.get('runpod');
  assert.equal(pairIsIndexable(a, { ...a, slug: 'new-vendor' }), false);
});
