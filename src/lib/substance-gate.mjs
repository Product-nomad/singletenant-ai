// Substance gate (spec 5.1): mechanical checks an article or guide must pass
// before it can merge. Pure, so node --test covers it; scripts/substance-gate.mjs
// runs it in CI on changed articles and guides.
import { parse } from 'yaml';
import { withoutComputed } from './ptu.mjs';

/** False for a stub guide or a draft article. */
export function isPublished(text) {
  const front = parse(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') ?? {};
  return front.status !== 'stub' && front.draft !== true;
}

/** The files whose page (same name, .md or .mdx) was already published in `before`, a set of paths `read` can open. */
export function existingPages(files, before, read) {
  return new Set(
    files.filter((f) => {
      const stem = f.replace(/\.mdx?$/, '');
      const was = [`${stem}.md`, `${stem}.mdx`].find((p) => before.has(p));
      return was !== undefined && isPublished(read(was));
    }),
  );
}

export const MIN_PRIMARY = 5;
// An existing page brought up to the rules (retrofit) needs at least 2 (Simon, 20 Dec 2026).
export const MIN_PRIMARY_RETROFIT = 2;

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
// Standard and legal identifiers are names, not numeric claims (Simon, 20 Dec 2026): DCB0129/0160, ISO 27001,
// SOC 2, Article 9(2)(h), NIS2, DSPT v8, 45 CFR 164.504, Regulation (EU) 2016/679, S.I. 2019/419 and the like.
const NOT_CLAIMS = [
  /\b(?:Regulation|Directive|Decision)\s+\((?:EU|EC|EEC)\)\s+(?:No\.?\s+)?\d+\/\d+/gi,
  /\bS\.?I\.?\s+\d{4}\/\d+/g,
  /\b\d+\s+(?:CFR|U\.S\.C\.)\s+(?:§+\s*)?[\d.()a-z-]+/g,
  /\b(?:ISO(?:\/IEC)?|IEC|BS|EN|SOC|Type|Tier|Level|Articles?|Art\.|Section|Clause|Annex|Schedule|Regulation|Directive|Chapter|Part|Principle|Module|Phase|Step|DSS|SP|FIPS|NIST|Rule|Recital|Paragraph|Para\.?|Standard|Version|Control|Objective|Outcome|G-Cloud|Cyber Essentials)\s?[\d.\-()/:]+[a-z]?\b/gi,
  // FCA Handbook and similar references: SYSC 8.1.8R, SYSC 8.1.6-AR, SUP 15.3.8G, SYSC 15A.2.1R.
  /\b[A-Z]{2,6} \d+[A-Z]?(?:\.\d+[A-Z]?)+(?:-?[A-Z]{1,3})?\b/g,
  // Letter-digit codes: DCB0129, DCB0129/0160, NIS2, IL5, DSPT v8, A.5.23.
  /\b[A-Z]{2,}-?\d+[A-Za-z]?(?:\/\d+[A-Za-z]?)*\b/g,
  /\bv\d+(?:\.\d+)*\b/g,
  /\b[A-Z]\.\d+(?:\.\d+)+\b/g,
  // Dates last, so they don't eat the year inside 2016/679.
  new RegExp(`\\b\\d{1,2} ${MONTH}(?: \\d{4})?\\b`, 'g'),
  new RegExp(`\\b${MONTH} \\d{4}\\b`, 'g'),
  /\b\d{4}-\d{2}-\d{2}\b/g,
  /\b(?:19|20)\d{2}\b/g,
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

// Sentence ends, but not after abbreviations such as S.I., Art., No. or e.g.
const SENTENCE_BREAK =
  /(?<=[.!?]["')\]]?)(?<!\b(?:[A-Z]\.){1,3})(?<!\b(?:Art|No|Para|Sch|reg|vs|e\.g|i\.e|cf)\.)\s+(?=[A-Z0-9"'([*])/;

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
          .split(SENTENCE_BREAK);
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

// ---------- link once, refer back (Simon, 20 Dec 2026) ----------
// A source is linked once per section (## heading); a later sentence in that section that uses it refers back to it
// ("the same page says ...") without a link. A vendor profile is linked once per article; later mentions of a vendor
// already linked need no link. Table rows are reference rows and keep a link each.

export const MAX_READINGS = 2;
const OUR_READING = /\bour reading\b/gi;

const REFER_BACK =
  /\b(?:the same (?:page|source|guidance|document|act|standard|toolkit|policy|profile|regulation|section|framework|form|list|table|agreement|notice|report|terms)|(?:that|this|the) (?:page|guidance|document|toolkit|standard|act|regulation|agreement|profile|policy|framework|form|list|notice|report|terms) (?:also |further )?(?:says?|states?|records?|lists?|adds?|notes?|sets?|requires?|describes?|names?|gives?|shows?)|(?:it|they) (?:also |further )?(?:says?|states?|records?|lists?|adds?|notes?|sets?|requires?|describes?|names?|gives?|shows?)|its (?:profile|page|guidance|documentation|terms|website))\b/i;

const sectionsOf = (body) => {
  const out = [{ heading: '(introduction)', text: '' }];
  for (const line of body.split('\n')) {
    const h = line.match(/^##\s+(.+?)\s*#*\s*$/);
    if (h) out.push({ heading: h[1], text: '' });
    else out[out.length - 1].text += `${line}\n`;
  }
  return out;
};

const proseSentences = (para) =>
  para
    .split('\n')
    .filter((l) => l.trim() && !/^\s*#/.test(l))
    .map((l) => l.replace(/^\s*(?:[-*+]|\d+\.|>)\s+/, ''))
    .join(' ')
    .split(SENTENCE_BREAK)
    .map((x) => x.trim())
    .filter((x) => x && !x.startsWith('<'));

const isTable = (para) =>
  /^\s*\|/.test(para.split('\n').find((l) => l.trim()) ?? '');

const vendorProfile = (url) => url.match(/^\/vendors\/([a-z0-9-]+)\/?$/)?.[1];

function vendorsLinked(sentence, vendors) {
  const out = new Set();
  for (const m of sentence.matchAll(/\]\(([^)\s]+)\)/g)) {
    const slug = vendorProfile(m[1]);
    for (const v of vendors) {
      if (slug && v.slug === slug) out.add(v);
      const host = hostOf(m[1]);
      const vh = hostOf(v.url);
      if (host && vh && onDomain(host, registrable(vh))) out.add(v);
    }
  }
  return out;
}

const claimOf = (s, terms, vendors) => {
  let plain = stripMarkdown(s);
  const named = vendors.filter((_, i) => terms[i].some((re) => re.test(plain)));
  for (const re of NOT_CLAIMS) plain = plain.replace(re, ' ');
  return { named, numeric: /\d/.test(plain) };
};

function sourcingFailures(body, vendors) {
  const failures = [];
  const terms = vendors.map((v) => vendorTerms([v]));
  const linkedVendors = new Set();
  const profileLinks = new Map();
  for (const { heading, text } of sectionsOf(body)) {
    const seen = new Map();
    let sectionLinked = false;
    for (const para of text.split(/\n\s*\n/)) {
      if (!para.trim()) continue;
      if (isTable(para)) {
        const rows = para
          .split('\n')
          .filter((l) => l.trim() && !/^\s*\|[\s|:-]+\|\s*$/.test(l))
          .slice(1);
        for (const r of rows) {
          const c = claimOf(r, terms, vendors);
          if ((c.numeric || c.named.length) && !hasLink(r))
            failures.push(
              `unsourced claim (no link in the row): "${r.slice(0, 200)}"`,
            );
        }
        continue;
      }
      for (const s of proseSentences(para)) {
        for (const m of s.matchAll(LINK)) {
          const u = m[2] ?? m[3];
          seen.set(normUrl(u), (seen.get(normUrl(u)) ?? 0) + 1);
        }
        for (const m of s.matchAll(/\]\((\/vendors\/[a-z0-9-]+\/?)\)/g)) {
          const k = `/vendors/${vendorProfile(m[1])}/`;
          profileLinks.set(k, (profileLinks.get(k) ?? 0) + 1);
        }
        const c = claimOf(s, terms, vendors);
        const linked = hasLink(s);
        if (!linked && (c.numeric || c.named.length)) {
          const vendorsOk = c.named.every((v) => linkedVendors.has(v));
          const numberOk =
            !c.numeric || (sectionLinked && REFER_BACK.test(stripMarkdown(s)));
          if (!vendorsOk || !numberOk)
            failures.push(
              `unsourced claim (no link, and it doesn't refer back to a source linked earlier in this section${vendorsOk ? '' : ', or names a vendor not linked earlier'}): "${s.slice(0, 200)}"`,
            );
        }
        for (const v of vendorsLinked(s, vendors)) linkedVendors.add(v);
        if (linked) sectionLinked = true;
      }
    }
    for (const [u, n] of seen)
      if (n > 1 && /^https?:/.test(u))
        failures.push(
          `${u} linked ${n} times in section "${heading}": link a source once per section and refer back to it`,
        );
  }
  for (const [k, n] of profileLinks)
    if (n > 1)
      failures.push(
        `vendor profile ${k} linked ${n} times: link each vendor once per article`,
      );
  return failures;
}

// ---------- dated facts (Simon, 20 Dec 2026) ----------
// A deadline or effective date carries "as of <date>" and a dated_facts entry, so the verification desk re-checks it
// within 7 days of the date.
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const FULL_DATE = new RegExp(
  `\\b(\\d{1,2}) (${MONTH}) (\\d{4})\\b|\\b(${MONTH}) (\\d{4})\\b|\\b(\\d{4})-(\\d{2})-(\\d{2})\\b`,
  'g',
);
const READ_DATE = new RegExp(
  `\\b(?:read|checked|accessed|verified|retrieved|last edited|updated|published|dated|as of|as at)(?: on)? (?:\\d{1,2} ${MONTH} \\d{4}|${MONTH} \\d{4}|\\d{4}-\\d{2}-\\d{2})`,
  'gi',
);
// "the November 2024 update" names a version; it isn't a deadline.
const VERSION_NAME = new RegExp(
  `\\b(?:\\d{1,2} )?${MONTH} \\d{4} (?:update|version|edition|text|release|revision|amendments?)\\b`,
  'gi',
);
const AS_OF = new RegExp(
  `\\bas (?:of|at) (?:\\d{1,2} ${MONTH} \\d{4}|\\d{4}-\\d{2}-\\d{2})`,
  'i',
);
const DEADLINE =
  /\b(?:deadlines?|due|by|from|until|before|after|effective|expir\w*|onwards|in force|takes? effect|appl(?:y|ies) from|no longer|retir\w*|ends?|closes?|starts?|begins?|deprecat\w*|sunset|withdrawn|replaced)\b/i;

const iso = (m) => {
  const pad = (n) => String(n).padStart(2, '0');
  if (m[1]) return `${m[3]}-${pad(MONTHS.indexOf(m[2]) + 1)}-${pad(m[1])}`;
  if (m[4]) return `${m[5]}-${pad(MONTHS.indexOf(m[4]) + 1)}`;
  return `${m[6]}-${m[7]}-${m[8]}`;
};

export function datedFacts(body) {
  const out = [];
  for (const para of body.split(/\n\s*\n/)) {
    const units = isTable(para)
      ? para.split('\n').filter((l) => l.trim())
      : proseSentences(para);
    for (const s of units) {
      const plain = stripMarkdown(s);
      const rest = plain.replace(READ_DATE, ' ').replace(VERSION_NAME, ' ');
      const dates = [...rest.matchAll(FULL_DATE)].map(iso);
      if (dates.length && DEADLINE.test(rest))
        out.push({ sentence: s, dates, asOf: AS_OF.test(plain) });
    }
  }
  return out;
}

// ---------- prices (Simon, 1 Jan 2027) ----------
// Every amount of money on an article or guide is in the quote of a `prices` entry, or worked out from one (`gives`), and
// the day it was read is shown in the text. The daily fact check then looks for each quote again. A comparison page prints that
// day itself, from the same entries (Simon, 1 Jan 2027).
const AMOUNT = /[$£€]\s?\d[\d,]*(?:\.\d+)?/g;
const amounts = (s) =>
  [...String(s).matchAll(AMOUNT)].map((m) => ({
    shown: m[0].replace(/,$/, ''),
    key: m[0][0] + Number(m[0].slice(1).replace(/,/g, '')),
  }));
const inWords = (isoDay) => {
  const [y, m, d] = String(isoDay).split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
};

export function priceFailures(front, body, { pair = false } = {}) {
  const entries = front.prices ?? [];
  const known = new Set(
    entries.flatMap((e) =>
      [e.quote, ...(e.gives ?? [])].flatMap(amounts).map((a) => a.key),
    ),
  );
  const missing = new Set(
    amounts(body)
      .filter((a) => !known.has(a.key))
      .map((a) => a.shown),
  );
  return [
    ...[...missing].map(
      (a) =>
        `price ${a} not listed in prices (as_of, source, quote, or gives for a worked figure), so it can't be re-checked`,
    ),
    ...[...new Set(pair ? [] : entries.map((e) => inWords(e.as_of)))]
      .filter((day) => !body.replace(/\s+/g, ' ').includes(day))
      .map(
        (day) => `prices read on ${day}, but the text doesn't show that date`,
      ),
  ];
}

/**
 * @param {string} text the article or guide file, frontmatter included
 * @param {{name: string, short_name?: string, url: string}[]} vendors
 * @param {{retrofit?: boolean, pair?: boolean}} [opts] pair: a written comparison, whose page prints
 *   the day its prices were read; computed: the amounts between ptu markers have been checked against the recorded prices;
 *   retrofit: an existing page brought up to the rules needs
 *   MIN_PRIMARY_RETROFIT sources and no mapping table (Simon, 20 Dec 2026)
 */
export function checkArticle(text, vendors, opts = {}) {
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
  const minPrimary = opts.retrofit ? MIN_PRIMARY_RETROFIT : MIN_PRIMARY;
  if (primary.length < minPrimary)
    failures.push(
      `only ${primary.length} distinct primary sources (need ${minPrimary}${opts.retrofit ? ' for an existing page' : ''}); press, aggregators and comparison sites don't count`,
    );

  const component = DATASET_COMPONENTS.some(
    (c) =>
      new RegExp(`^import ${c} from`, 'm').test(rawBody) &&
      new RegExp(`<${c}\\b`).test(body),
  );
  if (!opts.retrofit && !component && !mappingTableOk(body, vendors))
    failures.push(
      'nothing new: embed a dataset component or a regulation mapping table with every row linked to its clause',
    );

  failures.push(...sourcingFailures(body, vendors));

  const readings = [...body.matchAll(OUR_READING)].length;
  if (readings > MAX_READINGS)
    failures.push(
      `${readings} "our reading" judgements (at most ${MAX_READINGS}); source the rest or cut them`,
    );

  const dated = datedFacts(body);
  const listed = (front.dated_facts ?? []).map((d) => String(d.date));
  for (const d of dated) {
    if (!d.asOf)
      failures.push(
        `dated fact without "as of <date>": "${d.sentence.slice(0, 200)}"`,
      );
    for (const date of d.dates)
      if (
        !listed.some(
          (l) => l === date || date.startsWith(l) || l.startsWith(date),
        )
      )
        failures.push(
          `dated fact ${date} not listed in dated_facts (date, as_of, source, quote), so the verification desk can't re-check it`,
        );
  }
  for (const d of front.dated_facts ?? [])
    if (!d.source || !d.quote || !d.as_of)
      failures.push(
        `dated_facts entry ${d.date} needs as_of, source and quote`,
      );

  failures.push(
    ...priceFailures(front, body, opts).filter(
      (f) =>
        !opts.computed ||
        !f.startsWith('price $') ||
        priceFailures(
          front,
          cleanBody(withoutComputed(rawBody)),
          opts,
        ).includes(f),
    ),
  );

  const testing = body.match(TESTING);
  if (testing && !/\]\(\/methods\//.test(body))
    failures.push(
      `first-person testing ("${testing[0]}") without a published method under /methods/`,
    );

  return {
    ok: failures.length === 0,
    failures,
    primary,
    readings,
    datedFacts: [...new Set(dated.flatMap((d) => d.dates))],
  };
}
