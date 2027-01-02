// Markdown twins of the vendor, jurisdiction, guide and methodology pages, for agents and LLM tools. Built from the
// same data the HTML templates read (vendor YAML, pricing sheets, guide files, the rendered methodology page), with
// every fact's source URL and check date, and gaps written as "Not verified" (unconfirmed, never "no").
// Served as /<path>.md with X-Robots-Tag: noindex (public/_headers, worker/index.mjs).

import { blogMarkdown } from './blog-statements.mjs';
import { buildDay } from './build-day.mjs';
import {
  lookedWords,
  OWNED_BY,
  ownerWords,
  SIGNS_WITH,
  signsWords,
} from './companies.mjs';
import {
  CATEGORY_LABELS,
  CERT_LABELS,
  certValue,
  deploymentLabel,
  displayName,
  evidenceLevelLabel,
  isolationLabel,
  jurisdictionName,
  NOT_VERIFIED,
  regionLabel,
  renameLine,
  reportWords,
  sourceFieldLabel,
} from './labels.mjs';
import {
  isLate,
  isRechecking,
  RECHECKING,
  RECHECKING_WHY,
  recheckedCerts,
} from './late.mjs';
import { perGpuHour, publishedPrice } from './pricing.mjs';
import { sharedPartsMarkdown } from './shared-parts.mjs';

export const SITE = 'https://singletenant.ai';
const UNKNOWN_NOTE =
  '"Not verified" means the fact could not be confirmed from a primary source on the check date. It does not mean "no".';

export { markdownPath } from './markdown-path.mjs';

/** One table cell: no pipes or line breaks may escape it. */
export const cell = (v) =>
  String(v ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\s*\n\s*/g, ' ')
    .trim();

const OFFER_LABELS = {
  dedicated: 'Dedicated',
  serverless: 'Serverless',
  spot: 'Spot',
  reserved: 'Reserved',
};
const link = (url) => (url ? `[${new URL(url).hostname}](${url})` : '');
const table = (head, rows) =>
  [
    `| ${head.join(' | ')} |`,
    `| ${head.map(() => '---').join(' | ')} |`,
    ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`),
  ].join('\n');

/** Display value of a pricing fact, exactly as the HTML profile shows it. */
export const factValue = (val) => {
  if (val === 'unknown') return NOT_VERIFIED;
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  return val;
};

/** The facts both the HTML profile and its twin must show, with evidence: the parity test checks these. */
export const vendorFacts = (d) => {
  const p = d.pricing;
  const i = d.isolation;
  const s = d.sovereignty;
  const or = (field, value) => (isRechecking(d, field) ? RECHECKING : value);
  return [
    {
      section: 'Pricing',
      label: 'Pricing model',
      value: or('pricing', factValue(p.model)),
      url: p.evidence_url,
      verified: p.verified,
    },
    {
      section: 'Pricing',
      label: 'Public pricing',
      value: or('pricing', factValue(p.public)),
      url: p.evidence_url,
      verified: p.verified,
    },
    {
      section: 'Isolation',
      label: 'Most isolated option documented',
      value: or('isolation', isolationLabel(i.level)),
      url: i.evidence_url,
      verified: i.verified,
    },
    {
      section: 'Deployment',
      label: 'Deployment models',
      value: or(
        'deployment_models',
        d.deployment_models.length
          ? d.deployment_models.map(deploymentLabel).join(', ')
          : NOT_VERIFIED,
      ),
    },
    {
      section: 'Deployment',
      label: 'Regions',
      value: or(
        'regions',
        d.regions.length ? d.regions.map(regionLabel).join(', ') : NOT_VERIFIED,
      ),
    },
    ...d.compliance.map((c) => ({
      section: 'Compliance',
      label: CERT_LABELS[c.cert] ?? c.cert,
      value: [certValue(c), reportWords(c)].filter(Boolean).join('. '),
      url: c.evidence_url,
      verified: c.verified,
    })),
    ...recheckedCerts(d).map((c) => ({
      section: 'Compliance',
      label: CERT_LABELS[c] ?? c,
      value: RECHECKING,
    })),
    {
      section: 'Sovereignty',
      label: 'Data residency',
      value: or(
        'sovereignty.data_residency_guarantee',
        evidenceLevelLabel(s.data_residency_guarantee),
      ),
      url: s.evidence_url,
      verified: s.verified,
    },
    ...(d.company
      ? [
          {
            section: 'Sovereignty',
            label: SIGNS_WITH,
            value: signsWords(d.company),
            url: d.company.signs_with[0].url,
            verified: d.company.checked,
          },
          {
            section: 'Sovereignty',
            label: OWNED_BY,
            value: ownerWords(d.company),
            url: d.company.owner?.url ?? d.company.looked[0].url,
            verified: d.company.checked,
          },
        ]
      : [
          {
            section: 'Sovereignty',
            label: 'Parent jurisdiction',
            value: or(
              'sovereignty.parent_jurisdiction',
              s.parent_jurisdiction === 'unknown'
                ? NOT_VERIFIED
                : `${jurisdictionName(s.parent_jurisdiction)} (${s.parent_jurisdiction})`,
            ),
            url: s.evidence_url,
            verified: s.verified,
          },
        ]),
    {
      section: 'Sovereignty',
      label: 'Sovereign for',
      value: d.sovereign_for.length
        ? d.sovereign_for.map(jurisdictionName).join(', ')
        : (d.being_rechecked ?? []).some((l) =>
              l.field.startsWith('sovereign_for.'),
            )
          ? RECHECKING
          : 'Not recorded',
    },
  ];
};

/** Labels of the facts that are not verified, for the Unknowns section. */
export const unknownFacts = (d) => [
  ...vendorFacts(d)
    .filter((f) => f.value === NOT_VERIFIED)
    .map((f) => f.label),
  ...(d.compliance.length === 0 && !recheckedCerts(d).length
    ? ['Compliance certifications']
    : []),
];

const factTable = (facts) =>
  table(
    ['Fact', 'Value', 'Evidence', 'Checked'],
    facts.map((f) => [
      f.label,
      f.value,
      f.url ? link(f.url) : 'see Sources',
      f.verified ?? '',
    ]),
  );

/**
 * @param {any} d vendor data after the schema (last_verified derived)
 * @param {{ sheet?: any, archives?: Map<string, string>, sharedParts?: any, questions?: { send: string }[], today?: string, unread?: { what: string, reason: string, tried: string, url: string }[], onBlog?: any[] }} [extra]
 */
export const vendorMarkdown = (
  d,
  {
    sheet,
    archives = new Map(),
    sharedParts,
    questions = [],
    unread = [],
    onBlog = [],
    today = buildDay(),
  } = {},
) => {
  const facts = vendorFacts(d);
  const bySection = (name) => facts.filter((f) => f.section === name);
  const out = [
    `# ${displayName(d)}`,
    '',
    `> ${d.tagline}`,
    '',
    `- HTML profile: ${SITE}/vendors/${d.slug}/`,
    `- Vendor site: ${d.url}`,
    `- Category: ${CATEGORY_LABELS[d.category] ?? RECHECKING}`,
    ...(d.renamed ? [`- Renamed by the vendor: ${renameLine(d.renamed)}`] : []),
    `- Last verified: ${d.last_verified} (the oldest check date among this record's current facts; ${SITE}/methodology/#last-verified)`,
    `- Data: ${SITE}/data/vendors.json (record "${d.slug}"), licence CC BY 4.0; changes: ${SITE}/data/changes.json`,
    '',
    UNKNOWN_NOTE,
    '',
    '## Pricing',
    '',
    factTable(bySection('Pricing')),
  ];
  if (sheet && isLate(sheet.checked, today))
    out.push('', `### GPU prices: ${RECHECKING.toLowerCase()}`);
  else if (sheet) {
    out.push(
      '',
      `### GPU prices (checked ${sheet.checked}, ${sheet.currency})`,
      '',
      table(
        [
          'GPU',
          'VRAM per GPU',
          'Deployment',
          `Published price (${sheet.currency})`,
          'Per GPU-hour',
          'Source',
        ],
        sheet.offers.map((o) => [
          o.note ? `${o.gpu} (${o.note})` : o.gpu,
          o.vram ?? 'Not stated',
          OFFER_LABELS[o.deployment] ?? o.deployment,
          publishedPrice(o),
          `$${perGpuHour(o).toFixed(2)}`,
          link(o.source),
        ]),
      ),
      ...(sheet.notes ?? []).flatMap((n) => ['', `- ${n}`]),
      '',
      '- List prices as published, before tax, discounts or commitments. Per GPU-hour is our conversion of the published unit.',
    );
  }
  out.push('', '## Isolation', '', factTable(bySection('Isolation')));
  if (sharedParts) out.push('', sharedPartsMarkdown(sharedParts));
  out.push('', '## Deployment', '', factTable(bySection('Deployment')));
  out.push(
    '',
    '## Compliance',
    '',
    "Evidence levels: Contractual (contract terms, or a certificate or audit report we opened), Report on request (the vendor offers it and we haven't seen it) or Stated by the vendor (its own pages, nothing more).",
    '',
    bySection('Compliance').length
      ? factTable(bySection('Compliance'))
      : NOT_VERIFIED,
  );
  const scopeNotes = d.compliance.filter((c) => c.scope_note);
  if (scopeNotes.length)
    out.push(
      '',
      'Scope (product named, parent service named, company-wide or unclear) says what each certification covers: https://singletenant.ai/methodology/#cert-scope',
      '',
      ...scopeNotes.map(
        (c) => `- ${CERT_LABELS[c.cert] ?? c.cert}: ${c.scope_note}`,
      ),
    );
  for (const b of onBlog)
    out.push('', ...blogMarkdown(b, CERT_LABELS[b.cert] ?? b.cert));
  out.push('', '## Sovereignty', '', factTable(bySection('Sovereignty')));
  const basis = d.company
    ? [lookedWords(d.company), d.company.note].filter(Boolean)
    : [];
  if (basis.length) out.push('', `${OWNED_BY}: ${basis.join(' ')}`);
  if (d.notes) out.push('', '## Analyst note', '', d.notes.trim());
  if (d.being_rechecked?.length)
    out.push(
      '',
      `## ${RECHECKING}`,
      '',
      RECHECKING_WHY,
      '',
      ...d.being_rechecked.map(
        (l) => `- ${sourceFieldLabel(l.field)}: last checked ${l.last_checked}`,
      ),
    );
  const unknown = unknownFacts(d);
  out.push(
    '',
    '## Unknowns',
    '',
    unknown.length
      ? unknown.map((u) => `- ${u}: ${NOT_VERIFIED}`).join('\n')
      : 'None.',
  );
  if (questions.length)
    out.push(
      '',
      `## Ask ${d.name}`,
      '',
      "We couldn't answer these from the vendor's public pages. The answer may exist and be shared privately, so a question here is never a no.",
      '',
      ...questions.map((q, i) => `${i + 1}. ${q.send}`),
    );
  if (unread.length)
    out.push(
      '',
      "## What we couldn't read",
      '',
      ...unread.map(
        (u) =>
          `- We couldn't read ${u.what}: ${u.reason} (tried ${u.tried}). ${u.url}`,
      ),
    );
  out.push(
    '',
    '## Sources',
    '',
    'Each field and the primary source checked for it.',
    '',
    table(
      ['Field', 'Source', 'Checked', 'Archived copy'],
      d.sources.map((s) => [
        sourceFieldLabel(s.field),
        s.url,
        s.verified,
        archives.get(s.url) ?? '',
      ]),
    ),
    '',
  );
  return out.join('\n');
};

/** @param {ReturnType<typeof import('./jurisdictions.mjs').groupByJurisdiction>} groups */
export const jurisdictionsMarkdown = (groups) => {
  const names = (list) =>
    list.length
      ? list
          .map((v) => `[${displayName(v)}](${SITE}/vendors/${v.slug}.md)`)
          .join(', ')
      : 'None recorded';
  const out = [
    '# By jurisdiction',
    '',
    `Which vendors answer to which law, which are sovereign for a jurisdiction, and who can run workloads there. A jurisdiction appears only when verified data puts a vendor or article in it; parent jurisdiction, regions and sovereign for are defined on the methodology page: ${SITE}/methodology/#jurisdiction. HTML: ${SITE}/jurisdictions/`,
    '',
    'Each vendor link goes to its profile, where every fact carries its source URL and check date.',
  ];
  for (const g of groups) {
    out.push('', `## ${g.name} (${g.code})`, '');
    if (g.sovereign.length)
      out.push(`- Sovereign for ${g.name}: ${names(g.sovereign)}`);
    out.push(
      `- ${g.isBloc ? `Parent, or company where no parent is named, in a ${g.name} member state` : `Parent company, or company where no parent is named, in ${g.name}`}: ${names(g.parented)}`,
      `- Documented capacity in ${g.name}: ${names(g.capacity)}`,
    );
    for (const a of g.articles)
      out.push(`- Analysis: [${a.data.title}](${SITE}/blog/${a.id}/)`);
  }
  out.push('');
  return out.join('\n');
};

/** @param {{ id: string, body?: string, data: any }} guide a published guide entry */
export const guideMarkdown = (guide) => {
  const d = guide.data;
  return [
    `# ${d.title}`,
    '',
    `> ${d.description}`,
    '',
    `- HTML: ${SITE}/guides/${guide.id}/`,
    `- For: ${d.audience}`,
    `- Published: ${d.pub_date}${d.updated ? `; updated ${d.updated}` : ''}`,
    `- Last verified: ${d.last_verified} (the oldest check date among its sources)`,
    ...(d.jurisdiction.length
      ? [`- Jurisdiction: ${d.jurisdiction.map(jurisdictionName).join(', ')}`]
      : []),
    ...(d.vendors.length
      ? [
          `- Vendors covered: ${d.vendors.map((v) => `${SITE}/vendors/${v}.md`).join(', ')}`,
        ]
      : []),
    '',
    (guide.body ?? '').trim(),
    '',
    '## Sources',
    '',
    table(
      ['Source', 'Checked'],
      d.sources.map((s) => [s.url, s.verified]),
    ),
    '',
  ].join('\n');
};

// ---------- HTML to markdown, for hand-written pages (methodology) ----------
// Converts the small tag set those pages use and throws on any other tag, so a new element fails the build instead
// of silently dropping text from the twin.
const BLOCK = new Set(['section', 'div', 'main', 'header', 'article']);
const ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  apos: "'",
  nbsp: ' ',
  rsquo: '\u2019',
  lsquo: '\u2018',
  rdquo: '\u201d',
  ldquo: '\u201c',
  hellip: '\u2026',
  middot: '\u00b7',
  ndash: '\u2013',
};
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z0-9]{1,8});/gi, (m, e) => {
    if (e[0] === '#')
      return String.fromCodePoint(
        e[1] === 'x' || e[1] === 'X'
          ? parseInt(e.slice(2), 16)
          : Number(e.slice(1)),
      );
    return ENTITIES[e.toLowerCase()] ?? m;
  });

/**
 * @param {string} html a fragment (for example the page's <main>)
 * @param {string} base absolute URL that relative links resolve against
 */
export const htmlToMarkdown = (html, base) => {
  const tokens = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/(<\/?[a-z][a-z0-9]{0,9}(?:\s[^>]{0,2000})?>)/i);
  const out = [];
  let line = '';
  const list = [];
  const linkStack = [];
  let skip = 0;
  const flush = () => {
    const t = line.replace(/[ \t]+/g, ' ').trim();
    if (t) out.push(t);
    line = '';
  };
  for (const tok of tokens) {
    const m = /^<(\/?)([a-z][a-z0-9]*)([^>]*)>$/i.exec(tok);
    if (!m) {
      if (!skip) line += decode(tok.replace(/\s+/g, ' '));
      continue;
    }
    const [, close, rawName, attrs] = m;
    const name = rawName.toLowerCase();
    if (name === 'script' || name === 'style') {
      skip += close ? -1 : 1;
      continue;
    }
    if (skip) continue;
    if (/^h[1-6]$/.test(name)) {
      if (close) {
        flush();
        out.push('');
      } else {
        flush();
        out.push('');
        line = `${'#'.repeat(Number(name[1]))} `;
        const id = /\sid="([^"]+)"/.exec(attrs);
        if (id) out.push(`<a id="${id[1]}"></a>`);
      }
    } else if (name === 'p') {
      flush();
      out.push('');
    } else if (BLOCK.has(name)) {
      flush();
    } else if (name === 'ul' || name === 'ol') {
      flush();
      if (close) {
        list.pop();
        out.push('');
      } else list.push(name);
    } else if (name === 'li') {
      flush();
      if (!close)
        line = `${'  '.repeat(Math.max(0, list.length - 1))}${list.at(-1) === 'ol' ? '1.' : '-'} `;
    } else if (name === 'strong' || name === 'b') line += '**';
    else if (name === 'em' || name === 'i') line += '_';
    else if (name === 'code') line += '`';
    else if (name === 'br') line += ' ';
    else if (name === 'span') {
      // inline wrapper: text only
    } else if (name === 'a') {
      if (close) {
        const href = linkStack.pop();
        line += href ? `](${href})` : '';
      } else {
        const href = /\shref="([^"]+)"/.exec(attrs)?.[1];
        const abs = href ? new URL(decode(href), base).toString() : null;
        linkStack.push(abs);
        if (abs) line += '[';
      }
    } else
      throw new Error(
        `htmlToMarkdown: unsupported <${name}>; add it to src/lib/markdown.mjs`,
      );
  }
  flush();
  return `${out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^(#{1,6} .*)\n(?!\n)/gm, '$1\n\n')
    .trim()}\n`;
};

/** The methodology twin from the built page: its <main>, plus a header with the HTML URL. */
export const pageMarkdown = (builtHtml, path) => {
  const start = builtHtml.indexOf('<main>');
  const end = builtHtml.indexOf('</main>');
  if (start < 0 || end < 0)
    throw new Error(`${path}: no <main> in the built page`);
  // The eyebrow label above the H1 ("Methodology") is navigation, not content.
  const main = builtHtml
    .slice(start + '<main>'.length, end)
    .replace(/<p class="eyebrow[^"]*">[\s\S]*?<\/p>/, '');
  const body = htmlToMarkdown(main, `${SITE}${path}`);
  return `${body.trimEnd()}\n\n---\n\nHTML: ${SITE}${path}\n`;
};

/**
 * llms.txt: the hand-written base (src/llms-base.txt) plus a generated "Markdown versions" section listing every
 * twin, inserted before "## Optional" so the list can't drift from the data.
 * @param {string} base
 * @param {{ vendors: { slug: string, name: string }[], guides: { id: string, title: string }[] }} pages
 */
export const llmsTxt = (base, { vendors, guides }) => {
  const section = [
    '## Markdown versions',
    '',
    'Plain-markdown twins of the reference pages, built from the same data as the HTML, with every source URL, check date and unknown. Each HTML page links its twin with rel="alternate" type="text/markdown".',
    '',
    `- [Methodology](${SITE}/methodology.md): how the data is made, evidence levels, what "Last verified" means`,
    `- [Jurisdictions](${SITE}/jurisdictions.md): vendors by parent jurisdiction, sovereignty and capacity`,
    `- [Dedicated or shared](${SITE}/dedicated-or-shared.md): pilot; what each host of dedicated AI models says only you use`,
    ...[...vendors]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(
        (v) => `- [${v.name}](${SITE}/vendors/${v.slug}.md): vendor profile`,
      ),
    ...guides.map((g) => `- [${g.title}](${SITE}/guides/${g.id}.md): guide`),
    '',
    '',
  ].join('\n');
  const at = base.indexOf('## Optional');
  return at < 0
    ? `${base.trimEnd()}\n\n${section}`
    : `${base.slice(0, at)}${section}${base.slice(at)}`;
};
