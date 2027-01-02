// The buyer shortlist (/shortlist/ and the MCP tool build_shortlist; Simon, 24 Dec 2026): requirements in, and for each
// vendor what the published record shows, what is unconfirmed, the source of each fact and the questions to ask. Pure,
// and used by the browser, the edge Worker and the tests, so the three can't disagree. It never ranks, scores or
// recommends: vendors are in alphabetical order inside three groups that say only what the evidence covers.

import { CERTS, ISOLATION_LEVELS } from '../schemas/enums.mjs';
import {
  AREAS,
  BLOCS,
  COUNTRIES,
  covers,
  jurisdictionName,
} from '../schemas/jurisdictions.mjs';
import { companyWords } from './companies.mjs';
import {
  CERT_LABELS,
  certLevelLabel,
  isolationLabel,
  reportWords,
} from './labels.mjs';
import { isRechecking, RECHECKING_NOTE, recordWithoutLate } from './late.mjs';

export const PLACES = [...Object.keys(COUNTRIES), ...Object.keys(BLOCS)];
export const DATA_REGIONS = [
  ...PLACES,
  ...Object.keys(AREAS).filter((a) => a !== 'GLOBAL'),
];
// /editorial-policy/#what-qualifies: from the first level up, hardware is reserved for one customer.
export const DEDICATED_LEVELS = ISOLATION_LEVELS.filter(
  (l) => !['provisioned-throughput', 'reserved-throughput'].includes(l),
);
const CONTRACTS = ['HIPAA_BAA', 'GDPR_DPA'];

export const GROUPS = [
  {
    id: 'met',
    title: 'Evidence found for every requirement',
    text: 'Our sources support each requirement. Some certificates cover the whole company rather than the product; that is marked.',
  },
  {
    id: 'unconfirmed',
    title: 'Something is unconfirmed',
    text: "At least one requirement could not be confirmed from a public source. That doesn't mean the answer is no: ask.",
  },
  {
    id: 'not_met',
    title: "A documented fact doesn't match",
    text: "At least one requirement conflicts with what the vendor documents. Check it hasn't changed before ruling a vendor out.",
  },
];
export const ORDER =
  'Alphabetical by vendor name. Not a ranking, a score or a recommendation.';
export const UNKNOWN_NOTE =
  '"Not verified" means we could not confirm it from a public primary source. It never means no.';

/**
 * @typedef {{ data_region?: string, certifications?: string[], dedicated_hardware?: boolean, parent_jurisdiction?: string,
 *   avoid_parent_jurisdiction?: string, contract_evidence_only?: boolean, published_prices?: boolean }} Requirements
 */

/** The requirements in plain words, in the order they are checked. @param {Requirements} r */
export function requirementLabels(r) {
  const out = [];
  if (r.data_region)
    out.push(
      `Data kept in ${place(r.data_region)}${r.contract_evidence_only ? ', in contract terms' : ''}`,
    );
  if (r.dedicated_hardware) out.push('Dedicated hardware');
  for (const c of r.certifications ?? [])
    out.push(
      `${CERT_LABELS[c]}${r.contract_evidence_only ? ', backed by a certificate, report or contract' : ''}`,
    );
  if (r.parent_jurisdiction)
    out.push(
      `Parent company, or the company you sign with, in ${place(r.parent_jurisdiction)}`,
    );
  if (r.avoid_parent_jurisdiction)
    out.push(
      `No company you sign with, or parent, in ${place(r.avoid_parent_jurisdiction)}`,
    );
  if (r.published_prices) out.push('Published prices');
  return out;
}

const THE = new Set(['GB', 'US', 'NL', 'EU']);
/** "the United Kingdom", "France" @param {string} code */
const place = (code) =>
  `${THE.has(code) ? 'the ' : ''}${jurisdictionName(code)}`;

const cite = (level, url, checked, extra = {}) => ({
  evidence_level: level,
  source_url: url ?? null,
  checked: checked ?? null,
  ...extra,
});
const sourceOf = (v, field) => {
  const s = v.sources
    .filter((x) => x.field === field)
    .sort((a, b) => b.verified.localeCompare(a.verified))[0];
  return s ? [s.url, s.verified] : [null, null];
};
const NONE = cite('unknown', null, null);

function dataRegion(v, code, contractOnly) {
  const where = place(code);
  const listed = v.regions.some((r) => covers(code, r));
  const [url, on] = sourceOf(v, 'regions');
  const evidence = [];
  if (v.regions.length) evidence.push(cite('not graded', url, on));
  const names = v.regions.map(jurisdictionName).join(', ');
  const ask = `Will you commit in the contract to keep our prompts, outputs, logs and backups in ${where} for ${v.name}, and tell us who can access them from elsewhere?`;
  const res = v.data_residency;
  if (!listed) {
    if (!v.regions.length || v.regions.includes('GLOBAL') || inside(code, v))
      return [
        'unconfirmed',
        v.regions.length
          ? `Regions documented: ${names}. ${cap(where)} isn't named separately.`
          : isRechecking(v, 'regions')
            ? RECHECKING_NOTE
            : 'Regions not verified.',
        evidence,
        `Can you run ${v.name} in ${where}? ${ask}`,
      ];
    return [
      'not_met',
      `Regions documented: ${names}.`,
      evidence,
      `Do you now offer ${v.name} in ${where}?`,
    ];
  }
  if (res.level !== 'unknown') {
    const same = evidence.findIndex((e) => e.source_url === res.evidence_url);
    if (same >= 0) evidence.splice(same, 1);
    evidence.push(cite(res.level, res.evidence_url, res.verified));
  }
  if (res.level === 'contractual')
    return [
      'met',
      `Runs in ${where}, and its contract terms commit to keeping data in a chosen region.`,
      evidence,
      `Does your residency commitment cover ${where}, and prompts, outputs, logs, backups and support access for ${v.name}?`,
    ];
  if (res.level === 'stated')
    return [
      contractOnly ? 'unconfirmed' : 'met',
      `Runs in ${where}. Data staying in a chosen region is stated on its own pages, not in contract terms we found.`,
      evidence,
      ask,
    ];
  return [
    'unconfirmed',
    isRechecking(v, 'sovereignty.data_residency_guarantee')
      ? `Runs in ${where}. Whether data is kept there: ${RECHECKING_NOTE.toLowerCase()}`
      : `Runs in ${where}, but we couldn't verify a commitment to keep data there.`,
    evidence,
    ask,
  ];
}
// A vendor that lists only the EU/EEA may well have capacity in the one member country asked for.
const inside = (code, v) =>
  v.regions.some((r) => r !== code && covers(r, code));
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function dedicated(v) {
  const l = v.isolation.level;
  const ask = `Which hardware is reserved for us alone with ${v.name}, on which plan, and what is still shared (network, control plane, logs, support access)?`;
  if (l === 'unknown')
    return [
      'unconfirmed',
      isRechecking(v, 'isolation')
        ? RECHECKING_NOTE
        : 'Isolation not verified.',
      [NONE],
      ask,
    ];
  const e = [
    cite('not graded', v.isolation.evidence_url, v.isolation.verified),
  ];
  const says = `Most isolated option documented: ${isolationLabel(l).toLowerCase()}.`;
  return DEDICATED_LEVELS.includes(l)
    ? [
        'met',
        `${says}${['isolated-network', 'customer-vpc'].includes(l) ? ' Our levels place that above dedicated GPUs, so confirm the hardware itself.' : ''} Cheaper options may share hardware.`,
        e,
        ask,
      ]
    : [
        'not_met',
        `${says} The vendor doesn't say which hardware serves it.`,
        e,
        ask,
      ];
}

function certification(v, cert, contractOnly) {
  const name = CERT_LABELS[cert];
  const contract = CONTRACTS.includes(cert);
  const doc = contract ? 'agreement' : 'certificate or report';
  const c = v.compliance.find((x) => x.cert === cert);
  if (!c)
    return [
      'unconfirmed',
      isRechecking(v, `compliance.${cert}`) ? RECHECKING_NOTE : 'Not verified.',
      [NONE],
      contract
        ? `Will you sign a ${name} that covers ${v.name}?`
        : `Do you hold ${name} for ${v.name}? Please send the ${doc} and its scope.`,
    ];
  const e = [
    cite(c.level, c.evidence_url, c.verified, {
      scope: c.scope,
      ...(c.condition && { condition: c.condition }),
      ...(c.scope_note && { scope_note: c.scope_note }),
    }),
  ];
  const found = `${certLevelLabel(c.level)}${c.condition ? `, ${c.condition}` : ''}. ${
    {
      product: 'The source names this product.',
      service:
        'The source names the service this product is part of, not the product.',
      company: "The source covers the company; it doesn't name this product.",
      unclear: 'The source leaves it unclear whether this product is covered.',
    }[c.scope]
  }${c.report ? ` ${reportWords(c)}` : ''}`;
  const ask = contract
    ? `Does your ${name} cover ${v.name}${c.condition ? `, and does this condition apply to us: ${c.condition}` : ''}?`
    : `Is ${v.name} inside the scope of your ${name} ${doc}? Please send the scope statement.`;
  const short = contractOnly && c.level !== 'contractual';
  return [
    c.scope === 'unclear' || short ? 'unconfirmed' : 'met',
    found,
    e,
    ask,
  ];
}

function parent(v, code, avoid) {
  const p = v.parent_jurisdiction;
  const ask = `Which company in your group signs our contract, which can access our data, and under which country's law?`;
  if (p === 'unknown')
    return [
      'unconfirmed',
      isRechecking(v, 'sovereignty.parent_jurisdiction')
        ? RECHECKING_NOTE
        : 'Parent company not verified.',
      [NONE],
      ask,
    ];
  const inPlace = covers(code, p);
  const [url, on] = sourceOf(v, 'sovereignty.parent_jurisdiction');
  return [
    inPlace === avoid ? 'not_met' : 'met',
    v.company ? companyWords(v.company) : `Parent company in ${place(p)}.`,
    [cite('not graded', url, on)],
    ask,
  ];
}

function prices(v) {
  const p = v.pricing;
  const ask = `What is the full price for ${v.name} at our volume, including minimum commitment, storage and network charges?`;
  const e = p.evidence_url
    ? [cite('not graded', p.evidence_url, p.verified)]
    : [NONE];
  if (p.public === true)
    return ['met', `Prices published. ${p.model}.`, e, ask];
  if (p.public === false)
    return ['not_met', 'No published prices for this service.', e, ask];
  return [
    'unconfirmed',
    isRechecking(v, 'pricing')
      ? RECHECKING_NOTE
      : 'Published prices not verified.',
    e,
    ask,
  ];
}

/**
 * @param {{ version: string, vendors: any[] }} dataset
 * @param {Requirements} r
 * @param {string} today YYYY-MM-DD
 */
export function buildShortlist(dataset, r, today) {
  const labels = requirementLabels(r);
  if (!labels.length) throw new Error('Give at least one requirement.');
  const vendors = dataset.vendors
    .map((v) => recordWithoutLate(v, today))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'))
    .map((v) => {
      /** @type {[string, string, any[], string][]} */
      const rows = [];
      if (r.data_region)
        rows.push(dataRegion(v, r.data_region, r.contract_evidence_only));
      if (r.dedicated_hardware) rows.push(dedicated(v));
      for (const c of r.certifications ?? [])
        rows.push(certification(v, c, r.contract_evidence_only));
      if (r.parent_jurisdiction)
        rows.push(parent(v, r.parent_jurisdiction, false));
      if (r.avoid_parent_jurisdiction)
        rows.push(parent(v, r.avoid_parent_jurisdiction, true));
      if (r.published_prices) rows.push(prices(v));
      const findings = rows.map(([status, finding, evidence, question], i) => ({
        requirement: labels[i],
        status,
        finding,
        evidence,
        question,
      }));
      const has = (s) => findings.some((f) => f.status === s);
      return {
        slug: v.slug,
        name: v.name,
        profile_url: v.profile_url,
        last_verified: v.last_verified,
        group: has('not_met')
          ? 'not_met'
          : has('unconfirmed')
            ? 'unconfirmed'
            : 'met',
        findings,
        questions: [...new Set(findings.map((f) => f.question))],
      };
    });
  return {
    created: today,
    data_version: dataset.version,
    requirements: labels,
    order: ORDER,
    unknown_note: UNKNOWN_NOTE,
    vendors,
  };
}

// ---------- typed requirements ----------
const RULES = [
  [/\bsoc\s*-?\s*2\b/, { cert: 'SOC2_TYPE2' }],
  [/\bsoc\s*-?\s*3\b/, { cert: 'SOC3' }],
  [/\biso\s*(\/?\s*iec)?\s*-?\s*27001\b/, { cert: 'ISO27001' }],
  [/\bhipaa\b|\bbaa\b/, { cert: 'HIPAA_BAA' }],
  [/\bgdpr\b|\bdpa\b/, { cert: 'GDPR_DPA' }],
  [/\bc5\b/, { cert: 'C5' }],
  [/\bsecnumcloud\b/, { cert: 'SecNumCloud' }],
  [/\bfed\s*ramp\b/, { cert: 'FEDRAMP' }],
  [
    /\b(dedicated|single[- ]tenant|isolated|own|private)\b.*\b(hardware|gpus?|nodes?|servers?|machines?)\b|\bsingle[- ]tenan(t|cy)\b|\bbare metal\b/,
    { dedicated_hardware: true },
  ],
  [/\b(published|public|list|transparent)\s+pric/, { published_prices: true }],
  [
    /\bcontract(ual)?\s+(evidence|terms|proof|commitments?)\b/,
    { contract_evidence_only: true },
  ],
];
const PLACE_WORDS = [
  [/\b(uk|u\.k\.|united kingdom|britain|british|england)\b/, 'GB'],
  [/\b(eu|eea|europe|european)\b/, 'EU'],
  [/\b(usa|united states|american?)\b|\bu\.s\./, 'US'],
  [/\b(france|french)\b/, 'FR'],
  [/\b(netherlands|dutch)\b/, 'NL'],
  [/\b(switzerland|swiss)\b/, 'CH'],
  [/\b(austrian?)\b/, 'AT'],
  [/\b(luxembourg)\b/, 'LU'],
  [/\b(apac|asia)\b/, 'APAC'],
];
/** Every place a text names that our data has a code for. @param {string} text @returns {string[]} */
export function placesIn(text) {
  const p = text.toLowerCase();
  const found = PLACE_WORDS.filter(([re]) => re.test(p)).map(([, c]) => c);
  if (/\bUS\b/.test(text) && !found.includes('US')) found.push('US');
  return found;
}
const NEGATIVE = /\b(no|not|non|without|avoid|outside|never|except)\b/;
const PARENT =
  /\b(parent|owned|owner|ownership|company|companies|vendor|provider|headquartered|jurisdiction)\b/;
const DATA =
  /\b(data|region|residency|resident|hosted|hosting|stays?|kept|located|location|storage|only)\b/;

/**
 * Read typed requirements such as "UK data, HIPAA, dedicated hardware". Fixed rules, no AI: whatever a piece doesn't
 * plainly say is returned in `unread`, never guessed.
 * @param {string} text
 * @returns {{ requirements: Requirements, unread: string[] }}
 */
export function readRequirements(text) {
  /** @type {any} */
  const r = {};
  const certs = new Set();
  const unread = [];
  const pieces = String(text ?? '')
    .slice(0, 500)
    .split(/[,;\n+]|\band\b|\bplus\b|\bwith\b|&/i)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const piece of pieces) {
    const p = piece.toLowerCase();
    const places = PLACE_WORDS.filter(([re]) => re.test(p)).map(([, c]) => c);
    // "US" only in capitals: "us" is a word.
    if (/\bUS\b/.test(piece) && !places.includes('US')) places.push('US');
    if (NEGATIVE.test(p)) {
      const ok =
        PARENT.test(p) &&
        places.length === 1 &&
        PLACES.includes(places[0]) &&
        !r.avoid_parent_jurisdiction;
      if (ok) r.avoid_parent_jurisdiction = places[0];
      else unread.push(piece);
      continue;
    }
    let read = false;
    for (const [re, sets] of RULES) {
      if (!re.test(p)) continue;
      read = true;
      if (sets.cert) certs.add(sets.cert);
      else Object.assign(r, sets);
    }
    if (places.length === 1) {
      const key =
        PARENT.test(p) && !DATA.test(p) ? 'parent_jurisdiction' : 'data_region';
      const fits = key === 'data_region' || PLACES.includes(places[0]);
      if (fits && (!r[key] || r[key] === places[0])) r[key] = places[0];
      else {
        unread.push(piece);
        continue;
      }
      read = true;
    } else if (places.length > 1) {
      unread.push(piece);
      continue;
    }
    if (!read) unread.push(piece);
  }
  if (certs.size) r.certifications = CERTS.filter((c) => certs.has(c));
  return { requirements: r, unread };
}

// ---------- the link that brings a shortlist back ----------
// Kept after the "#", which browsers never send, so what a reader asks for doesn't reach the site or its host.
const LINK = {
  data: 'data_region',
  parent: 'parent_jurisdiction',
  avoid: 'avoid_parent_jurisdiction',
};
const FLAGS = {
  dedicated: 'dedicated_hardware',
  contract: 'contract_evidence_only',
  prices: 'published_prices',
};
/** @param {Requirements} r */
export function toHash(r) {
  const p = new URLSearchParams();
  for (const [k, f] of Object.entries(LINK)) if (r[f]) p.set(k, r[f]);
  if (r.certifications?.length) p.set('certs', r.certifications.join('.'));
  for (const [k, f] of Object.entries(FLAGS)) if (r[f]) p.set(k, '1');
  return p.toString();
}
/** Only values the dataset uses come back. @param {string} hash @returns {Requirements} */
export function fromHash(hash) {
  const p = new URLSearchParams(String(hash).replace(/^#/, ''));
  /** @type {any} */
  const r = {};
  for (const [k, f] of Object.entries(LINK)) {
    const v = p.get(k);
    if (v && (k === 'data' ? DATA_REGIONS : PLACES).includes(v)) r[f] = v;
  }
  const certs = (p.get('certs') ?? '').split('.');
  const known = CERTS.filter((c) => certs.includes(c));
  if (known.length) r.certifications = known;
  for (const [k, f] of Object.entries(FLAGS)) if (p.get(k) === '1') r[f] = true;
  return r;
}

// ---------- what has changed since a link was made ----------
// The link carries the day it was made and a short code for each vendor's answers that day, so nothing is stored
// anywhere else. The codes are made from the facts, not our wording, so rewording a page never looks like a change.
/** The change-log fields behind each requirement, in the order of requirementLabels. @param {Requirements} r */
const requirementFields = (r) => [
  ...(r.data_region
    ? [['sovereignty.data_residency_guarantee', 'regions']]
    : []),
  ...(r.dedicated_hardware ? [['isolation']] : []),
  ...(r.certifications ?? []).map((c) => [`compliance.${c}`]),
  ...(r.parent_jurisdiction ? [['sovereignty.parent_jurisdiction']] : []),
  ...(r.avoid_parent_jurisdiction ? [['sovereignty.parent_jurisdiction']] : []),
  ...(r.published_prices ? [['pricing']] : []),
];
const factBehind = (v, fields, r) => {
  const f = fields[0];
  if (f === 'isolation') return v.isolation.level;
  if (f === 'pricing') return [v.pricing.public, v.pricing.model];
  if (f === 'sovereignty.parent_jurisdiction') return v.parent_jurisdiction;
  if (f.startsWith('compliance.')) {
    const c = v.compliance.find((x) => x.cert === f.slice(11));
    // Whether we have seen its report is our own reading, not news from the vendor.
    const level = c?.level === 'on_request' ? 'contractual' : c?.level;
    return c ? [level, c.scope, c.condition ?? ''] : null;
  }
  return [
    v.data_residency.level,
    v.regions.some((x) => covers(r.data_region, x)),
  ];
};
// FNV-1a, cut to three characters: short enough for a link, long enough to show a difference.
const code = (value) => {
  let h = 0x811c9dc5;
  for (const ch of JSON.stringify(value))
    h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0;
  return (h % 46656).toString(36).padStart(3, '0');
};
// An answer being re-checked isn't a change by the vendor or by us, now or when it comes back.
const LATE = 'zzz';
const LETTER = { met: 'm', unconfirmed: 'u', not_met: 'x' };
const STATUS_OF = { m: 'met', u: 'unconfirmed', x: 'not_met' };

/** The part of a link that remembers today's answers. @param {any} dataset @param {Requirements} r @param {string} today */
export function toSnapshot(dataset, r, today) {
  const fields = requirementFields(r);
  const was = buildShortlist(dataset, r, today)
    .vendors.map((x) => {
      const v = recordWithoutLate(
        dataset.vendors.find((d) => d.slug === x.slug),
        today,
      );
      const late = (i) => fields[i].some((f) => isRechecking(v, f));
      return (
        code(x.slug) +
        x.findings
          .map((f, i) =>
            late(i)
              ? `u${LATE}`
              : LETTER[f.status] + code(factBehind(v, fields[i], r)),
          )
          .join('')
      );
    })
    .join('');
  return `made=${today}&was=${was}`;
}

/**
 * The day a link was made and its answers that day. `vendors` is null when the link has only a date (or its answers are
 * damaged); then the change log alone says what moved. No valid date: null.
 * @param {string} hash @returns {{ made: string, vendors: Map<string, string[]> | null } | null}
 */
export function readSnapshot(hash) {
  const p = new URLSearchParams(String(hash).replace(/^#/, ''));
  const made = p.get('made') ?? '';
  const was = p.get('was') ?? '';
  const n = requirementFields(fromHash(hash)).length;
  if (!n || !/^20\d\d-\d\d-\d\d$/.test(made) || Number.isNaN(Date.parse(made)))
    return null;
  if (
    was.length > 20_000 ||
    !new RegExp(`^([a-z0-9]{3}([mux][a-z0-9]{3}){${n}})+$`).test(was)
  )
    return { made, vendors: null };
  const size = 3 + 4 * n;
  const vendors = new Map();
  for (let i = 0; i < was.length; i += size)
    vendors.set(
      was.slice(i, i + 3),
      was.slice(i + 3, i + size).match(/.{4}/g) ?? [],
    );
  return { made, vendors };
}

// Kept apart, so our own corrections never read as a vendor changing its story (Simon, 28 Dec 2026).
export const CAUSE_GROUPS = [
  {
    cause: 'vendor',
    title: "The vendor's evidence changed",
    text: "The vendor's own pages or terms now say something different.",
  },
  {
    cause: 'record',
    title: 'We corrected our own record',
    text: 'We checked again, graded differently or added something we had missed. The vendor may not have changed anything.',
  },
  {
    cause: null,
    title: 'Changed, cause not known',
    text: "Our log doesn't say whether the vendor changed or we did.",
  },
];

/**
 * What differs today from the answers a link remembers, each with who changed.
 * @param {any} dataset @param {any[]} changes rows of changes.json, newest first
 * @param {Requirements} r @param {{ made: string, vendors: Map<string, string[]> | null }} then @param {string} today
 */
export function changedSince(dataset, changes, r, then, today) {
  const fields = requirementFields(r);
  const now = readSnapshot(
    `#${toHash(r)}&${toSnapshot(dataset, r, today)}`,
  )?.vendors;
  const changed = [];
  const added = [];
  for (const v of buildShortlist(dataset, r, today).vendors) {
    const name = { name: v.name, profile_url: v.profile_url };
    const before = then.vendors?.get(code(v.slug));
    const isNew = then.vendors
      ? !before
      : changes.some(
          (c) =>
            c.vendor === v.slug && c.type === 'added' && c.date > then.made,
        );
    if (isNew) {
      added.push(name);
      continue;
    }
    v.findings.forEach((f, i) => {
      const today_ = now?.get(code(v.slug))?.[i];
      if (before?.[i] === `u${LATE}` || today_ === `u${LATE}`) return;
      const logged = changes.filter(
        (c) => c.vendor === v.slug && fields[i].includes(c.field),
      );
      // A link's own day is included only when its answers prove something moved.
      const rows = logged.filter((c) =>
        before ? c.date >= then.made : c.date > then.made,
      );
      if (before ? before[i] === today_ : !rows.length) return;
      const about = rows.length ? rows : logged.slice(0, 1);
      const causes = about.map((c) => c.cause ?? null);
      const cause = causes.includes('vendor')
        ? 'vendor'
        : !causes.length || causes.includes(null)
          ? null
          : 'record';
      const row = about.find((c) => (c.cause ?? null) === cause);
      changed.push({
        ...name,
        requirement: f.requirement,
        cause,
        before: before ? STATUS_OF[before[i][0]] : null,
        now: f.status,
        finding: f.finding,
        date: row?.date ?? null,
        source_url: row?.source_url ?? null,
      });
    });
  }
  const gone = changes.filter(
    (c) =>
      c.type === 'removed' &&
      c.field === null &&
      !dataset.vendors.some((v) => v.slug === c.vendor) &&
      (then.vendors ? then.vendors.has(code(c.vendor)) : c.date > then.made),
  );
  return {
    made: then.made,
    changed,
    added,
    removed: gone.map((c) => ({ slug: c.vendor, date: c.date })),
  };
}
