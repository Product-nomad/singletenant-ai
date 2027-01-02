// Vendor schema v2: the single source of truth for vendor data validation
// (SPEC_singletenant_v2.md §5). Lives in plain ESM so both Astro's content
// config and the node --test suite import the same object.
//
// Integrity gate: every populated fact carries an evidence_url and a verified
// date; 'unknown' is the only value allowed without evidence. The UI renders
// 'unknown' as "Not verified", never as an unsourced claim.
import { z } from 'astro/zod';
import {
  CATEGORIES,
  CERT_SCOPES,
  CERTS,
  EVIDENCE_LEVELS,
  ISOLATION_LEVELS,
} from './enums.mjs';

export { CATEGORIES, CERT_SCOPES, CERTS, EVIDENCE_LEVELS, ISOLATION_LEVELS };

import { isAiGeneratedHost, isMarketingPage } from '../lib/source-kind.mjs';
import {
  covers,
  isCountry,
  isJurisdiction,
  isRegionCode,
} from './jurisdictions.mjs';

// Any page cited as a source. A page that says it is AI-generated can't be one (Simon, 28 Dec 2026).
export const sourceUrl = z
  .string()
  .url()
  .refine((u) => !isAiGeneratedHost(u), {
    message: "a page whose content is AI-generated can't be a source",
  });
const evidenceUrl = sourceUrl;

// Category is functional only: how the single-tenant service is delivered.
// Geography lives in sovereignty.parent_jurisdiction, sovereign_for and
// regions, never in the category.

// Region codes come from the jurisdiction vocabulary in jurisdictions.mjs:
// ISO 3166-1 alpha-2 countries, blocs (EU = EU/EEA) and areas (APAC,
// GLOBAL). A code missing from that map fails validation.
const regionCode = z
  .string()
  .refine(isRegionCode, 'region code not in src/schemas/jurisdictions.mjs');
const jurisdictionCode = z
  .string()
  .refine(isJurisdiction, 'jurisdiction not in src/schemas/jurisdictions.mjs');

// Evidence levels, one rule for every certification and residency fact
// (documented on /methodology/#evidence-levels):
//   contractual  in the vendor's DPA, terms or service agreement, or a
//                certification traceable to a certificate, audit report or
//                certifying body
//   stated       the vendor's own product, docs or trust pages; not binding
// Anything weaker ("aligns with", "designed to") or not found is 'unknown'
// (rendered "Not verified"): a cert is then omitted, residency is 'unknown'.

// Isolation levels (/editorial-policy/#what-qualifies), least to most
// isolated. Two sit below the first level, with no hardware named: with
// provisioned-throughput you buy a level of throughput, and the vendor doesn't
// say anything is held for you (Amazon Bedrock); with reserved-throughput it
// says capacity is. A profile records the most isolated level the vendor documents.

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'verified must be YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(s)), 'verified must be a real date');

// A deadline or effective date in the text, so the verification desk can re-check it within 7 days of the date
// (Simon, 20 Dec 2026). Shared by the guide and article schemas.
export const datedFactsSchema = z
  .array(
    z
      .object({
        date: z
          .string()
          .regex(/^\d{4}-\d{2}(?:-\d{2})?$/, 'YYYY-MM-DD, or YYYY-MM'),
        as_of: isoDate,
        source: sourceUrl,
        quote: z.string().min(1).describe('Verbatim from the source'),
      })
      .strict(),
  )
  .default([])
  .describe('Dated facts the verification desk re-checks near their date');

// A price in the text, in the source's own words, so the daily fact check can look for it again (Simon, 1 Jan 2027).
// `gives` lists the amounts worked out from it.
export const pricesSchema = z
  .array(
    z
      .object({
        as_of: isoDate,
        source: sourceUrl,
        quote: z
          .string()
          .min(20)
          .regex(/[$£€]\s?\d/, 'the quote must show the price')
          .describe('Verbatim from the source'),
        gives: z.array(z.string().regex(/^[$£€]\d/)).default([]),
      })
      .strict(),
  )
  .default([])
  .describe('Published prices the daily fact check looks for again');

// A published figure that isn't a price but that a sum on the page rests on, such as what one unit carries (Simon, 1 Jan 2027).
// Looked for again like a price.
export const figuresSchema = z
  .array(
    z
      .object({
        name: z.string().min(1),
        value: z.number(),
        as_of: isoDate,
        source: sourceUrl,
        quote: z.string().min(20).describe('Verbatim from the source'),
      })
      .strict()
      .refine(
        (f) =>
          f.value === 0 ||
          (f.quote.replace(/,/g, '').match(/\d+(?:\.\d+)?/g) ?? []).some(
            (n) => Number(n) === f.value,
          ),
        'the quote must show the value',
      ),
  )
  .default([])
  .describe('Published figures the daily fact check looks for again');

export const maxWords = (limit, label) =>
  z
    .string()
    .min(1)
    .refine(
      (s) => s.trim().split(/\s+/).length <= limit,
      `${label} must be ${limit} words or fewer`,
    );

export const complianceEntrySchema = z
  .object({
    cert: z.enum(CERTS),
    level: z.enum(EVIDENCE_LEVELS),
    scope: z
      .enum(CERT_SCOPES)
      .describe(
        'What the certification covers, as the source says: product, service (parent service), company, or unclear',
      ),
    scope_note: maxWords(45, 'scope_note')
      .optional()
      .describe(
        'Why the scope is what it is, quoting the source; required when scope is unclear',
      ),
    evidence_url: evidenceUrl,
    verified: isoDate,
    condition: maxWords(12, 'condition')
      .optional()
      .describe(
        "A condition the source attaches, worded to follow the claim, e.g. 'with an Enterprise Hub subscription'",
      ),
  })
  .strict()
  .refine((c) => c.scope !== 'unclear' || c.scope_note, {
    message: 'an unclear scope needs a scope_note quoting the source',
    path: ['scope_note'],
  })
  .refine((c) => !isMarketingPage(c.evidence_url), {
    message:
      "a home page, blog, article, press or sales page can't be the evidence for a certificate or contract: use terms, documentation or the trust centre",
    path: ['evidence_url'],
  });

// A fact block is either fully unknown (no evidence allowed) or populated
// (evidence_url + verified both required).
const evidenceInvariant = (isPopulated) => (val, ctx) => {
  if (isPopulated(val)) {
    if (!val.evidence_url) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['evidence_url'],
        message: 'populated facts require an evidence_url',
      });
    }
    if (!val.verified) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['verified'],
        message: 'populated facts require a verified date',
      });
    }
  } else if (val.evidence_url) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['evidence_url'],
      message: "'unknown' facts must not carry an evidence_url",
    });
  }
};

export const pricingSchema = z
  .object({
    model: z.string().min(1).describe("e.g. per-GPU-hour, or 'unknown'"),
    public: z.union([z.boolean(), z.literal('unknown')]).default('unknown'),
    evidence_url: evidenceUrl.optional(),
    verified: isoDate.optional(),
  })
  .strict()
  .superRefine(
    evidenceInvariant((v) => v.model !== 'unknown' || v.public !== 'unknown'),
  );

export const sovereigntySchema = z
  .object({
    data_residency_guarantee: z
      .enum([...EVIDENCE_LEVELS, 'unknown'])
      .default('unknown')
      .describe('Evidence level for keeping data in a customer-chosen region'),
    parent_jurisdiction: z
      .string()
      .refine(
        (s) => s === 'unknown' || isCountry(s),
        "parent_jurisdiction must be an ISO 3166-1 alpha-2 code in src/schemas/jurisdictions.mjs, or 'unknown'",
      )
      .default('unknown')
      .describe("ISO 3166-1 alpha-2 code of the parent company, or 'unknown'"),
    evidence_url: evidenceUrl.optional(),
    verified: isoDate.optional(),
  })
  .strict()
  .superRefine(
    evidenceInvariant(
      (v) =>
        v.data_residency_guarantee !== 'unknown' ||
        v.parent_jurisdiction !== 'unknown',
    ),
  )
  .refine(
    (v) =>
      v.data_residency_guarantee === 'unknown' ||
      !isMarketingPage(v.evidence_url),
    {
      message:
        "a home page, blog, article, press or sales page can't prove where data is kept",
      path: ['evidence_url'],
    },
  );

export const isolationSchema = z
  .object({
    level: z
      .enum([...ISOLATION_LEVELS, 'unknown'])
      .describe('Most isolated level the vendor documents'),
    evidence_url: evidenceUrl.optional(),
    verified: isoDate.optional(),
  })
  .strict()
  .superRefine(evidenceInvariant((v) => v.level !== 'unknown'));

// Every fact block that carries its own evidence, flattened. Used by the
// profile-level invariants below and by callers that need per-fact dates.
export const factBlocks = (data) => [
  ...(data.compliance ?? []),
  data.pricing ?? {},
  data.sovereignty ?? {},
  data.isolation ?? {},
];

// Per-field provenance. Every claim-bearing field names the primary source(s)
// that support it and the date each was last checked, so a profile can show
// exactly which fields were confirmed when. Field keys:
//   category, tagline, deployment_models, regions, pricing, notes,
//   compliance.<CERT>, sovereignty.data_residency_guarantee,
//   sovereignty.parent_jurisdiction, sovereign_for.<CODE>, isolation
export const SOURCE_FIELDS = [
  'category',
  'tagline',
  'deployment_models',
  'regions',
  'pricing',
  'notes',
  'renamed',
  'isolation',
  'sovereignty.data_residency_guarantee',
  'sovereignty.parent_jurisdiction',
  ...CERTS.map((c) => `compliance.${c}`),
];

// sovereign_for.<CODE>: one source key per jurisdiction claimed.
const sovereignForField = z
  .string()
  .regex(/^sovereign_for\.[A-Z]+$/)
  .refine(
    (s) => isJurisdiction(s.slice('sovereign_for.'.length)),
    'sovereign_for jurisdiction not in src/schemas/jurisdictions.mjs',
  );

export const sourceEntrySchema = z
  .object({
    field: z.union([z.enum(SOURCE_FIELDS), sovereignForField]),
    url: evidenceUrl,
    verified: isoDate,
  })
  .strict();

// The fields a vendor record actually claims something about. 'unknown' and
// empty values claim nothing, so they need no source.
export const claimedFields = (data) => {
  const fields = ['category', 'tagline'];
  if (data.deployment_models?.length) fields.push('deployment_models');
  if (data.regions?.length) fields.push('regions');
  if (data.notes) fields.push('notes');
  if (data.renamed) fields.push('renamed');
  if (data.isolation && data.isolation.level !== 'unknown') {
    fields.push('isolation');
  }
  for (const c of data.compliance ?? []) fields.push(`compliance.${c.cert}`);
  for (const j of data.sovereign_for ?? []) fields.push(`sovereign_for.${j}`);
  const pricing = data.pricing ?? {};
  if (pricing.model !== 'unknown' || pricing.public !== 'unknown') {
    fields.push('pricing');
  }
  const sovereignty = data.sovereignty ?? {};
  for (const key of ['data_residency_guarantee', 'parent_jurisdiction']) {
    if (sovereignty[key] !== 'unknown') {
      fields.push(`sovereignty.${key}`);
    }
  }
  return fields;
};

// The source fields a fact block's own evidence_url may be filed under.
const factFields = (data) => [
  ...(data.compliance ?? []).map((c) => [c, [`compliance.${c.cert}`]]),
  [data.pricing ?? {}, ['pricing']],
  [
    data.sovereignty ?? {},
    ['sovereignty.data_residency_guarantee', 'sovereignty.parent_jurisdiction'],
  ],
  [data.isolation ?? {}, ['isolation']],
];

// A profile's last_verified (/methodology/#last-verified): the oldest check
// date among its current facts, so one stale field holds the whole profile
// back. Fact blocks carry the same dates as their sources (checked below).
export const oldestCheck = (data) =>
  [
    ...(data.sources ?? []).map((s) => s.verified),
    ...factBlocks(data).map((f) => f.verified),
  ]
    .filter(Boolean)
    .sort()[0];

export const vendorSchema = z
  .object({
    slug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be kebab-case')
      .refine(
        (s) => !s.includes('-vs-'),
        "slug must not contain '-vs-', it breaks /compare/[a]-vs-[b] routing",
      ),
    name: z.string().min(1),
    short_name: z
      .string()
      .min(1)
      .max(32)
      .optional()
      .describe('Name for search titles; display only, not a claim'),
    renamed: z
      .object({
        from: z.string().min(1),
        to: z.string().min(1),
        between: z.string().min(1).optional(),
      })
      .strict()
      .optional()
      .describe(
        'Product renamed by the vendor; displayed "from (now to)". between: a name it carried in between, kept visible because buyers still search for it',
      ),
    url: evidenceUrl.describe('Vendor homepage'),
    category: z.enum(CATEGORIES),
    tagline: maxWords(12, 'tagline').describe('Factual, no hype'),
    last_verified: isoDate
      .optional()
      .describe(
        'Derived at build: the oldest check date among the facts. Not hand-kept; if given, it must match',
      ),
    sources: z
      .array(sourceEntrySchema)
      .min(1)
      .describe('Per-field primary sources, each with the date it was checked'),
    deployment_models: z.array(z.string().min(1)).default([]),
    regions: z
      .array(regionCode)
      .default([])
      .describe('Where compute can run: country, bloc or area codes'),
    compliance: z.array(complianceEntrySchema).default([]),
    pricing: pricingSchema,
    sovereignty: sovereigntySchema,
    isolation: isolationSchema,
    sovereign_for: z
      .array(jurisdictionCode)
      .default([])
      .describe(
        'Jurisdictions the vendor is sovereign for; evidence rule on /methodology/#sovereign-for',
      ),
    notes: maxWords(60, 'notes')
      .optional()
      .describe('Analyst note; no adjectives without evidence'),
    affiliate_url: evidenceUrl
      .optional()
      .describe('Renders only once /disclosure/ exists'),
    featured: z.boolean().default(false),
  })
  .strict()
  .superRefine((val, ctx) => {
    const issue = (path, message) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

    const seen = new Set();
    for (const s of val.sources) {
      const key = `${s.field} ${s.url}`;
      if (seen.has(key)) issue(['sources'], `sources repeats ${key}`);
      seen.add(key);
    }

    // Every claim has a source, and no source points at a field the record
    // does not claim (catches a cert or region removed without its source).
    const claimed = claimedFields(val);
    const sourced = new Set(val.sources.map((s) => s.field));
    for (const f of claimed) {
      if (!sourced.has(f)) issue(['sources'], `no source for field ${f}`);
    }
    for (const f of sourced) {
      if (!claimed.includes(f)) {
        issue(['sources'], `source for ${f}, which the record does not claim`);
      }
    }

    // A fact's rendered evidence link must be one of its field's sources. When
    // that page supports several of its fields, the fact shows the oldest date,
    // as the verification desk writes it (src/lib/verify-desk.mjs).
    for (const [fact, fields] of factFields(val)) {
      if (!fact.evidence_url) continue;
      const oldest = val.sources
        .filter((s) => fields.includes(s.field) && s.url === fact.evidence_url)
        .map((s) => s.verified)
        .sort()[0];
      if (!oldest) {
        issue(['sources'], `no ${fields[0]} source for ${fact.evidence_url}`);
      } else if (oldest !== fact.verified) {
        issue(
          ['sources'],
          `${fact.evidence_url} is dated ${oldest} in sources but ${fact.verified} on the fact`,
        );
      }
    }

    // Sovereign for X is recorded only when the parent is in X (or a member
    // of bloc X), the vendor documents capacity in X and a residency
    // commitment exists. Each condition is a sourced fact elsewhere in the
    // record; the per-code source carries the vendor's own sovereignty claim.
    const parent = val.sovereignty.parent_jurisdiction;
    for (const j of val.sovereign_for) {
      if (!covers(j, parent)) {
        issue(['sovereign_for'], `${j}: parent ${parent} is not in ${j}`);
      }
      if (!val.regions.some((r) => r === j || covers(j, r))) {
        issue(['sovereign_for'], `${j}: no region in ${j}`);
      }
      if (val.sovereignty.data_residency_guarantee === 'unknown') {
        issue(['sovereign_for'], `${j}: data residency is not verified`);
      }
    }

    // Profile-level verification. last_verified is the headline "Last
    // verified" date on vendor and compare pages, so it is exactly the oldest
    // source date: one stale field holds the whole profile back.
    const oldest = oldestCheck(val);
    if (val.last_verified !== undefined && val.last_verified !== oldest) {
      issue(
        ['last_verified'],
        `last_verified ${val.last_verified} must equal the oldest source date ${oldest}`,
      );
    }
  })
  .transform((val) => ({ ...val, last_verified: oldestCheck(val) }));
