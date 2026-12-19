// Substance gate (spec 5.1): mechanical checks an article or guide must pass
// before it can merge. Pure, so node --test covers it; scripts/substance-gate.mjs
// runs it in CI on changed articles and guides.
import { parse } from 'yaml';

export const MIN_PRIMARY = 5;

// Regulators, legislation and standards bodies. Matched on the registrable
// domain or a subdomain of it. Vendor domains come from src/content/vendors/.
export const PRIMARY_DOMAINS = [
  // UK
  'gov.uk',
  'legislation.gov.uk',
  'ncsc.gov.uk',
  'ico.org.uk',
  'fca.org.uk',
  'bankofengland.co.uk',
  'nhs.uk',
  'parliament.uk',
  'nationalarchives.gov.uk',
  // EU and member states
  'europa.eu',
  'bsi.bund.de',
  'bafin.de',
  'cnil.fr',
  'anssi.gouv.fr',
  'autoriteitpersoonsgegevens.nl',
  // US
  'hhs.gov',
  'nist.gov',
  'fedramp.gov',
  'ecfr.gov',
  'federalregister.gov',
  'congress.gov',
  'govinfo.gov',
  'justice.gov',
  'sec.gov',
  'cisa.gov',
  // Standards bodies
  'iso.org',
  'iec.ch',
  'aicpa-cima.com',
  'aicpa.org',
  'cloudsecurityalliance.org',
  'etsi.org',
  'cencenelec.eu',
  'ietf.org',
  'w3.org',
  'pcisecuritystandards.org',
  'bsigroup.com',
];

// Components that render the site's own dataset: embedding one is "something new".
export const DATASET_COMPONENTS = [
  'ResidencyTable',
  'VendorMatrix',
  'ComparisonTable',
];

const SECOND_LEVEL = /^(co|gov|org|ac|police|ltd|plc|com|net)\.[a-z]{2}$/;

export function registrable(host) {
  const labels = host.toLowerCase().replace(/\.$/, '').split('.');
  const two = labels.slice(-2).join('.');
  if (labels.length >= 3 && SECOND_LEVEL.test(two))
    return labels.slice(-3).join('.');
  return two;
}

const hostOf = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:'
      ? u.hostname.toLowerCase()
      : null;
  } catch {
    return null;
  }
};

const onDomain = (host, domain) =>
  host === domain || host.endsWith(`.${domain}`);

export function isPrimary(url, vendors) {
  const host = hostOf(url);
  if (!host) return false;
  if (PRIMARY_DOMAINS.some((d) => onDomain(host, d))) return true;
  return vendors.some((v) => {
    const vh = hostOf(v.url);
    return vh && onDomain(host, registrable(vh));
  });
}

const normUrl = (url) => url.replace(/#.*$/, '').replace(/\/$/, '');

const LINK = /\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)|<(https?:\/\/[^>\s]+)>/g;

function split(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return m
    ? { front: parse(m[1]) ?? {}, body: m[2] }
    : { front: {}, body: text };
}

const cleanBody = (body) =>
  body
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/^import .*$/gm, '');

const MONTH =
  '(?:January|February|March|April|May|June|July|August|September|October|November|December)';
const NOT_CLAIMS = [
  new RegExp(`\\b\\d{1,2} ${MONTH}(?: \\d{4})?\\b`, 'g'),
  new RegExp(`\\b${MONTH} \\d{4}\\b`, 'g'),
  /\b\d{4}-\d{2}-\d{2}\b/g,
  /\b(?:19|20)\d{2}\b/g,
  /\b(?:ISO(?:\/IEC)?|SOC|Type|Tier|Level|Articles?|Section|Clause|Annex|Schedule|Regulation|Chapter|Part|Principle|Module|Phase|Step|DSS|SP|FIPS|Rule|Recital)\s?[\d.\-()/]+[a-z]?\b/gi,
];

const STOP_BRANDS = new Set([
  'Together',
  'Hugging',
  'Amazon',
  'Google',
  'Microsoft',
]);

const vendorTerms = (vendors) => {
  const terms = new Set();
  for (const v of vendors) {
    for (const n of [v.name, v.short_name]) if (n) terms.add(n);
    const brand = v.name.split(' ')[0];
    if (v.name.includes(' ') && brand.length >= 4 && !STOP_BRANDS.has(brand))
      terms.add(brand);
  }
  return [...terms].map(
    (t) =>
      new RegExp(
        `(?<![\\w-])${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-])`,
      ),
  );
};

const stripMarkdown = (s) =>
  s
    .replace(LINK, (_, text, _u, bare) => text ?? bare ?? '')
    .replace(/[*_`]/g, '');

/** Sentences of prose (table rows count as one each) with a numeric or vendor claim. */
export function claimSentences(text, vendors) {
  const terms = vendorTerms(vendors);
  const out = [];
  for (const para of text.split(/\n\s*\n/)) {
    const lines = para.split('\n').filter((l) => l.trim() && !/^\s*#/.test(l));
    if (!lines.length) continue;
    const sentences = /^\s*\|/.test(lines[0])
      ? lines.filter((l) => !/^\s*\|[\s|:-]+\|\s*$/.test(l)).slice(1)
      : lines
          .map((l) => l.replace(/^\s*(?:[-*+]|\d+\.|>)\s+/, ''))
          .join(' ')
          .split(/(?<=[.!?]["')\]]?)\s+(?=[A-Z0-9"'([*])/);
    for (const raw of sentences) {
      const s = raw.trim();
      if (!s || s.startsWith('<')) continue;
      let plain = stripMarkdown(s);
      const vendor = terms.some((re) => re.test(plain));
      for (const re of NOT_CLAIMS) plain = plain.replace(re, ' ');
      if (vendor || /\d/.test(plain)) out.push(s);
    }
  }
  return out;
}

const hasLink = (s) => /\]\((?:https?:\/\/|\/)[^)]*\)|<https?:\/\//.test(s);

const TESTING =
  /\b(?:we (?:tested|benchmarked|measured)|in our (?:tests?|testing|benchmarks?)|hands-on)\b/i;

function mappingTableOk(body, vendors) {
  const tables = body
    .split(/\n\s*\n/)
    .map((p) => p.split('\n').filter((l) => /^\s*\|/.test(l)));
  return tables.some((rows) => {
    const data = rows.slice(2);
    return (
      rows.length >= 4 &&
      /^\s*\|[\s|:-]+\|\s*$/.test(rows[1]) &&
      data.every((r) =>
        [...r.matchAll(LINK)].some((m) => isPrimary(m[2] ?? m[3], vendors)),
      )
    );
  });
}

/**
 * @param {string} text the article or guide file, frontmatter included
 * @param {{name: string, short_name?: string, url: string}[]} vendors
 */
export function checkArticle(text, vendors) {
  const { front, body: rawBody } = split(text);
  const body = cleanBody(rawBody);
  const failures = [];

  const urls = [
    ...(front.sources ?? []).map((s) => (typeof s === 'string' ? s : s.url)),
    ...[...body.matchAll(LINK)].map((m) => m[2] ?? m[3]),
  ].filter(Boolean);
  const primary = [
    ...new Set(urls.filter((u) => isPrimary(u, vendors)).map(normUrl)),
  ];
  if (primary.length < MIN_PRIMARY)
    failures.push(
      `only ${primary.length} distinct primary sources (need ${MIN_PRIMARY}); press, aggregators and comparison sites don't count`,
    );

  const component = DATASET_COMPONENTS.some(
    (c) =>
      new RegExp(`^import ${c} from`, 'm').test(rawBody) &&
      new RegExp(`<${c}\\b`).test(body),
  );
  if (!component && !mappingTableOk(body, vendors))
    failures.push(
      'nothing new: embed a dataset component or a regulation mapping table with every row linked to its clause',
    );

  for (const s of claimSentences(body, vendors)) {
    if (!hasLink(s))
      failures.push(
        `unsourced claim (no link in the sentence): "${s.slice(0, 200)}"`,
      );
  }

  const testing = body.match(TESTING);
  if (testing && !/\]\(\/methods\//.test(body))
    failures.push(
      `first-person testing ("${testing[0]}") without a published method under /methods/`,
    );

  return { ok: failures.length === 0, failures, primary };
}
