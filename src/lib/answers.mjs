// The answers a job may change by itself, and what makes two readings the same (Simon, 31 Dec 2026). Every answer is one
// short string, so a script can compare two readers. Anything in our own words (notes, summary lines, billing models) can't
// be compared, so no job changes it by itself.
import { parseDocument } from 'yaml';
import {
  CATEGORIES,
  CERT_SCOPES,
  CERTS,
  EVIDENCE_LEVELS,
  ISOLATION_LEVELS,
} from '../schemas/enums.mjs';
import { isRegionCode } from '../schemas/jurisdictions.mjs';
import { CATEGORY_MEANINGS } from './labels.mjs';
import { isMarketingPage } from './source-kind.mjs';

const RESIDENCY = 'sovereignty.data_residency_guarantee';
const PARENT = 'sovereignty.parent_jurisdiction';
const CERT_ANSWERS = EVIDENCE_LEVELS.flatMap((l) =>
  CERT_SCOPES.map((s) => `${l}/${s}`),
);
const AGREEMENTS = new Set(['HIPAA_BAA', 'GDPR_DPA']);

const regionList = (v) =>
  (Array.isArray(v) ? v : String(v ?? '').split(/[\s,]+/))
    .map((x) => String(x).trim().toUpperCase())
    .filter(Boolean)
    .sort()
    .join(',');

/** The answer a published value gives, or null when the value is in our own words. */
export function answerOf(field, value) {
  if (field === RESIDENCY || field === PARENT) return value ?? 'unknown';
  if (field === 'category') return value ?? null;
  if (field === 'isolation') return value?.level ?? 'unknown';
  if (field === 'pricing') return String(value?.public ?? 'unknown');
  if (field === 'regions') return regionList(value ?? []) || 'unknown';
  if (field.startsWith('compliance.'))
    return value ? `${value.level}/${value.scope}` : 'absent';
  if (/^offers\[\d+\]$/.test(field))
    return typeof value?.price === 'number' ? String(value.price) : null;
  return null;
}

/** A reader's answer in the same form, or null when it isn't one of the allowed answers. */
export function readAnswer(field, raw) {
  const s = String(raw ?? '').trim();
  const one = (list) => (list.includes(s) ? s : null);
  if (field === RESIDENCY) return one([...EVIDENCE_LEVELS, 'unknown']);
  if (field === PARENT) return /^([A-Z]{2}|unknown)$/.test(s) ? s : null;
  if (field === 'category') return one(CATEGORIES);
  if (field === 'isolation') return one([...ISOLATION_LEVELS, 'unknown']);
  if (field === 'pricing') return one(['true', 'false', 'unknown']);
  if (field === 'regions') {
    if (s === 'unknown' || (Array.isArray(raw) && !raw.length))
      return 'unknown';
    const list = regionList(raw);
    return list?.split(',').every(isRegionCode) ? list : null;
  }
  if (field.startsWith('compliance.')) return one([...CERT_ANSWERS, 'absent']);
  if (/^offers\[\d+\]$/.test(field)) {
    if (s === 'absent') return s;
    const n = Number(s.replace(/^[$€£]/, '').replace(/,/g, ''));
    return s && Number.isFinite(n) && n > 0 ? String(n) : null;
  }
  return null;
}
export const isGap = (answer) => answer === 'unknown' || answer === 'absent';

const CERT_NAMES = {
  SOC2_TYPE2: ['SOC 2 Type II', /soc[\s\d,/&and-]*2/i],
  SOC3: ['SOC 3', /soc[\s\d,/&and-]*3/i],
  ISO27001: ['ISO 27001', /27001/],
  HIPAA_BAA: [
    'HIPAA business associate agreement',
    /business associate|\bBAAs?\b/i,
  ],
  GDPR_DPA: [
    'data processing agreement',
    /data[- ]processing|data protection (agreement|addendum)|\bDPAs?\b/i,
  ],
  C5: ['BSI C5', /\bC5\b/],
  SecNumCloud: ['SecNumCloud', /secnumcloud/i],
  FEDRAMP: ['FedRAMP', /fedramp/i],
};
const DATA_WORDS =
  /\b(data|content|prompts?|outputs?|inputs?|inferences?|requests?|information|stor(e|es|ed|age)|process(ed|es|ing)?|residency|resident)\b/i;

/** The same words get the same answer: what a quote must say before it can carry this answer, whoever says it. */
export function wordsCarry(field, answer, quote, url) {
  if (isGap(answer)) return true;
  if (field === RESIDENCY)
    return !isMarketingPage(url) && DATA_WORDS.test(quote);
  if (field.startsWith('compliance.'))
    return (
      !isMarketingPage(url) &&
      (CERT_NAMES[field.slice(11)]?.[1].test(quote) ?? false)
    );
  if (field === 'isolation' && answer === 'dedicated-nodes')
    return /\b(nodes?|servers?|hosts?|machines?|bare[- ]?metal|hardware)\b/i.test(
      quote,
    );
  if (field.startsWith('offers['))
    return quote.replace(/,/g, '').includes(String(answer).replace(/0+$/, ''));
  return true;
}

const LABELS = {
  [RESIDENCY]: 'data residency',
  [PARENT]: "parent company's country",
  category: 'category',
  isolation: 'isolation level',
  pricing: 'public price',
  regions: 'regions',
};
export const fieldLabel = (field) =>
  LABELS[field] ??
  (field.startsWith('compliance.')
    ? (CERT_NAMES[field.slice(11)]?.[0] ?? field)
    : field.replace(/_/g, ' '));
const GAP_WORDS = 'not verified';
export const answerLabel = (answer) =>
  isGap(answer)
    ? GAP_WORDS
    : answer.replace('/', ', covering: ').replace(/,(?=\S)/g, ', ');

/** One question per kind of answer. Both readers get exactly these words. */
export function question(field, value) {
  if (field === RESIDENCY)
    return "Does the vendor commit to keep customer DATA in a place the customer chooses? contractual = the terms, DPA or service agreement let the customer choose where data is stored or processed AND commit the vendor to it. stated = the vendor's own pages say that data (content, prompts, outputs, customer data) stays, is stored or is processed in the place chosen. unknown = otherwise. Choosing where a workload, model, GPU, endpoint or deployment RUNS is not a promise about data: that alone is unknown. A promise only to tell you before moving data is unknown.";
  if (field === PARENT)
    return 'The country where the parent company is incorporated, as a two-letter ISO code (a US state counts as US), or unknown.';
  if (field === 'category')
    return `The kind of offering: ${CATEGORIES.map((c) => `${c} = ${CATEGORY_MEANINGS[c]}`).join('; ')}. Where a vendor sells several, judge the most dedicated one its pages describe. The names are only codes: go by what each one means.`;
  if (field === 'isolation')
    return 'The most isolated option documented for this product: provisioned-throughput (you buy a level of throughput; the pages say neither that capacity is reserved or held for you nor which hardware serves it) < reserved-throughput (the pages say capacity is reserved or held for you; hardware not described) < dedicated-gpus (the GPUs serve only you) < dedicated-nodes (whole servers or bare-metal nodes run only your work; words must cover the server or all the hardware, and if nodes can be virtual machines, the machine underneath) < isolated-network (your own dedicated deployment has its own network segment or private endpoint; a private connection to a service other customers also use is not this) < customer-vpc (runs inside a cloud account you control) < on-premises (hardware you own or lease). unknown if none. Options in alpha or preview do not count.';
  if (field === 'pricing')
    return 'Is there a public price for THIS product? true = a figure is published; false = the pages say to contact sales, or give no figure for this product; unknown.';
  if (field === 'regions')
    return 'Where this product itself can run, as a list of codes: US, CA, BR, MX, GB, CH, AE, ZA; EU for any EU/EEA country; APAC for Asia-Pacific; GLOBAL if a default can place work anywhere worldwide. unknown if no place is named.';
  if (field.startsWith('offers['))
    return `The published price of ${value?.gpu ?? 'this offer'}${value?.deployment ? ` (${value.deployment})` : ''}${value?.per ? `, per ${value.per}` : ''}${value?.commitment ? `, ${value.commitment}` : ''}: the number only, no currency sign. absent if this offer isn't on the page.`;
  const cert = field.slice(11);
  const name = CERT_NAMES[cert]?.[0] ?? cert;
  const scope =
    'After a slash, what it covers: product (the source names this product), service (names the parent service), company (the whole company or platform, no list) or unclear (left to a private document, or a condition may exclude the product). Example: contractual/company.';
  return AGREEMENTS.has(cert)
    ? `Does the vendor offer a ${name}? It must be named; "compliant" alone is absent. contractual = its text is public, or public terms bind the vendor to it. stated = the vendor's docs, trust or security pages say one is available. absent = otherwise. ${scope}`
    : `Does the vendor hold ${name}? contractual = traceable to a certificate, audit report (one offered on request counts) or certifying body. stated = the vendor says it holds it, nothing more. absent = otherwise, including a page that only describes the standard, or an audit of another product or of a supplier. ${scope}`;
}

/** Every fact of a vendor profile: { answer, words }. words: what a script can't compare. */
export function vendorFacts(v) {
  const facts = new Map();
  const put = (field, value, words = '') =>
    facts.set(field, { value, answer: answerOf(field, value), words });
  put('category', v.category);
  put('regions', v.regions);
  put('pricing', v.pricing, v.pricing?.model ?? '');
  put('isolation', v.isolation);
  put(RESIDENCY, v.sovereignty?.data_residency_guarantee);
  put(PARENT, v.sovereignty?.parent_jurisdiction);
  for (const cert of CERTS) {
    const c = (v.compliance ?? []).find((x) => x.cert === cert);
    put(
      `compliance.${cert}`,
      c,
      [c?.condition, c?.scope_note].filter(Boolean).join(' | '),
    );
  }
  const words = {};
  for (const k of [
    'slug',
    'name',
    'short_name',
    'url',
    'tagline',
    'notes',
    'deployment_models',
    'renamed',
    'sovereign_for',
    'featured',
    'affiliate_url',
  ])
    words[k] = v[k] ?? null;
  for (const [k, value] of Object.entries(words))
    facts.set(k, { value, answer: null, words: JSON.stringify(value) });
  return facts;
}

const sheetFacts = (s) => {
  const { checked: _, sources: __, offers = [], ...rest } = s;
  const facts = new Map([
    ['sheet', { value: rest, answer: null, words: JSON.stringify(rest) }],
    [
      'offers',
      { value: offers.length, answer: null, words: String(offers.length) },
    ],
  ]);
  offers.forEach((o, i) => {
    const { price, ...words } = o;
    facts.set(`offers[${i}]`, {
      value: o,
      answer: answerOf(`offers[${i}]`, o),
      words: JSON.stringify({
        ...words,
        ...(typeof price === 'number' ? {} : { price }),
      }),
    });
  });
  return facts;
};

const urlsOf = (kind, data, field) =>
  kind === 'vendor'
    ? (data?.sources ?? []).filter((s) => s.field === field).map((s) => s.url)
    : (data?.sources ?? []).map((s) => s.url);

/**
 * What differs between the published file and the job's copy.
 * @returns {{ field: string, from: string | null, to: string | null, value: any, words: boolean, urls: string[] }[]}
 */
export function changedFacts(kind, before, after) {
  const read = kind === 'vendor' ? vendorFacts : sheetFacts;
  const old = before ? read(before) : new Map();
  const now = read(after);
  const out = [];
  for (const field of new Set([...old.keys(), ...now.keys()])) {
    const a = old.get(field);
    const b = now.get(field);
    const answer = (a?.answer ?? null) !== (b?.answer ?? null);
    const words = (a?.words ?? '') !== (b?.words ?? '');
    if (!answer && !words) continue;
    out.push({
      field,
      from: a?.answer ?? null,
      to: b?.answer ?? null,
      value: b?.value,
      // A certificate's small print may change with its answer; on its own it is only words.
      words: words && !(answer && field.startsWith('compliance.')),
      urls: [
        ...new Set([
          ...urlsOf(kind, after, field),
          ...urlsOf(kind, before, field),
        ]),
      ],
    });
  }
  return out;
}

const splice = (text, node, value) =>
  text.slice(0, node.range[0]) + value + text.slice(node.range[1]);

/** Changes one answer in the YAML text and nothing else. Throws when it can't be done that way. */
export function setAnswer(text, field, answer) {
  if (isGap(answer)) throw new Error('a job never removes an answer this way');
  const doc = parseDocument(text);
  const at = (path, value) => {
    const node = doc.getIn(path, true);
    if (!node?.range) throw new Error(`${path.join('.')} not found`);
    return splice(text, node, value);
  };
  if (field === RESIDENCY || field === PARENT)
    return at(field.split('.'), answer);
  if (field === 'category') return at(['category'], answer);
  if (field === 'isolation') return at(['isolation', 'level'], answer);
  if (field === 'pricing') return at(['pricing', 'public'], answer);
  if (field === 'regions') {
    const node = doc.get('regions', true);
    const codes = answer.split(',');
    return at(
      ['regions'],
      node?.flow
        ? `[${codes.join(', ')}]`
        : `${codes.map((c) => `- ${c}`).join('\n  ')}\n`,
    );
  }
  const offer = field.match(/^offers\[(\d+)\]$/);
  if (offer) return at(['offers', Number(offer[1]), 'price'], answer);
  if (field.startsWith('compliance.')) {
    const i = (doc.toJS().compliance ?? []).findIndex(
      (c) => c.cert === field.slice(11),
    );
    const [level, scope] = answer.split('/');
    const node = (k) => doc.getIn(['compliance', i, k], true);
    if (i < 0 || !node('level') || !node('scope'))
      throw new Error(`${field} not found`);
    return [
      [node('level'), level],
      [node('scope'), scope],
    ]
      .sort((a, b) => b[0].range[0] - a[0].range[0])
      .reduce((t, [n, v]) => splice(t, n, v), text);
  }
  throw new Error(`${field} is in our own words`);
}

/** A new profile without an answer its second reader didn't give. Throws for an answer a profile can't do without. */
export function dropAnswer(text, field) {
  const doc = parseDocument(text);
  const data = doc.toJS();
  const without = (key, keep) =>
    doc.set(key, doc.createNode((data[key] ?? []).filter(keep)));
  const rows = (data.sources ?? []).filter((s) => s.field !== field);
  if (field === RESIDENCY || field === PARENT) {
    if (field === RESIDENCY && data.sovereign_for?.length)
      throw new Error('its sovereignty claim rests on data residency');
    doc.setIn(field.split('.'), 'unknown');
    const left = rows.filter((s) => s.field.startsWith('sovereignty.'));
    const mine =
      left.find((s) => s.url === data.sovereignty.evidence_url) ?? left[0];
    for (const [k, v] of [
      ['evidence_url', mine?.url],
      ['verified', mine?.verified],
    ])
      if (mine) doc.setIn(['sovereignty', k], v);
      else doc.deleteIn(['sovereignty', k]);
  } else if (field === 'isolation')
    doc.set('isolation', doc.createNode({ level: 'unknown' }));
  else if (field === 'regions' && !data.sovereign_for?.length)
    doc.set('regions', doc.createNode([]));
  else if (field.startsWith('compliance.'))
    without('compliance', (c) => c.cert !== field.slice(11));
  else throw new Error(`a profile needs its ${fieldLabel(field)}`);
  without('sources', (s) => s.field !== field);
  return doc.toString({ lineWidth: 0 });
}
