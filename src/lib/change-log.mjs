// Loads data/changes.yaml (the structured change log) and data/archive.yaml
// (Internet Archive copies of evidence pages) at build time.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { companiesSchema } from '../schemas/company.mjs';
import { blogNote, blogStatementsSchema } from './blog-statements.mjs';
import { reportsSchema } from './cert-reports.mjs';
import { changesSchema, settledCause } from './changes.mjs';

const read = (name) => {
  const file = join(process.cwd(), name);
  return existsSync(file) ? parse(readFileSync(file, 'utf8')) : null;
};

export const loadChanges = () =>
  changesSchema
    .parse(read('data/changes.yaml') ?? [])
    .map((r) => ({ ...r, cause: settledCause(r) }));

/** Certificates looked for on a vendor's site and not found (data/no-evidence.yaml). */
/** Answers two tries couldn't settle (data/unsettled.yaml, written by the daily check): shown as "Not verified". */
export const loadUnsettled = () => read('data/unsettled.yaml') ?? [];

/** Agreements named only on a vendor's own blog (data/blog-statements.yaml): shown, never counted as an answer. */
export const loadBlogStatements = () =>
  blogStatementsSchema.parse(read('data/blog-statements.yaml') ?? []);

/** Who a customer signs with and who owns that company, for every vendor (data/companies.yaml). */
export const loadCompanies = () =>
  companiesSchema.parse(read('data/companies.yaml') ?? []);

/** Where each certificate's report can be seen (data/cert-reports.yaml). */
export const loadReports = () =>
  reportsSchema.parse(read('data/cert-reports.yaml') ?? []);

/** What we looked for and couldn't confirm, each with the day its question opened. */
export const loadNoEvidence = () => [
  ...loadUnsettled().map((u) => ({
    vendor: u.vendor,
    field: u.field,
    cert: u.field.startsWith('compliance.') ? u.field.slice(11) : undefined,
    looked: u.since,
  })),
  ...(read('data/no-evidence.yaml') ?? []).map((l) => {
    const blog = loadBlogStatements().find(
      (b) => b.vendor === l.vendor && b.cert === l.cert,
    );
    return blog ? { ...l, note: blogNote(blog) } : l;
  }),
];

/** Pages we couldn't read (data/unread-pages.yaml): a gap of ours, never "Not stated". */
export const loadUnreadPages = () => read('data/unread-pages.yaml') ?? [];

/** url -> Internet Archive snapshot URL */
export const loadArchives = () =>
  new Map(
    Object.entries(read('data/archive.yaml') ?? {}).map(([url, a]) => [
      url,
      a.snapshot,
    ]),
  );
