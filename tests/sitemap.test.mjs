// Sitemap lastmod (reposition 2026-10): every vendor, compare and article URL
// gets a data-backed date, never a build timestamp.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { sitemapExclude, sitemapLastmod } from '../src/lib/sitemap.mjs';

const lastmod = sitemapLastmod(process.cwd());
const vendorCount = readdirSync('src/content/vendors').filter((f) =>
  f.endsWith('.yaml'),
).length;

test('every vendor and compare URL has a lastmod', () => {
  const urls = [...lastmod.keys()];
  assert.equal(
    urls.filter((u) => /\/vendors\/[^/]+\/$/.test(u)).length,
    vendorCount,
  );
  assert.equal(
    urls.filter((u) => u.includes('/compare/')).length,
    (vendorCount * (vendorCount - 1)) / 2,
  );
});

test('lastmod values are ISO days', () => {
  for (const [url, date] of lastmod) {
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/, url);
  }
});

test('noindex compare pairs are excluded from the sitemap', () => {
  const exclude = sitemapExclude(process.cwd());
  assert.ok(exclude.size > 0);
  for (const url of exclude)
    assert.match(
      url,
      /\/(compare\/[^/]+-vs-[^/]+|guides\/[^/]+|glossary|brief|corrections\/reports)\/$/,
    );
});

test('the open dataset and the guides hub carry a lastmod', () => {
  const site = 'https://singletenant.ai';
  const vendorDates = [...lastmod]
    .filter(([u]) => /\/vendors\/[^/]+\/$/.test(u))
    .map(([, d]) => d)
    .sort();
  assert.equal(lastmod.get(`${site}/data/`), vendorDates.at(-1));
  const guideDates = [...lastmod]
    .filter(([u]) => /\/guides\/[^/]+\/$/.test(u))
    .map(([, d]) => d)
    .sort();
  assert.equal(lastmod.get(`${site}/guides/`), guideDates.at(-1));
});
