// Checking a correction report against the vendor's own page (box job `corrections`; ops/README.md). The report itself is
// hostile: here it only ever supplies a link, which must pass acceptSource, and nothing it says reaches an edit.
import { parseDocument } from 'yaml';
import { TARGET } from './reports.mjs';
import { PRIMARY_DOMAINS, registrable } from './substance-gate.mjs';
import {
  applyConfirmations,
  applyTextEdit,
  quoteOnPage,
} from './verify-desk.mjs';

// Parts of a vendor's own site where anyone can write.
const PUBLIC_POSTS =
  /^(answers|community|communities|forums?|discuss|discussions?|questions?|users?|u|people|profiles?|members|issues|ideas|feedback|comments|spaces|search|t5)$/i;
const FIELD_LABELS = {
  category: 'category',
  tagline: 'summary line',
  deployment_models: 'deployment models',
  regions: 'regions',
  pricing: 'pricing',
  isolation: 'isolation',
  notes: 'notes',
  'sovereignty.data_residency_guarantee': 'data residency guarantee',
  'sovereignty.parent_jurisdiction': 'parent jurisdiction',
};

const parse = (url) => {
  try {
    const u = new URL(url);
    const bad =
      u.protocol !== 'https:' ||
      u.username ||
      u.password ||
      u.port ||
      url.length > 500 ||
      !/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z]$/.test(
        u.hostname,
      );
    return bad ? null : u;
  } catch {
    return null;
  }
};
const norm = (u) => `${u.origin}${u.pathname.replace(/\/$/, '')}${u.search}`;
const firstPart = (u) => u.pathname.split('/')[1] ?? '';

/**
 * The address to read, or null if the link isn't a source we can use: a page we already cite, or one in the same section
 * of the vendor's own site; for articles and guides, an official site too. Addresses with extra parameters lose them, so
 * a search page can't be made to "say" something.
 * @param {string} link
 * @param {{ cited: string[], home?: string[], official?: boolean }} from
 */
export function acceptSource(link, { cited, home = [], official = false }) {
  const u = parse(link);
  if (!u) return null;
  const known = cited.map(parse).filter(Boolean);
  const same = known.find((c) => norm(c) === norm(u));
  if (same) return same.href.replace(/#.*$/, '');
  if (
    [...u.hostname.split('.'), ...u.pathname.split('/')].some((p) =>
      PUBLIC_POSTS.test(p),
    )
  )
    return null;
  const plain = `${u.origin}${u.pathname}`;
  const on = (d) => u.hostname === d || u.hostname.endsWith(`.${d}`);
  if (official && PRIMARY_DOMAINS.some(on)) return plain;
  const own = home
    .map((h) => parse(h))
    .filter(Boolean)
    .map((h) => registrable(h.hostname));
  return own.some(on) &&
    known.some(
      (c) => c.hostname === u.hostname && firstPart(c) === firstPart(u),
    )
    ? plain
    : null;
}

const label = (field) =>
  FIELD_LABELS[field] ??
  (field.startsWith('compliance.')
    ? `compliance: ${field.slice(11).replace(/_/g, ' ')}`
    : field.startsWith('offers[')
      ? 'pricing sheet'
      : field.startsWith('notes[')
        ? 'pricing sheet notes'
        : field);

const LINK = /\]\((https:\/\/[^)\s]+)\)|<(https:\/\/[^>\s]+)>/g;

/**
 * What a report on this page may be about.
 * @param {string} target
 * @param {{ units: any[], page?: { path: string, text: string } | null, vendors: { slug: string, url: string }[] }} data
 */
export function factsFor(target, { units, page, vendors }) {
  if (!TARGET.test(target)) return null;
  const [, section, slug] = target.split('/');
  if (section === 'vendors') {
    const home = vendors.filter((v) => v.slug === slug).map((v) => v.url);
    if (!home.length) return null;
    const own = units.flatMap((u) =>
      u.claims
        .filter((c) => c.vendor === slug)
        .map((c) => ({ ...c, urls: c.url ? [c.url] : u.urls })),
    );
    const facts = new Map();
    for (const c of own) {
      const key = `${c.file}#${c.field}`;
      const f = facts.get(key) ?? {
        id: `f${facts.size + 1}`,
        file: c.file,
        kind: c.kind,
        vendor: slug,
        field: c.field,
        label: label(c.field),
        value: c.value,
        urls: [],
      };
      f.urls = [...new Set([...f.urls, ...c.urls])];
      facts.set(key, f);
    }
    const list = [...facts.values()];
    return {
      facts: list,
      from: { cited: [...new Set(list.flatMap((f) => f.urls))], home },
    };
  }
  if (!page) return null;
  const body = page.text.replace(/^---\n[\s\S]*?\n---\n/, '');
  const facts = body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(
      (p) =>
        p.length > 40 &&
        !/^(#|import |<!--|\*Correction)/.test(p) &&
        page.text.split(p).length === 2,
    )
    .map((value, i) => ({
      id: `f${i + 1}`,
      file: page.path,
      kind: 'page',
      vendor: '',
      field: `paragraph ${i + 1}`,
      label: `paragraph ${i + 1}`,
      value,
      urls: [...value.matchAll(LINK)].map((m) => m[1] ?? m[2]),
    }));
  return {
    facts,
    from: {
      cited: [...new Set(facts.flatMap((f) => f.urls))],
      home: vendors.map((v) => v.url),
      official: true,
    },
  };
}

/** The verification desk's plan shape, so its prompt and quote rules apply unchanged. */
export function reportPlan(facts, ids, source, today) {
  const picked = facts.filter((f) => ids.includes(f.id)).slice(0, 3);
  const urls = [source, ...new Set(picked.flatMap((f) => f.urls))]
    .filter((u, i, a) => a.indexOf(u) === i)
    .slice(0, 5);
  return {
    today,
    units: [
      {
        key: 'report',
        kind: 'report',
        pages: urls.map((url, i) => ({
          n: i + 1,
          url,
          text_file: `.verify/pages/${i + 1}.txt`,
        })),
        claims: picked.map(({ urls: _, ...f }) => ({
          ...f,
          url: null,
          fieldSources: 1,
        })),
      },
    ],
  };
}

/**
 * @param {any} plan
 * @param {any} results Claude's answers; nothing in them counts without a quote that is on a page
 * @param {(page: { url: string, text_file: string }) => string} pageText
 * @returns {{ code: string, claim?: any, quote?: string, source?: string, result?: any }}
 */
export function decide(plan, results, pageText) {
  const [unit] = plan.units;
  const checked = [];
  for (const claim of unit.claims) {
    const r = (Array.isArray(results) ? results : []).find(
      (x) => x?.id === claim.id,
    );
    if (!r || !['confirmed', 'differs'].includes(r.verdict)) continue;
    const page = unit.pages.find((p) =>
      quoteOnPage(pageText(p).split('\n').slice(1).join('\n'), r.quote),
    );
    if (page)
      checked.push({
        claim,
        result: r,
        quote: String(r.quote),
        source: page.url,
      });
  }
  const differs = checked.find((c) => c.result.verdict === 'differs');
  if (differs) {
    const { old_text, new_text, summary } = differs.result;
    const usable =
      old_text && typeof new_text === 'string' && String(summary ?? '').trim();
    return { code: usable ? 'fix' : 'by-hand', ...differs };
  }
  return checked.length
    ? { code: 'source-agrees', ...checked[0] }
    : { code: 'not-stated' };
}

const dayText = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

/** The corrected file. A new source page is added beside the old ones, with today's date. */
export function applyFix(text, { claim, result, source }, today) {
  const summary = tidy(result.summary);
  const edited = applyTextEdit(text, result.old_text, result.new_text);
  if (claim.kind === 'pricing') return edited;
  if (claim.kind === 'page')
    return `${edited.replace(/^(updated: *"?)\d{4}-\d{2}-\d{2}/m, `$1${today}`).trimEnd()}\n\n*Correction, ${dayText(today)}: ${summary} Logged on the [corrections page](/corrections/).*\n`;
  const rows = () => {
    const items = parseDocument(out).get('sources').items;
    return items.map((n, sourceIndex) => ({
      kind: 'vendor',
      field: n.get('field'),
      url: n.get('url'),
      sourceIndex,
      end: n.range[1],
    }));
  };
  let out = edited;
  const mine = rows().filter((r) => r.field === claim.field);
  if (!mine.some((r) => r.url === source)) {
    const at = mine.at(-1).end;
    const nl = out[at - 1] === '\n' ? '' : '\n';
    out = `${out.slice(0, at)}${nl}  - field: ${claim.field}\n    url: ${source}\n    verified: "${today}"${nl ? '' : '\n'}${out.slice(at)}`;
  }
  return applyConfirmations(
    out,
    rows().filter((r) => r.field === claim.field && r.url === source),
    today,
  );
}

const tidy = (s) =>
  String(s)
    .replace(/\s*\u2014\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 50)
    .join(' ');

export const logEntry = ({ claim, result, source }, today) =>
  `- date: "${today}"\n  type: corrected\n  vendors: [${claim.vendor}]\n  summary: >-\n    ${tidy(result.summary)}\n  sources:\n    - ${source}\n\n`;
