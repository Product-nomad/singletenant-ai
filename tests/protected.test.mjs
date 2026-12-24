// Protected pages (Simon, 20 Dec 2026): cornerstone pages, anything linked from the homepage or the nav, and the
// pages in data/protected-pages.yaml are never merged, retired or redirected by the retrofit desk.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  contentFile,
  linkedContentPaths,
  protectedPages,
} from '../src/lib/protected.mjs';

const explicit = parse(readFileSync('data/protected-pages.yaml', 'utf8'));
const html = `<header><nav><a href="/guides/">Guides</a><a href="/blog/">Analysis</a></nav></header>
<a class="intent-chip" href="/blog/what-is-single-tenant-llm-hosting/">What is it</a>
<a href="/blog/uk-buyer-position/" class="no-underline">UK</a>
<a href="https://singletenant.ai/guides/fca-regulated-firms/">FCA</a>
<a href="/vendors/civo/">Civo</a>`;

test('the core-term explainer is on the explicit list', () => {
  assert.ok(
    explicit.some((p) => p.path === '/blog/what-is-single-tenant-llm-hosting/'),
  );
});

test('every article or guide linked from the homepage or nav is protected; hubs and vendor pages are not content', () => {
  assert.deepEqual(linkedContentPaths(html), [
    '/blog/uk-buyer-position/',
    '/blog/what-is-single-tenant-llm-hosting/',
    '/guides/fca-regulated-firms/',
  ]);
  const p = protectedPages(explicit, html);
  assert.ok(p.includes('/blog/uk-buyer-position/'));
  assert.ok(p.includes('/blog/what-is-single-tenant-llm-hosting/'));
});

test('a page not linked and not listed is not protected', () => {
  assert.equal(
    protectedPages(explicit, html).includes('/blog/why-not-verified/'),
    false,
  );
});

test('explicit entries name real content files and give a reason', () => {
  for (const p of explicit) {
    assert.ok(p.reason, p.path);
    const f = contentFile(p.path);
    assert.ok(f && existsSync(f), `${p.path} -> ${f}`);
  }
});

test('no redirect ever retires a protected page', () => {
  const rows = existsSync('data/redirects.yaml')
    ? (parse(readFileSync('data/redirects.yaml', 'utf8')) ?? [])
    : [];
  const listed = new Set(explicit.map((p) => p.path));
  for (const r of rows) assert.equal(listed.has(r.from), false, r.from);
});
