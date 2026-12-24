// Enumerations of the vendor schema, with no imports so the edge Worker (worker/) can bundle them.
// src/schemas/vendor.mjs re-exports them, so this file is the one place they are defined.

export const CATEGORIES = [
  'dedicated-gpu',
  'hyperscaler-dedicated',
  'managed-selfhost',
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

export const ISOLATION_LEVELS = [
  'reserved-throughput',
  'dedicated-gpus',
  'dedicated-nodes',
  'isolated-network',
  'customer-vpc',
  'on-premises',
];
