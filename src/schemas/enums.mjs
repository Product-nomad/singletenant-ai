// Enumerations of the vendor schema, with no imports so the edge Worker (worker/) can bundle them.
// src/schemas/vendor.mjs re-exports them, so this file is the one place they are defined.

// What each group means is in src/lib/labels.mjs. The slugs are addresses and data values, so they stay when a label is corrected.
export const CATEGORIES = [
  'dedicated-gpu',
  'hyperscaler-dedicated',
  'managed-selfhost',
  'self-hosted-software',
];

export const CERTS = [
  'SOC2_TYPE2',
  'SOC3',
  'ISO27001',
  'HIPAA_BAA',
  'GDPR_DPA',
  'C5',
  'SecNumCloud',
  'FEDRAMP',
];

export const EVIDENCE_LEVELS = ['contractual', 'stated'];

// What a certification or agreement covers, as its source says (/methodology/#cert-scope), kept apart from the
// evidence level: product = the product profiled is named; service = its parent service is named; company = the
// whole company or platform; unclear = the source leaves coverage to a document we can't read, or may exclude it.
export const CERT_SCOPES = ['product', 'service', 'company', 'unclear'];

export const ISOLATION_LEVELS = [
  'provisioned-throughput',
  'reserved-throughput',
  'dedicated-gpus',
  'dedicated-nodes',
  'isolated-network',
  'customer-vpc',
  'on-premises',
];
