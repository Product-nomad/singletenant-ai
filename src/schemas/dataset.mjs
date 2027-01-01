// The published contract for /data/vendors.json, served as JSON Schema at
// /data/vendors.schema.json (generated from this file). Objects are open
// (additionalProperties allowed) so consumers keep working when fields are
// added; changes must be additive only, which tests/dataset-schema.test.mjs
// enforces against the frozen v1 snapshot in data/schema/.
import { z } from 'astro/zod';
import {
  CATEGORIES,
  CERT_SCOPES,
  CERTS,
  EVIDENCE_LEVELS,
  ISOLATION_LEVELS,
} from './vendor.mjs';

const SITE = 'https://singletenant.ai';
export const SCHEMA_URL = `${SITE}/data/vendors.schema.json`;
export const CHANGES_SCHEMA_URL = `${SITE}/data/changes.schema.json`;

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .describe('ISO date, YYYY-MM-DD');
const url = z.string().url();
const evidence = (level) =>
  z
    .object({
      level,
      evidence_url: url
        .nullable()
        .describe('Primary source; null when the fact is unknown'),
      verified: date
        .nullable()
        .describe('Date the source was read; null when the fact is unknown'),
    })
    .loose();

export const datasetVendorSchema = z
  .object({
    slug: z.string(),
    name: z.string(),
    renamed: z
      .object({
        from: z.string(),
        to: z.string(),
        between: z.string().optional(),
      })
      .loose()
      .optional(),
    vendor_url: url,
    profile_url: url,
    category: z.enum([...CATEGORIES, 'unknown']),
    isolation: evidence(z.enum([...ISOLATION_LEVELS, 'unknown'])),
    deployment_models: z.array(z.string()),
    regions: z
      .array(z.string())
      .describe('Country, bloc or area codes where compute can run'),
    parent_jurisdiction: z
      .string()
      .describe("ISO 3166-1 alpha-2 code, or 'unknown'"),
    sovereign_for: z.array(z.string()),
    data_residency: evidence(z.enum([...EVIDENCE_LEVELS, 'unknown'])),
    compliance: z.array(
      z
        .object({
          cert: z.enum(CERTS),
          level: z.enum(EVIDENCE_LEVELS),
          evidence_url: url,
          verified: date,
          scope: z
            .enum(CERT_SCOPES)
            .describe(
              'What the certification covers, as its source says: product (the product profiled is named), service (its parent service is named), company (the whole company or platform) or unclear (see scope_note). Separate from level, the strength of the evidence. https://singletenant.ai/methodology/#cert-scope',
            ),
          scope_note: z
            .string()
            .optional()
            .describe(
              'Why the scope is what it is, quoting the source; always present when scope is unclear',
            ),
          condition: z
            .string()
            .optional()
            .describe(
              'A condition the source attaches to the certification or agreement, e.g. "with an Enterprise Hub subscription"',
            ),
          archive_url: url
            .nullable()
            .optional()
            .describe(
              'Internet Archive copy of the evidence page, when one was saved',
            ),
        })
        .loose(),
    ),
    pricing: z
      .object({
        model: z.string(),
        public: z.union([z.boolean(), z.literal('unknown')]),
        evidence_url: url.nullable(),
        verified: date.nullable(),
      })
      .loose(),
    last_verified: date.describe(
      "The oldest check date among the record's current facts (/methodology/#last-verified)",
    ),
    being_rechecked: z
      .array(z.object({ field: z.string(), last_checked: date }).loose())
      .optional()
      .describe(
        "Answers left out because our last check is 60 days old or more: a gap of ours, not the vendor's",
      ),
    sources: z.array(
      z
        .object({
          field: z.string(),
          url,
          verified: date,
          archive_url: url
            .nullable()
            .optional()
            .describe(
              'Internet Archive copy of the source page, when one was saved',
            ),
        })
        .loose(),
    ),
  })
  .loose();

export const datasetSchema = z
  .object({
    $schema: url.optional(),
    name: z.string(),
    version: date.describe('Date of the latest data change'),
    license: url,
    attribution: z.string(),
    credit: z.string(),
    documentation: url,
    changelog: url,
    changes: url
      .optional()
      .describe('Structured field-level change log, /data/changes.json'),
    notes: z.string(),
    vendors: z.array(datasetVendorSchema),
  })
  .loose();

export const datasetJsonSchema = () => ({
  ...z.toJSONSchema(datasetSchema),
  $id: SCHEMA_URL,
  title: 'singletenant.ai vendor dataset',
  description:
    'Dedicated and single-tenant LLM hosting vendors. "unknown" means not confirmed from a primary source, not "no". CC BY 4.0.',
});
