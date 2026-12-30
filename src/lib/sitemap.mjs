// Sitemap metadata, computed from the source data at config time (astro.config
// runs before content collections exist, so this reads the YAML/frontmatter
// directly, like scripts/gen-redirects.mjs).
//
// lastmod per URL:
//   vendor profile  newest of last_verified and every fact's verified date
//   compare pair    the same, across both vendors
//   article         updated, else pub_date
//   /, /vendors/, /changelog/   newest public changelog entry
//   /data/          newest vendor date (the dataset is the vendor data)
//   /dedicated-or-shared/   newest reading of a vendor's pages
//   /guides/        newest published guide date
//   brief, /brief/  pub_date; the hub takes the newest brief's
// Pages with no data-backed date get no lastmod rather than a build timestamp.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { briefSitemap } from './brief.mjs';
import { comparePath, pairIsIndexable } from './compare.mjs';
import { latestVerified } from './schema.mjs';

const SITE = 'https://singletenant.ai';

const yamlDir = (dir) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => parse(readFileSync(join(dir, f), 'utf8')));

// Frontmatter of every .md/.mdx file in a directory, keyed by file id.
const frontmatterDir = (dir) =>
  readdirSync(dir)
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => {
      const m = readFileSync(join(dir, f), 'utf8').match(
        /^---\n([\s\S]*?)\n---/,
      );
      return { id: f.replace(/\.mdx?$/, ''), data: m ? parse(m[1]) : {} };
    });

// Briefs, keyed by file id; none until the brief desk writes the first.
const briefsIn = (root) => {
  const dir = join(root, 'src/content/briefs');
  return existsSync(dir)
    ? frontmatterDir(dir).filter(({ id }) => /^\d{4}-\d{2}$/.test(id))
    : [];
};

const isoDay = (d) =>
  d instanceof Date ? d.toISOString().slice(0, 10) : String(d);

const newest = (...dates) => dates.filter(Boolean).sort().at(-1);

/**
 * Absolute URLs that render noindex and so must not be in the sitemap:
 * low-distinctiveness compare pairs (same rule as compare/[slug].astro), stub
 * guides, the glossary while none of its terms is published, and /brief/ while
 * it lists no brief.
 * @param {string} root project root
 * @returns {Set<string>}
 */
export const sitemapExclude = (root) => {
  // The status of correction reports: noindex, and filled in by the Worker.
  const exclude = new Set([`${SITE}/corrections/reports/`]);
  const vendors = yamlDir(join(root, 'src/content/vendors'));
  for (let i = 0; i < vendors.length; i++) {
    for (let j = i + 1; j < vendors.length; j++) {
      const [a, b] = [vendors[i], vendors[j]];
      if (!pairIsIndexable(a, b))
        exclude.add(`${SITE}${comparePath(a.slug, b.slug)}`);
    }
  }
  for (const { id, data } of frontmatterDir(join(root, 'src/content/guides'))) {
    if (data.status !== 'published') exclude.add(`${SITE}/guides/${id}/`);
  }
  const terms = parse(
    readFileSync(join(root, 'src/content/glossary.yaml'), 'utf8'),
  );
  if (!terms.some((t) => t.status === 'published')) {
    exclude.add(`${SITE}/glossary/`);
  }
  for (const url of briefSitemap(briefsIn(root), SITE).exclude)
    exclude.add(url);
  return exclude;
};

/**
 * @param {string} root project root
 * @returns {Map<string, string>} absolute URL -> YYYY-MM-DD
 */
export const sitemapLastmod = (root) => {
  const lastmod = new Map();
  const vendors = yamlDir(join(root, 'src/content/vendors')).sort((a, b) =>
    a.slug.localeCompare(b.slug),
  );
  const vendorDate = (v) => newest(v.last_verified, latestVerified(v));

  for (const v of vendors) {
    lastmod.set(`${SITE}/vendors/${v.slug}/`, vendorDate(v));
  }
  for (let i = 0; i < vendors.length; i++) {
    for (let j = i + 1; j < vendors.length; j++) {
      const [a, b] = [vendors[i], vendors[j]];
      lastmod.set(
        `${SITE}${comparePath(a.slug, b.slug)}`,
        newest(vendorDate(a), vendorDate(b)),
      );
    }
  }
  lastmod.set(`${SITE}/data/`, newest(...vendors.map(vendorDate)));
  const shared = existsSync(join(root, 'data/shared-parts'))
    ? yamlDir(join(root, 'data/shared-parts'))
    : [];
  if (shared.length)
    lastmod.set(
      `${SITE}/dedicated-or-shared/`,
      newest(
        ...shared.flatMap((d) => [
          d.checked,
          ...d.parts.map((p) => p.checked ?? d.checked),
        ]),
      ),
    );
  const guideDates = [];
  for (const { id, data } of frontmatterDir(join(root, 'src/content/guides'))) {
    if (data.status !== 'published') continue;
    const date = newest(
      isoDay(data.updated ?? data.pub_date),
      data.last_verified,
    );
    guideDates.push(date);
    lastmod.set(`${SITE}/guides/${id}/`, date);
  }
  if (guideDates.length) lastmod.set(`${SITE}/guides/`, newest(...guideDates));
  for (const { id, data } of frontmatterDir(
    join(root, 'src/content/articles'),
  )) {
    if (data.draft) continue;
    lastmod.set(`${SITE}/blog/${id}/`, isoDay(data.updated ?? data.pub_date));
  }
  for (const [url, date] of briefSitemap(briefsIn(root), SITE).lastmod) {
    lastmod.set(url, date);
  }
  const [latestChange] = parse(
    readFileSync(join(root, 'data/changelog.yaml'), 'utf8'),
  );
  for (const path of ['/', '/vendors/', '/changelog/']) {
    lastmod.set(`${SITE}${path}`, latestChange.date);
  }
  return lastmod;
};
