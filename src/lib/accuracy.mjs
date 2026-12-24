// The monthly accuracy audit behind /accuracy/. A fresh AI session is shown a
// seeded random sample of facts, each only as a plain-English claim and its
// source URL(s) (the page text read from those URLs), and marks each supported,
// unsupported or unreachable. Editorial fields (notes, tagline, category) are
// summaries, not single claims, so they are not sampled.
import { z } from 'astro/zod';
import {
  CERT_LABELS,
  deploymentLabel,
  isolationLabel,
  jurisdictionName,
} from './labels.mjs';

const LEVEL = {
  contractual: 'in its contract, DPA or terms',
  stated: 'on its own product, docs or trust pages',
};
const CERT_LEVEL = {
  contractual:
    'backed by a certificate, an audit report, the certifying body or its contract',
  stated: 'as stated on its own product, docs or trust pages',
};
const possessive = (name) => (name.endsWith('s') ? `${name}'` : `${name}'s`);
const list = (xs) => xs.join(', ');

// One claim per (vendor, field), worded so it can be checked against the source alone.
function claimFor(v, field) {
  const name = v.name;
  if (field.startsWith('compliance.')) {
    const c = v.compliance.find((x) => `compliance.${x.cert}` === field);
    const what =
      c.cert === 'HIPAA_BAA'
        ? 'offers a HIPAA Business Associate Agreement'
        : c.cert === 'GDPR_DPA'
          ? 'offers a GDPR data processing agreement'
          : `holds ${CERT_LABELS[c.cert] ?? c.cert}`;
    return `${name} ${what}${c.condition ? ` ${c.condition}` : ''}, ${CERT_LEVEL[c.level]}.`;
  }
  if (field.startsWith('sovereign_for.')) {
    const j = jurisdictionName(field.slice('sovereign_for.'.length));
    return `${name} describes its service as sovereign for ${j}, or keeps the service under ${j} control and law.`;
  }
  switch (field) {
    case 'regions':
      return `${name} can run this service in: ${list(v.regions.map(jurisdictionName))}.`;
    case 'deployment_models':
      return `${name} offers these ways to deploy: ${list(v.deployment_models.map(deploymentLabel))}.`;
    case 'pricing':
      return `${possessive(name)} pricing for this service: ${v.pricing.model}.${v.pricing.public === true ? ' Prices are published.' : v.pricing.public === false ? ' Prices are not published.' : ''}`;
    case 'sovereignty.data_residency_guarantee':
      return `${name} commits to keeping customer data in a region the customer chooses, ${LEVEL[v.sovereignty.data_residency_guarantee]}.`;
    case 'sovereignty.parent_jurisdiction':
      return `${possessive(name)} company (or its parent) is based in ${jurisdictionName(v.sovereignty.parent_jurisdiction)}.`;
    case 'isolation':
      return `${name} documents this isolation option: ${isolationLabel(v.isolation.level)}.`;
    case 'renamed':
      return `${v.renamed.from} is now called ${v.renamed.to}.`;
    default:
      return null;
  }
}

/** Every auditable fact: { key, vendor, field, claim, urls, verified } */
export function auditFacts(vendors) {
  const out = [];
  for (const v of vendors) {
    const byField = new Map();
    for (const s of v.sources) {
      if (!byField.has(s.field)) byField.set(s.field, []);
      byField.get(s.field).push(s);
    }
    for (const [field, srcs] of byField) {
      const claim = claimFor(v, field);
      if (!claim) continue;
      out.push({
        key: `${v.slug}:${field}`,
        vendor: v.slug,
        field,
        claim,
        urls: srcs.map((s) => s.url),
        verified: srcs.map((s) => s.verified).sort()[0],
      });
    }
  }
  return out.sort((a, b) => a.key.localeCompare(b.key));
}

// mulberry32, seeded from the month: anyone can redraw the same sample.
const rng = (seed) => {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++)
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export function sampleFacts(facts, seed, n = 20) {
  const pool = [...facts];
  const r = rng(seed);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

/** The facts a full audit checks: every auditable fact not in the given sample's items. */
export function factsOutsideSample(facts, sample) {
  const done = new Set(sample.map((f) => f.key));
  return facts.filter((f) => !done.has(f.key));
}

export const VERDICTS = ['supported', 'unsupported', 'unreachable'];

// What became of each fact a reader did not confirm, and how many had only the first reading
// (the publish step notes those when the run's spend limit stopped the second reader).
export const SINGLE_READING = 'No second reading was made';
/** @param {{ verdict: string, note?: string | null, correction?: { status: string } | null }[]} items */
export function correctionCounts(items) {
  const failed = items.filter((i) => i.verdict !== 'supported');
  const n = (f) => failed.filter(f).length;
  return {
    corrected: n((i) => i.correction?.status === 'corrected'),
    unchanged: n((i) => i.correction?.status === 'no change'),
    open: n((i) => !i.correction || i.correction.status === 'pending'),
    singleReading: n((i) => (i.note ?? '').includes(SINGLE_READING)),
  };
}

export function summarise(items) {
  const n = (v) => items.filter((i) => i.verdict === v).length;
  const [supported, unsupported, unreachable] = VERDICTS.map(n);
  const judged = supported + unsupported;
  return {
    sampled: items.length,
    supported,
    unsupported,
    unreachable,
    support_rate: judged ? supported / judged : null,
  };
}

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const auditSchema = z
  .object({
    month: z.string().regex(/^\d{4}-\d{2}$/),
    // A full audit reads every fact the month's sample did not; samples carry no kind.
    kind: z.literal('full').optional(),
    excludes: z.string().optional(),
    run_date: isoDate,
    seed: z.string(),
    method: z.string().min(20),
    model: z.string(),
    second_reader: z.string().nullable(),
    population: z.number().int().positive(),
    items: z
      .array(
        z
          .object({
            key: z.string(),
            vendor: z.string(),
            field: z.string(),
            claim: z.string(),
            urls: z.array(z.string().url()).min(1),
            verified: isoDate,
            verdict: z.enum(VERDICTS),
            first_verdict: z.enum(VERDICTS).optional(),
            quote: z.string().nullable(),
            note: z.string().nullable(),
            correction: z
              .object({
                status: z.enum(['pending', 'corrected', 'no change']),
                detail: z.string(),
                date: isoDate.nullable(),
              })
              .strict()
              .nullable(),
          })
          .strict(),
      )
      .min(1),
  })
  .strict();

/** 95% Wilson score interval for k successes in n: [low, high], or [null, null] when n is 0. */
export function wilson(k, n, z = 1.96) {
  if (!n) return [null, null];
  const p = k / n;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

const loadDir = async (dir) => {
  const { existsSync, readdirSync, readFileSync } = await import('node:fs');
  const { parse } = await import('yaml');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => auditSchema.parse(parse(readFileSync(`${dir}/${f}`, 'utf8'))))
    .sort((a, b) => (a.month < b.month ? 1 : -1));
};

/** Every published audit, newest month first. */
export const loadAudits = (root = process.cwd()) =>
  loadDir(`${root}/data/accuracy`);

/** Every published full audit, newest month first. */
export const loadFullAudits = (root = process.cwd()) =>
  loadDir(`${root}/data/accuracy/full`);
