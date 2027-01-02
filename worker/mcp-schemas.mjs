// Input and output schemas of the five MCP tools. Input errors name the bad value and list the valid options, and an
// argument a tool doesn't know is an error: ignoring a misspelt filter would return every vendor as if it matched.
// Output objects are open, like /data/vendors.schema.json, so fields can be added without breaking a client.
import { z } from 'zod';
import { CATEGORIES, CERT_SCOPES, CERTS, EVIDENCE_LEVELS, ISOLATION_LEVELS } from '../src/schemas/enums.mjs';
import { CATEGORY_MEANINGS } from '../src/lib/labels.mjs';
import { DATA_REGIONS } from '../src/lib/shortlist.mjs';
import { AREAS, BLOCS, COUNTRIES, jurisdictionName } from '../src/schemas/jurisdictions.mjs';
import { FILTERS, LIST_VENDORS_TIP, quote } from './mcp-tools.mjs';

/**
 * The schema as tools/list publishes it, without two things that mean the same when left out and that clients built on
 * SDK v1 can't read: the $schema line (2020-12 is MCP's default; some can't compile a schema that names it) and
 * "additionalProperties": {} (1.22 wants a boolean and refuses the whole tool list).
 */
const published = (schema) => {
  const { jsonSchema, ...standard } = schema['~standard'];
  const isAny = (v) => v && typeof v === 'object' && Object.keys(v).length === 0;
  const plain = (io) => (options) =>
    JSON.parse(JSON.stringify(jsonSchema[io](options), (k, v) => (k === '$schema' || (k === 'additionalProperties' && isAny(v)) ? undefined : v)));
  return { '~standard': { ...standard, jsonSchema: { input: plain('input'), output: plain('output') } } };
};

const JURISDICTIONS = [...Object.keys(COUNTRIES), ...Object.keys(BLOCS)];
const REGIONS = [...JURISDICTIONS, ...Object.keys(AREAS)];
const named = (code) => `${code} (${jurisdictionName(code)})`;

const option = (name, values, show = String) =>
  z.enum(values, { error: (i) => `${quote(i.input)} is not a valid ${name}. Valid options: ${values.map(show).join(', ')}` });

/** An object that refuses arguments it doesn't have, naming the ones it does. */
const args = (shape) =>
  z.strictObject(shape, {
    error: (i) =>
      i.code === 'unrecognized_keys'
        ? `unknown argument ${i.keys.slice(0, 5).map(quote).join(', ')}. Valid arguments: ${Object.keys(shape).join(', ')}`
        : undefined,
  });

const slug = (name) =>
  z
    .string({ error: (i) => (i.input === undefined ? `${name} is required: a vendor slug such as "civo". ${LIST_VENDORS_TIP}` : `${name} must be a vendor slug such as "civo". ${LIST_VENDORS_TIP}`) })
    .min(1)
    .max(80);

export const searchInput = args({
  category: option('category', CATEGORIES).optional().describe(`How the service is delivered. Codes, not descriptions: ${CATEGORIES.map((c) => `${c} = ${CATEGORY_MEANINGS[c]}`).join('; ')}`),
  isolation: option('isolation level', ISOLATION_LEVELS).optional().describe('Most isolated option documented (exact level)'),
  region: option('region', REGIONS, named)
    .optional()
    .describe(`Documented capacity in this region: ${REGIONS.map(named).join(', ')}`),
  parent_jurisdiction: option('parent jurisdiction', JURISDICTIONS, named)
    .optional()
    .describe(`Where the parent company is incorporated: ${JURISDICTIONS.map(named).join(', ')}`),
  certification: option('certification', CERTS).optional().describe('Certification or agreement the vendor holds'),
  evidence_level: option('evidence level', EVIDENCE_LEVELS)
    .optional()
    .describe('Minimum evidence level (contractual > stated) for the certification if one is given, else for data residency'),
});

export const vendorInput = args({ slug: slug('slug').describe('Vendor slug, e.g. civo, azure-openai-ptu') });

const TWO_TO_FOUR = 'slugs must be a list of 2 to 4 different vendor slugs, e.g. ["civo", "modal"]';
export const compareInput = args({
  slugs: z.array(slug('each entry'), { error: TWO_TO_FOUR }).min(2, TWO_TO_FOUR).max(4, TWO_TO_FOUR).describe('2 to 4 vendor slugs'),
});

export const changesInput = args({
  since: z.iso
    .date({
      error: (i) => (i.input === undefined ? 'since is required: a date as YYYY-MM-DD' : `${quote(i.input)} is not a valid date. Use YYYY-MM-DD, e.g. 2026-12-01`),
    })
    .describe('YYYY-MM-DD'),
  vendor: slug('vendor').optional().describe('Only this vendor (slug)'),
  limit: z
    .int({ error: 'limit must be a whole number from 1 to 500' })
    .min(1, 'limit must be a whole number from 1 to 500')
    .max(500, 'limit must be a whole number from 1 to 500')
    .optional()
    .describe('Most rows to return (default 100)'),
});

const yes = (what) => z.boolean({ error: `${what} must be true or false` }).optional();
export const shortlistInput = args({
  data_region: option('data region', DATA_REGIONS, named)
    .optional()
    .describe(`Where data must be processed and kept: ${DATA_REGIONS.map(named).join(', ')}`),
  dedicated_hardware: yes('dedicated_hardware').describe('Hardware reserved for one customer, not only reserved throughput'),
  certifications: z
    .array(option('certification', CERTS), { error: `certifications must be a list. Valid options: ${CERTS.join(', ')}` })
    .max(CERTS.length)
    .optional()
    .describe('Every certification or agreement needed'),
  parent_jurisdiction: option('parent jurisdiction', JURISDICTIONS, named).optional().describe('The parent company must be incorporated here'),
  avoid_parent_jurisdiction: option('parent jurisdiction', JURISDICTIONS, named)
    .optional()
    .describe('The parent company must not be incorporated here, e.g. US'),
  contract_evidence_only: yes('contract_evidence_only').describe(
    'Count data residency and certifications only where a contract, certificate or audit report shows them',
  ),
  published_prices: yes('published_prices').describe('Prices must be published'),
});

// ---------- outputs ----------
const open = (shape) => z.object(shape).loose();
const date = z.string().describe('YYYY-MM-DD');
const VALUE = z.union([z.string(), z.boolean(), z.array(z.string())]);

const fact = open({
  field: z.string(),
  value: VALUE.describe('"unknown" means not confirmed from a primary source, never "no"'),
  known: z.boolean(),
  being_rechecked: z.boolean().optional().describe('Our last check is 60 days old or more, so the answer is left out until we check it: a gap of ours'),
  evidence_level: z.string().describe('contractual, stated, unknown, or a note that this fact is not graded'),
  source_url: z.string().nullable().describe('Primary source; null when the fact is unknown'),
  checked: date.nullable().describe('Date the source was read; null when the fact is unknown'),
  profile_url: z.string().describe('The page to cite'),
  scope: z.enum(CERT_SCOPES).optional().describe('Certifications only: what the certification covers, as its source says'),
  scope_note: z.string().optional(),
  condition: z.string().optional().describe('A condition the source attaches'),
});
const head = { slug: z.string(), name: z.string(), profile_url: z.string(), last_verified: date };
const found = { ...head, facts: z.array(fact.extend({ filter: z.enum(FILTERS) })).describe('The facts the filters were decided on') };

export const searchOutput = published(
  open({
    filters: z.partialRecord(z.enum(FILTERS), z.string()).describe('The filters applied'),
    order: z.string(),
    scope_note: z.string().optional(),
    matches: z.array(open(found)).describe('Vendors that meet every filter'),
    service_or_company_matches: z
      .array(open(found))
      .describe('Certification filter only: the source names the parent service or whole company, not the product'),
    unknown: z
      .array(open({ ...found, unknown_for: z.array(z.enum(FILTERS)) }))
      .describe('Vendors with an unconfirmed fact for at least one filter: neither a match nor a non-match'),
    non_matches: z.int().describe('How many vendors have a known fact that fails a filter'),
    total_vendors: z.int(),
  }),
);

const finding = open({
  requirement: z.string(),
  status: z.enum(['met', 'unconfirmed', 'not_met']).describe('unconfirmed means not confirmed from a public source, never "no"'),
  finding: z.string(),
  evidence: z.array(
    open({
      evidence_level: z.string().describe('contractual, stated, unknown, or not graded'),
      source_url: z.string().nullable(),
      checked: date.nullable(),
      scope: z.enum(CERT_SCOPES).optional(),
      scope_note: z.string().optional(),
      condition: z.string().optional(),
    }),
  ),
  question: z.string().describe('What to ask the vendor about this requirement'),
});
const listed = open({ ...head, findings: z.array(finding), questions: z.array(z.string()) });

export const shortlistOutput = published(
  open({
    created: date.describe('The day this shortlist was made; facts and evidence change'),
    data_version: z.string(),
    requirements: z.array(z.string()),
    order: z.string(),
    unknown_note: z.string(),
    evidence_for_every_requirement: z.array(listed),
    something_unconfirmed: z.array(listed).describe('At least one requirement could not be confirmed: ask the vendor, not a no'),
    documented_fact_does_not_match: z.array(open({ ...head, reasons: z.array(z.string()) })),
    total_vendors: z.int(),
    page: z.string().describe('The same tool as a page a person can print'),
  }),
);

export const vendorOutput = published(
  open({
    ...head,
    vendor_url: z.string(),
    markdown_url: z.string(),
    note: z.string().nullable(),
    facts: z.array(fact),
    unknown_facts: z.array(z.string()).describe('Fields that could not be confirmed'),
    sources: z.array(open({ field: z.string(), url: z.string(), verified: date })),
  }),
);

export const compareOutput = published(
  open({
    order: z.string(),
    vendors: z.array(open(head)),
    facts: z.array(open({ field: z.string(), by_vendor: z.record(z.string(), fact).describe('Keyed by vendor slug') })),
  }),
);

export const changesOutput = published(
  open({
    since: date,
    vendor: z.string().nullable(),
    count: z.int().describe('Rows that match'),
    returned: z.int().describe('Rows in this result, after limit'),
    changes: z.array(
      open({
        id: z.string(),
        date,
        type: z.string().describe('added, updated, corrected or removed'),
        vendor: z.string().nullable(),
        field: z.string().nullable().describe('null when the whole vendor was added or removed'),
        old: z.unknown().describe('Value before; null if it could not be recovered'),
        new: z.unknown().describe('Value after; null if it could not be recovered'),
        source_url: z.string().nullable(),
        reason: z.string().nullable(),
        cause: z
          .string()
          .nullable()
          .optional()
          .describe("vendor: the vendor's own evidence changed; record: we corrected or added to our own record; null: not known"),
        profile_url: z.string().nullable(),
      }),
    ),
    feed: z.string(),
  }),
);
