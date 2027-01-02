// Display labels for schema v2 enums, shared by matrix, detail, and
// compare templates so vendor-facing wording is defined once.
import { jurisdictionName } from '../schemas/jurisdictions.mjs';

export const CATEGORY_LABELS = {
  'dedicated-gpu': 'Dedicated hardware',
  'hyperscaler-dedicated': 'Hyperscaler provisioned throughput',
  'managed-selfhost': 'Managed model hosting',
  'self-hosted-software': 'Self-hosted software',
};

// What puts a product in a group. Both readers of the fact check, the data page and the MCP server use these words.
export const CATEGORY_MEANINGS = {
  'hyperscaler-dedicated':
    "throughput you buy or reserve in a large cloud's AI service; the vendor doesn't say any hardware is yours alone",
  'dedicated-gpu':
    "GPUs or other AI chips that no other customer shares, rented as machines or under a model endpoint; the pages must say it of the chips, servers, hardware or capacity (an endpoint or 'infrastructure' called dedicated isn't enough)",
  'managed-selfhost':
    "the vendor runs models for you as a managed service, and its pages don't say you get hardware of your own",
  'self-hosted-software':
    "software you run yourself, on hardware or a cloud you choose; the vendor doesn't run it for you",
};

export const CERT_LABELS = {
  SOC2_TYPE2: 'SOC 2 Type II',
  SOC3: 'SOC 3',
  ISO27001: 'ISO 27001',
  HIPAA_BAA: 'HIPAA BAA',
  GDPR_DPA: 'GDPR DPA',
  C5: 'C5',
  SecNumCloud: 'SecNumCloud',
  FEDRAMP: 'FedRAMP',
};

// Deployment-model tokens are free strings in the schema (not a z.enum), but in
// practice they are a controlled vocabulary. Every value that appears in any
// vendor YAML must have a human label here: tests/labels.test.mjs walks the
// data and fails the build if a new token is unmapped, so a raw slug can never
// reach a table cell. Tokens stay unchanged in YAML, JSON-LD, and URLs.
export const DEPLOYMENT_LABELS = {
  'bare-metal': 'Bare metal',
  'community-cloud': 'Community Cloud',
  'customer-vpc': "Customer's own cloud (VPC)",
  'custom-model-provisioned': 'Custom model (provisioned)',
  'custom-model-serving': 'Custom model serving',
  'data-zone-provisioned': 'Data-zone provisioned',
  'dedicated-deployment': 'Dedicated deployment',
  'dedicated-endpoint': 'Dedicated endpoint',
  'dedicated-endpoints': 'Dedicated endpoints',
  'dedicated-gpu-inference': 'Dedicated GPU inference',
  'dgx-cloud': 'DGX Cloud',
  'global-provisioned': 'Global provisioned',
  'gpu-clusters': 'GPU clusters',
  hybrid: 'Hybrid',
  'managed-kubernetes': 'Managed Kubernetes',
  'managed-model-deployment': 'Managed model deployment',
  'nvidia-hosted-api': 'NVIDIA-hosted API',
  'on-demand': 'On-demand',
  'on-demand-dedicated': 'On-demand dedicated',
  'on-premises': 'On-premises',
  'pay-per-token-endpoints': 'Pay-per-token endpoints',
  'private-endpoint-privatelink': 'Private endpoint (PrivateLink)',
  'protected-endpoint': 'Protected endpoint',
  'provisioned-throughput': 'Provisioned throughput',
  'public-endpoint': 'Public endpoint',
  'regional-provisioned': 'Regional provisioned',
  'reserved-capacity': 'Reserved capacity',
  'reserved-clusters': 'Reserved clusters',
  'secure-cloud': 'Secure Cloud',
  serverless: 'Serverless',
  'serverless-api': 'Serverless API',
  'self-hosted': 'Self-hosted',
  'self-hosted-containers': 'Self-hosted containers',
  'single-zone-provisioned-throughput': 'Single-zone provisioned throughput',
  spot: 'Spot',
};

/** @param {string} token */
export const deploymentLabel = (token) => DEPLOYMENT_LABELS[token] ?? token;
// Regions, parent jurisdictions and sovereign_for share one vocabulary
// (src/schemas/jurisdictions.mjs), so they share one display name.
/** @param {string} code */
export const regionLabel = (code) => jurisdictionName(code);
export { jurisdictionName };

export const NOT_VERIFIED = 'Not verified';

// Evidence levels (src/schemas/vendor.mjs EVIDENCE_LEVELS); the rule is on
// /methodology/#evidence-levels. Covered by tests/labels.test.mjs.
// Certification scope (src/schemas/enums.mjs CERT_SCOPES), worded to follow "scope:"; /methodology/#cert-scope.
export const CERT_SCOPE_LABELS = {
  product: 'product named',
  service: 'parent service named',
  company: 'company-wide',
  unclear: 'unclear',
};

/** @param {string} scope */
export const certScopeLabel = (scope) => CERT_SCOPE_LABELS[scope] ?? scope;

/** A certification's level in words: its claim is the vendor's, its report may be one we haven't seen (src/lib/cert-reports.mjs). */
export const CERT_LEVEL_LABELS = {
  contractual: 'Contractual',
  on_request: 'Report on request, not seen by us',
  stated: 'Stated by the vendor',
};
/** @param {string} level */
export const certLevelLabel = (level) =>
  CERT_LEVEL_LABELS[level] ?? NOT_VERIFIED;

/** What we know of the report, in a sentence or two; '' when there is nothing to add. Only the vendor's or the document's own facts. */
export function reportWords(c) {
  const r = c.report;
  if (!r) return '';
  const facts = [r.type, r.dated].filter(Boolean).join(', ');
  return [
    r.access === 'seen'
      ? `${c.cert === 'FEDRAMP' ? "We found it in FedRAMP's public register" : 'We opened it'}${facts ? `: ${facts}` : ''}.`
      : `How to get it: ${r.how}.${facts ? ` The vendor says: ${facts}.` : ''}`,
    r.note && `${r.note[0].toUpperCase()}${r.note.slice(1)}.`,
  ]
    .filter(Boolean)
    .join(' ');
}

/** A certification's value as the profile, its twin and the change log state it: level, condition, scope. */
export const certValue = (c) =>
  [
    certLevelLabel(c.level),
    c.condition,
    c.scope && `scope: ${certScopeLabel(c.scope)}`,
  ]
    .filter(Boolean)
    .join(', ');

export const EVIDENCE_LEVEL_LABELS = {
  contractual: 'Contractual',
  stated: 'Stated',
};

/** @param {string} level 'contractual' | 'stated' | 'unknown' */
export const evidenceLevelLabel = (level) =>
  EVIDENCE_LEVEL_LABELS[level] ?? NOT_VERIFIED;

// Isolation levels (src/schemas/vendor.mjs ISOLATION_LEVELS), defined on
// /editorial-policy/#what-qualifies. Covered by tests/isolation.test.mjs.
export const ISOLATION_LABELS = {
  'provisioned-throughput': 'Provisioned throughput',
  'reserved-throughput': 'Reserved throughput',
  'dedicated-gpus': 'Dedicated GPUs',
  'dedicated-nodes': 'Dedicated nodes',
  'isolated-network': 'Isolated network',
  'customer-vpc': 'Customer VPC',
  'on-premises': 'On-premises',
};

/** @param {string} level */
export const isolationLabel = (level) =>
  ISOLATION_LABELS[level] ?? NOT_VERIFIED;

// A renamed product reads "Old name (now New name)" in titles, H1s and
// matrix rows; the URL slug never changes.
/** @param {{ name: string, renamed?: { from: string, to: string } }} data */
export const displayName = (data) =>
  data.renamed ? `${data.renamed.from} (now ${data.renamed.to})` : data.name;

// Every name a reader might know the product by, for structured data
// (alternateName) and on-site search. Excludes the primary `name`.
/** @param {{ name: string, renamed?: { from: string, to: string, between?: string } }} data */
export const alternateNames = (data) =>
  data.renamed
    ? [
        ...new Set([data.renamed.to, data.renamed.between, data.renamed.from]),
      ].filter((n) => n && n !== data.name)
    : [];

/** The rename in words, with any name in between. @param {{ from: string, to: string, between?: string }} r */
export const renameLine = (r) =>
  `${r.from} is now ${r.to}${r.between ? `. In between it was called ${r.between}` : ''}`;

// Display names for the per-field keys in a vendor's sources[] (see
// SOURCE_FIELDS in src/schemas/vendor.mjs); compliance.<CERT> reuses the cert
// label. Covered by tests/labels.test.mjs.
export const SOURCE_FIELD_LABELS = {
  category: 'Category',
  tagline: 'Summary',
  deployment_models: 'Deployment models',
  regions: 'Regions',
  pricing: 'Pricing',
  notes: 'Analyst note',
  renamed: 'Product name',
  isolation: 'Isolation level',
  'sovereignty.data_residency_guarantee': 'Data residency',
  'sovereignty.parent_jurisdiction': 'Parent jurisdiction',
};

/** @param {string} field */
export const sourceFieldLabel = (field) => {
  if (field.startsWith('compliance.')) {
    return CERT_LABELS[field.slice('compliance.'.length)] ?? field;
  }
  if (field.startsWith('sovereign_for.')) {
    return `Sovereign for ${jurisdictionName(field.slice('sovereign_for.'.length))}`;
  }
  return SOURCE_FIELD_LABELS[field] ?? field;
};

export const CHANGE_TYPE_LABELS = {
  added: 'Added',
  updated: 'Updated',
  removed: 'Removed',
  corrected: 'Corrected',
};
