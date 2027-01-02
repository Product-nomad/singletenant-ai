// The open dataset behind /data/: one record per vendor, built from the same
// YAML the site renders, so the CSV and JSON downloads can't drift from the
// pages. Every fact keeps its evidence URL and verified date.
import { CREDIT_TEXT } from './authorship.mjs';

const SITE = 'https://singletenant.ai';
export const DATA_LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';
export const ATTRIBUTION =
  'singletenant.ai vendor dataset (CC BY 4.0), https://singletenant.ai/data/';

/** @param {Map<string,string>} [archives] url -> Internet Archive snapshot */
export const datasetRecords = (vendors, archives = new Map()) =>
  vendors
    .map(({ data: v }) => ({
      slug: v.slug,
      name: v.name,
      ...(v.renamed && { renamed: v.renamed }),
      vendor_url: v.url,
      profile_url: `${SITE}/vendors/${v.slug}/`,
      category: v.category,
      isolation: {
        level: v.isolation?.level ?? 'unknown',
        evidence_url: v.isolation?.evidence_url ?? null,
        verified: v.isolation?.verified ?? null,
      },
      deployment_models: v.deployment_models ?? [],
      regions: v.regions ?? [],
      parent_jurisdiction: v.sovereignty?.parent_jurisdiction ?? 'unknown',
      ...(v.company && {
        company: {
          checked: v.company.checked,
          signs_with: v.company.signs_with,
          owner: v.company.owner,
          ...(v.company.looked && { looked: v.company.looked }),
          ...(v.company.note && { note: v.company.note }),
        },
      }),
      sovereign_for: v.sovereign_for ?? [],
      data_residency: {
        level: v.sovereignty?.data_residency_guarantee ?? 'unknown',
        evidence_url: v.sovereignty?.evidence_url ?? null,
        verified: v.sovereignty?.verified ?? null,
      },
      compliance: (v.compliance ?? []).map((c) => ({
        cert: c.cert,
        level: c.level,
        evidence_url: c.evidence_url,
        verified: c.verified,
        scope: c.scope,
        ...(c.scope_note && { scope_note: c.scope_note }),
        ...(c.condition && { condition: c.condition }),
        ...(c.report && { report: c.report }),
        ...(archives.has(c.evidence_url) && {
          archive_url: archives.get(c.evidence_url),
        }),
      })),
      ...(v.on_blog_only?.length && { on_blog_only: v.on_blog_only }),
      pricing: {
        model: v.pricing?.model ?? 'unknown',
        public: v.pricing?.public ?? 'unknown',
        evidence_url: v.pricing?.evidence_url ?? null,
        verified: v.pricing?.verified ?? null,
      },
      last_verified: v.last_verified,
      being_rechecked: v.being_rechecked ?? [],
      sources: (v.sources ?? []).map((s) =>
        archives.has(s.url) ? { ...s, archive_url: archives.get(s.url) } : s,
      ),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));

export const datasetJson = (records, version) => ({
  $schema: `${SITE}/data/vendors.schema.json`,
  name: 'Dedicated and single-tenant LLM hosting vendors',
  version,
  license: DATA_LICENSE_URL,
  attribution: ATTRIBUTION,
  credit: CREDIT_TEXT,
  documentation: `${SITE}/data/`,
  changelog: `${SITE}/changelog/`,
  changes: `${SITE}/data/changes.json`,
  notes:
    '"unknown" means the fact could not be confirmed from a primary source on the verified date; it is not a negative. If the field is in being_rechecked, our last check is 60 days old or more, so the answer is left out until it is checked.',
  vendors: records,
});

export const CSV_COLUMNS = [
  'slug',
  'name',
  'category',
  'isolation_level',
  'isolation_evidence_url',
  'isolation_verified',
  'deployment_models',
  'regions',
  'parent_jurisdiction',
  'sovereign_for',
  'data_residency_level',
  'data_residency_evidence_url',
  'data_residency_verified',
  'compliance',
  'compliance_contractual',
  'pricing_model',
  'pricing_public',
  'pricing_evidence_url',
  'pricing_verified',
  'last_verified',
  'profile_url',
  'vendor_url',
  // Added 24 Dec 2026, last so existing column positions don't move.
  'compliance_scope',
  'being_rechecked',
];

// RFC 4180 quoting, plus a leading apostrophe on cells a spreadsheet would
// run as a formula (=, +, @, tab, CR), so opening the file is always safe.
export const csvCell = (value) => {
  if (value === undefined || value === null) return '';
  let s = Array.isArray(value) ? value.join('; ') : String(value);
  if (/^[=+@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

export const toCsv = (records) => {
  const rows = records.map((r) => [
    r.slug,
    r.name,
    r.category,
    r.isolation.level,
    r.isolation.evidence_url,
    r.isolation.verified,
    r.deployment_models,
    r.regions,
    r.parent_jurisdiction,
    r.sovereign_for,
    r.data_residency.level,
    r.data_residency.evidence_url,
    r.data_residency.verified,
    r.compliance.map((c) => c.cert),
    r.compliance.filter((c) => c.level === 'contractual').map((c) => c.cert),
    r.pricing.model,
    r.pricing.public,
    r.pricing.evidence_url,
    r.pricing.verified,
    r.last_verified,
    r.profile_url,
    r.vendor_url,
    r.compliance.map((c) => `${c.cert}:${c.scope}`),
    r.being_rechecked.map((l) => l.field),
  ]);
  return `${[CSV_COLUMNS, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
};
