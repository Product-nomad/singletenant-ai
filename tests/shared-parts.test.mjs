// Pilot: what is dedicated and what is shared (data/shared-parts/<vendor>.yaml).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { vendorMarkdown } from '../src/lib/markdown.mjs';
import {
  evidenceCount,
  loadSharedParts,
  sharedPartsMarkdown,
} from '../src/lib/shared-parts.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';
import { PARTS, sharedPartsSchema } from '../src/schemas/shared-parts.mjs';

const raw = () =>
  parse(readFileSync('data/shared-parts/coreweave.yaml', 'utf8'));
const ok = (d) => sharedPartsSchema.safeParse(d).success;

test('the CoreWeave file is valid and covers all eight parts once, in order', () => {
  const d = sharedPartsSchema.parse(raw());
  assert.equal(PARTS.length, 8);
  assert.deepEqual(
    d.parts.map((p) => p.part),
    [...PARTS],
  );
});

test('an answer needs a quote from its source; "no evidence" needs the pages read and no quote', () => {
  const noQuote = raw();
  noQuote.parts[0].sources[0].quote = undefined;
  assert.equal(ok(noQuote), false);
  const quoted = raw();
  const gap = quoted.parts.find((p) => p.answer === 'no-evidence');
  gap.sources[0].quote = 'something';
  assert.equal(ok(quoted), false);
  const nowhere = raw();
  nowhere.parts.find((p) => p.answer === 'no-evidence').sources = [];
  assert.equal(ok(nowhere), false);
});

test('a missing part, an unknown answer and a marketing page are refused', () => {
  const missing = raw();
  missing.parts.pop();
  assert.equal(ok(missing), false);
  const odd = raw();
  odd.parts[0].answer = 'mostly-dedicated';
  assert.equal(ok(odd), false);
  const blog = raw();
  blog.parts[0].sources[0].url = 'https://www.coreweave.com/blog/isolation';
  assert.equal(ok(blog), false);
});

test('the section leaves the page once its check is more than 60 days old', () => {
  const { checked } = raw();
  const plus = (n) =>
    new Date(Date.parse(checked) + n * 86_400_000).toISOString().slice(0, 10);
  assert.ok(loadSharedParts(plus(0)).has('coreweave'));
  assert.ok(loadSharedParts(plus(60)).has('coreweave'));
  assert.equal(loadSharedParts(plus(61)).has('coreweave'), false);
  assert.throws(() => loadSharedParts(plus(-1)), /future/);
});

test('the markdown twin carries every answer, source and date, and says pilot', () => {
  const d = sharedPartsSchema.parse(raw());
  const v = readVendors('src/content/vendors').find(
    (x) => x.slug === 'coreweave',
  );
  const md = vendorMarkdown(v, { sharedParts: d });
  assert.ok(md.includes(sharedPartsMarkdown(d)));
  assert.match(md, /## What is dedicated and what is shared \(pilot\)/);
  for (const p of d.parts)
    for (const s of p.sources) assert.ok(md.includes(s.url), s.url);
  assert.ok(md.includes(d.checked));
  assert.doesNotMatch(vendorMarkdown(v), /pilot/i);
});

test('the built page and its twin show the same eight answers', (t) => {
  if (!existsSync('dist/vendors/coreweave/index.html')) return t.skip();
  const d = loadSharedParts().get('coreweave');
  if (!d) return t.skip();
  const html = readFileSync('dist/vendors/coreweave/index.html', 'utf8');
  if (!html.includes('id="shared-parts"')) return t.skip('dist is older');
  assert.equal(html.match(/data-answer="/g).length, 8);
  for (const p of d.parts)
    for (const s of p.sources) assert.ok(html.includes(`href="${s.url}"`));
});

test('evidenceCount counts only parts with an answer', () => {
  const d = sharedPartsSchema.parse(raw());
  assert.equal(
    evidenceCount(d),
    d.parts.filter((p) => p.answer !== 'no-evidence').length,
  );
});
