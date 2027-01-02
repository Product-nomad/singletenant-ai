// Compare-page helpers: canonical pair routing and the data-derived
// differences summary (thin-page mitigation, SPEC §9): every sentence is
// computed from the two vendor YAML records. No invented prose.
import { ownerWords, signsWords } from './companies.mjs';
import { KEPT_OUT, REVIEWED } from './compare-search.mjs';
import {
  CATEGORY_LABELS,
  CERT_LABELS,
  isolationLabel,
  jurisdictionName,
  NOT_VERIFIED,
} from './labels.mjs';
import { isRechecking, RECHECKING, recheckedCerts } from './late.mjs';

const rechecking = RECHECKING.toLowerCase();

// Canonical compare URL: the pair is ordered alphabetically by slug, so each
// unordered pair has exactly one page. The reverse ordering 301s to this
// (piece 11). Vendor slugs can never contain '-vs-' (schema-enforced), so
// the separator is unambiguous.
/**
 * @param {string} slugA
 * @param {string} slugB
 * @returns {string}
 */
export const comparePath = (slugA, slugB) => {
  const [first, second] = [slugA, slugB].sort();
  return `/compare/${first}-vs-${second}/`;
};

/** @param {string[]} items */
const listJoin = (items) =>
  items.length <= 1
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/**
 * Key-differences summary for a compare page. Returns labelled lines, each
 * derived from the two vendors' verified data; 'unknown' surfaces as
 * "not verified", never as a guess.
 * @param {any} a vendor data (schema v2)
 * @param {any} b vendor data (schema v2)
 * @returns {Array<{ topic: string, text: string }>}
 */
export const differencesSummary = (a, b) => {
  const lines = [];

  lines.push({
    topic: 'Category',
    text:
      a.category === 'unknown' || b.category === 'unknown'
        ? `Category: ${a.name} ${(CATEGORY_LABELS[a.category] ?? rechecking).toLowerCase()}, ${b.name} ${(CATEGORY_LABELS[b.category] ?? rechecking).toLowerCase()}.`
        : a.category === b.category
          ? `Both are ${CATEGORY_LABELS[a.category]} offerings.`
          : `${a.name} is a ${CATEGORY_LABELS[a.category]} offering; ${b.name} is ${CATEGORY_LABELS[b.category]}.`,
  });

  // Isolation: the most isolated option each vendor documents
  // (/editorial-policy/#what-qualifies).
  const iso = (v) => {
    if (isRechecking(v, 'isolation')) return rechecking;
    const l = isolationLabel(v.isolation?.level ?? 'unknown');
    return l.charAt(0).toLowerCase() + l.slice(1);
  };
  lines.push({
    topic: 'Isolation',
    text:
      iso(a) === iso(b) && (a.isolation?.level ?? 'unknown') !== 'unknown'
        ? `Both document ${iso(a)} as their most isolated option.`
        : `Most isolated option documented: ${a.name} ${iso(a)}, ${b.name} ${iso(b)}.`,
  });

  const certsA = a.compliance.map((c) => c.cert);
  const certsB = b.compliance.map((c) => c.cert);
  const label = (cert) => CERT_LABELS[cert];
  const shared = certsA.filter((c) => certsB.includes(c)).map(label);
  // "Only A" is a claim about B too, so a certificate of B's being re-checked can't be in it.
  const [lateA, lateB] = [recheckedCerts(a), recheckedCerts(b)];
  const only = (mine, theirs, late) =>
    mine.filter((c) => !theirs.includes(c) && !late.includes(c)).map(label);
  const onlyA = only(certsA, certsB, lateB);
  const onlyB = only(certsB, certsA, lateA);
  const certParts = [];
  if (shared.length > 0) certParts.push(`Both document ${listJoin(shared)}.`);
  if (onlyA.length > 0)
    certParts.push(`Only ${a.name} documents ${listJoin(onlyA)}.`);
  if (onlyB.length > 0)
    certParts.push(`Only ${b.name} documents ${listJoin(onlyB)}.`);
  for (const [certs, vendor, late] of [
    [certsA, a, lateA],
    [certsB, b, lateB],
  ]) {
    if (late.length > 0)
      certParts.push(
        `${RECHECKING} for ${vendor.name}: ${listJoin(late.map(label))}.`,
      );
    else if (certs.length === 0)
      certParts.push(`No certifications verified for ${vendor.name}.`);
  }
  lines.push({ topic: 'Compliance', text: certParts.join(' ') });

  // Residency is an evidence level (contractual | stated | unknown), the same
  // rule as /methodology/#evidence-levels.
  const residency = (v) => {
    const g = v.sovereignty.data_residency_guarantee;
    if (g === 'contractual')
      return `${v.name} commits to data residency in its contract terms`;
    if (g === 'stated')
      return `${v.name} states data residency on its own pages (not contractual)`;
    return `${v.name}'s data residency is ${isRechecking(v, 'sovereignty.data_residency_guarantee') ? rechecking : 'not verified'}`;
  };
  const gA = a.sovereignty.data_residency_guarantee;
  const gB = b.sovereignty.data_residency_guarantee;
  lines.push({
    topic: 'Data residency',
    text:
      gA === gB && gA === 'contractual'
        ? 'Both commit to data residency in their contract terms.'
        : gA === gB && gA === 'stated'
          ? 'Both state data residency on their own pages; neither commits to it contractually.'
          : gA === gB &&
              gA === 'unknown' &&
              ![a, b].some((v) =>
                isRechecking(v, 'sovereignty.data_residency_guarantee'),
              )
            ? 'Neither has verified data residency evidence.'
            : `${residency(a)}; ${residency(b)}.`,
  });

  const jur = (v) =>
    v.sovereignty.parent_jurisdiction === 'unknown'
      ? isRechecking(v, 'sovereignty.parent_jurisdiction')
        ? rechecking
        : NOT_VERIFIED.toLowerCase()
      : jurisdictionName(v.sovereignty.parent_jurisdiction);
  const top = (v) =>
    v.company.owner
      ? `owned by ${ownerWords(v.company)}`
      : `you sign with ${signsWords(v.company)}, and no parent is named`;
  lines.push({
    topic: 'Jurisdiction',
    text:
      jur(a) === jur(b) && a.sovereignty.parent_jurisdiction !== 'unknown'
        ? a.company && b.company
          ? `${a.name}: ${top(a)}. ${b.name}: ${top(b)}. Both come under the law of the same country: ${jur(a)}.`
          : `Both parent companies are under ${jur(a)} jurisdiction.`
        : a.company && b.company
          ? `${a.name}: ${top(a)}. ${b.name}: ${top(b)}.`
          : `Parent jurisdiction: ${a.name} ${jur(a)}, ${b.name} ${jur(b)}.`,
  });

  const pricing = (v) => {
    if (v.pricing.model === 'unknown')
      return `${v.name}'s pricing model is ${isRechecking(v, 'pricing') ? rechecking : 'not verified'}`;
    const pub =
      v.pricing.public === true
        ? 'published pricing'
        : v.pricing.public === false
          ? 'no published pricing'
          : 'publication not verified';
    return `${v.name}: ${v.pricing.model} (${pub})`;
  };
  lines.push({ topic: 'Pricing', text: `${pricing(a)}. ${pricing(b)}.` });

  // Pricing leads: it is the question most searchers bring to a compare page.
  return [
    ...lines.filter((l) => l.topic === 'Pricing'),
    ...lines.filter((l) => l.topic !== 'Pricing'),
  ];
};

// Indexability: how distinctive a compare page is. A pair page is only worth
// a search-index slot if the two vendors differ on verified dimensions a
// buyer cares about; same-category, same-jurisdiction pairs with mostly
// unverified gaps render near-identical pages (thin/duplicate content). Free
// text (pricing model wording, deployment-model tokens) is excluded: it always
// differs between vendors, so it carries no signal. Each dimension scores 0-1;
// the total is scaled to 0-100.
//   category      1 if the categories differ
//   jurisdiction  1 if both parents are known and differ, or the two
//                 sovereign_for sets differ (counted once, never twice)
//   residency     1 if both guarantees are known and differ; 0.5 if one is
//                 verified and the other is not
//   compliance    Jaccard distance of the two cert sets (0 if either is empty)
//   regions       Jaccard distance of the region sets (0 if either is empty)
//   pricing       1 if both public-pricing flags are known and differ
export const PAIR_DIMENSIONS = [
  'category',
  'jurisdiction',
  'residency',
  'compliance',
  'regions',
  'pricing',
];

// For pairs not yet reviewed in compare-search.mjs. Those scoring below this are rendered noindex,follow: still reachable from
// both vendor profiles and the /compare/ picker, but kept out of the index.
// Calibrated against the 16-vendor set in AUDIT.md (2026-10-17).
export const INDEX_MIN_SCORE = 40;

// Editorial overrides by canonical pair slug ('a-vs-b'), applied after the
// score. Use `index` once a low-scoring pair has pair-specific written content
// (AUDIT.md 2.3); `noindex` to drop a pair the score keeps.
// Every `index` entry must have written analysis in src/content/pairs/
// (enforced by tests/pairs.test.mjs). 2026-10-22: the pairs with search demand
// (Search Console, 21 Jul to 20 Oct 2026) that the score excluded.
// 2026-12-19: three more with search demand in docs/keyword-map.md, each with
// a verdict (baseten-vs-modal, databricks-model-serving-vs-together-ai,
// modal-vs-runpod). Pairs without impressions or volume stay noindex.
// 2026-12-24: seven that search was already showing, which fell below 40 as
// residency ratings were corrected (Databricks, RunPod and Fireworks AI to
// unknown); each now has a verdict and sourced analysis.
// 2026-12-28: Bedrock against CoreWeave and Fireworks AI, which search shows and which have written analysis; adding
// certificates we had missed made the vendors more alike and took them below 40.
export const INDEX_OVERRIDES = {
  index: [
    'aws-bedrock-provisioned-vs-azure-openai-ptu',
    'aws-bedrock-provisioned-vs-coreweave',
    'aws-bedrock-provisioned-vs-fireworks-ai',
    'aws-bedrock-provisioned-vs-databricks-model-serving',
    'aws-bedrock-provisioned-vs-modal',
    'aws-bedrock-provisioned-vs-vertex-ai-provisioned',
    'azure-openai-ptu-vs-baseten',
    'azure-openai-ptu-vs-databricks-model-serving',
    'azure-openai-ptu-vs-modal',
    'azure-openai-ptu-vs-runpod',
    'azure-openai-ptu-vs-together-ai',
    'azure-openai-ptu-vs-vertex-ai-provisioned',
    'baseten-vs-coreweave',
    'baseten-vs-databricks-model-serving',
    'baseten-vs-modal',
    'baseten-vs-nebius',
    'baseten-vs-together-ai',
    'coreweave-vs-fireworks-ai',
    'databricks-model-serving-vs-fireworks-ai',
    'databricks-model-serving-vs-modal',
    'databricks-model-serving-vs-together-ai',
    'fireworks-ai-vs-huggingface-inference-endpoints',
    'fireworks-ai-vs-nebius',
    'huggingface-inference-endpoints-vs-nvidia-nim',
    'modal-vs-runpod',
    'nebius-vs-together-ai',
  ],
  noindex: [],
};

const jaccardDistance = (x, y) => {
  if (x.length === 0 || y.length === 0) return 0;
  const sx = new Set(x);
  const sy = new Set(y);
  const union = new Set([...sx, ...sy]).size;
  const shared = [...sx].filter((v) => sy.has(v)).length;
  return 1 - shared / union;
};

const sameSet = (x, y) =>
  x.length === y.length && x.every((v) => y.includes(v));

const knownAndDiffer = (x, y) => x !== 'unknown' && y !== 'unknown' && x !== y;

/**
 * @param {any} a vendor data (schema v2)
 * @param {any} b vendor data (schema v2)
 * @returns {{ score: number, parts: Record<string, number> }}
 */
export const pairDistinctiveness = (a, b) => {
  const resA = a.sovereignty.data_residency_guarantee;
  const resB = b.sovereignty.data_residency_guarantee;
  const parts = {
    category: a.category === b.category ? 0 : 1,
    jurisdiction:
      knownAndDiffer(
        a.sovereignty.parent_jurisdiction,
        b.sovereignty.parent_jurisdiction,
      ) || !sameSet(a.sovereign_for ?? [], b.sovereign_for ?? [])
        ? 1
        : 0,
    residency: knownAndDiffer(resA, resB)
      ? 1
      : (resA === 'unknown') !== (resB === 'unknown')
        ? 0.5
        : 0,
    compliance: jaccardDistance(
      a.compliance.map((c) => c.cert),
      b.compliance.map((c) => c.cert),
    ),
    regions: jaccardDistance(a.regions, b.regions),
    pricing: knownAndDiffer(a.pricing.public, b.pricing.public) ? 1 : 0,
  };
  const total = Object.values(parts).reduce((sum, v) => sum + v, 0);
  return {
    score: Math.round((total / PAIR_DIMENSIONS.length) * 100),
    parts,
  };
};

/**
 * @param {any} a vendor data (schema v2)
 * @param {any} b vendor data (schema v2)
 * @param {{ index: string[], noindex: string[] }} [overrides]
 * @returns {boolean}
 */
export const pairIsIndexable = (a, b, overrides = INDEX_OVERRIDES) => {
  const key = comparePath(a.slug, b.slug).slice('/compare/'.length, -1);
  if (overrides.index.includes(key)) return true;
  if (overrides.noindex.includes(key)) return false;
  if (REVIEWED.has(a.slug) && REVIEWED.has(b.slug)) return !KEPT_OUT.has(key);
  return pairDistinctiveness(a, b).score >= INDEX_MIN_SCORE;
};
