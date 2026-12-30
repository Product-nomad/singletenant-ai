// Settling a flag from the monthly re-check without a person (Simon, 30 Dec 2026). Pure functions: the files and pages are
// handled by scripts/shared-parts-desk.mjs, the runs by the verify desk in vpc-config.
//
// 1. A script settles what needs no judgement, free: the page says what it said, or no page says anything about the part.
// 2. For the rest a model reads the passages twice. An answer changes only when both readings give the same answer and
//    every quote is on the page. Anything else stays "being re-checked".
// A removal is written by the script, in its own words. Nothing here can turn "not stated" into "shared" without a quote.
import { isMap, parseDocument } from 'yaml';
import { sharedPartsSchema } from '../schemas/shared-parts.mjs';
import {
  aboutPart,
  answerKey,
  checkAnswer,
  sentences,
} from './shared-parts-check.mjs';
import { isMarketingPage } from './source-kind.mjs';

export const RETRY_DAYS = 7;
export const MAX_TRIES = 2; // then one question to Simon
export const MAX_ITEMS = 3; // a run, so one bad month can't use the desk's money
const MAX_PAGES = 8;

const viewsOf = (d) => [
  [null, d.product, d.parts],
  ...(d.second_view
    ? [[d.second_view.id, d.second_view.product, d.second_view.parts]]
    : []),
];

/** Every flagged answer, with its evidence and the vendor's other pages. A flag about an older reading doesn't count. */
export function flaggedItems(files, checks) {
  return files.flatMap((d) => {
    const all = viewsOf(d)
      .flatMap(([, , ps]) => ps)
      .flatMap((p) => [...p.sources, ...p.notes].map((s) => s.url));
    return viewsOf(d).flatMap(([viewId, product, parts]) =>
      parts.flatMap((p) => {
        const key = answerKey(d.vendor, viewId, p.part);
        const c = checks[key];
        if (!c?.flag || c.checked !== (p.checked ?? d.checked)) return [];
        const note =
          p.part === 'gpu' && viewId === null ? d.product_note : undefined;
        const own = [...p.sources, ...p.notes, ...(note ? [note] : [])].map(
          (s) => s.url,
        );
        return [
          {
            key,
            vendor: d.vendor,
            viewId,
            product,
            part: p.part,
            current: p,
            product_note: note,
            check: c,
            urls: [...new Set([...own, ...all])].slice(0, MAX_PAGES),
          },
        ];
      }),
    );
  });
}

const daysBetween = (a, b) => (Date.parse(b) - Date.parse(a)) / 86_400_000;
/** tries: { key: { since, n, last } } of runs that couldn't settle a flag, or whose correction is on its way. */
export const due = (items, tries, today) =>
  items
    .filter((i) => {
      const t = tries[i.key];
      if (!t || t.since !== i.check.flag.since) return true;
      return t.n < MAX_TRIES && daysBetween(t.last, today) >= RETRY_DAYS;
    })
    .slice(0, MAX_ITEMS);

const squash = (s) => s.replace(/\s+/g, ' ').trim();
const onPage = (page, quote) =>
  page?.state === 'ok' &&
  !!quote &&
  squash(page.text).includes(squash(plainQuotes(quote)));
const plainQuotes = (s) =>
  s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');

/** Notes whose words are still there. A note is never an answer, so one that is gone is simply dropped. */
const keepNotes = (notes, page) =>
  notes.filter((n) => onPage(page(n.url), n.quote));

/**
 * What a script can settle by itself: { how: 'unread' } to try again later, { how: 'same' | 'gone' }, or { how: 'read' }
 * when somebody has to read the passages.
 */
export function settleFree(item, page, today) {
  const { current, part, check } = item;
  const pages = item.urls.map((u) => [u, page(u)]);
  const notes = [...current.notes, item.product_note].filter(Boolean);
  // A page we couldn't open proves nothing either way.
  if (
    [...current.sources, ...notes].some((s) => page(s.url)?.state === 'unread')
  )
    return { how: 'unread' };
  const again = checkAnswer(
    {
      key: item.key,
      part,
      checked: check.checked,
      sources: current.sources.map(({ url, quote }) => ({ url, quote })),
    },
    { ...check, base: ownBase(check.base, current.sources) },
    page,
    today,
  );
  if (!again.flag) return { how: 'same' };
  const said = pages.some(
    ([, p]) => p?.state === 'ok' && aboutPart(p.text, part).length > 0,
  );
  const read = pages.some(([, p]) => p?.state === 'ok');
  if (!said && read && pages.every(([, p]) => p?.state !== 'unread'))
    return { how: 'gone' };
  return { how: 'read' };
}
const ownBase = (base, sources) =>
  Object.fromEntries(
    Object.entries(base ?? {}).filter(([k]) =>
      sources.some((s) => (s.quote ? k.startsWith(`${s.url} "`) : k === s.url)),
    ),
  );

/** What the model gets for one page: the sentences on the part, and those that share words with the old quote. */
export function passages(text, part, quotes, max = 18) {
  const words = new Set(
    quotes.flatMap((q) => q?.toLowerCase().match(/[a-z]{5,}/g) ?? []),
  );
  const about = new Set(aboutPart(text, part));
  const near = (s) =>
    (s.toLowerCase().match(/[a-z]{5,}/g) ?? []).filter((w) => words.has(w))
      .length;
  return [...new Set(sentences(text))]
    .map((s, i) => ({ s, i, score: near(s) + (about.has(s) ? 2 : 0) }))
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, max)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s.slice(0, 700));
}

const FIELDS = ['limit', 'kept_apart_by', 'if_you_ask'];
/** One reading, checked: null if it can't be used. */
export function usable(item, r, page) {
  if (!r || !['same', 'changed', 'not_stated'].includes(r.verdict)) return null;
  if (r.verdict === 'not_stated') return { answer: 'no-evidence' };
  const wasGap = item.current.answer === 'no-evidence';
  if (r.verdict === 'same' && wasGap) return { answer: 'no-evidence' };
  const sources = (Array.isArray(r.sources) ? r.sources : [])
    .slice(0, 3)
    .map((s) => ({
      url: String(s?.url),
      quote: squash(String(s?.quote ?? '')),
    }));
  if (
    !sources.length ||
    !sources.every(
      (s) =>
        item.urls.includes(s.url) &&
        !isMarketingPage(s.url) &&
        s.quote.length >= 12 &&
        s.quote.length <= 160 &&
        onPage(page(s.url), s.quote),
    )
  )
    return null;
  if (r.verdict === 'same')
    return { answer: item.current.answer, limit: item.current.limit, sources };
  if (r.answer === 'no-evidence' || typeof r.summary !== 'string') return null;
  const clean = (v) =>
    typeof v === 'string' && v.trim()
      ? squash(v).replace(/ ?\u2014 ?/g, ', ')
      : undefined;
  return {
    answer: r.answer,
    changed: true,
    summary: clean(r.summary),
    ...Object.fromEntries(
      FIELDS.map((k) => [k, clean(r[k])]).filter(([, v]) => v),
    ),
    sources,
  };
}

/** Two readings make a decision only when they give the same answer; otherwise null. */
export function agree(item, first, second, page) {
  const a = usable(item, first, page);
  const b = usable(item, second, page);
  return a && b && a.answer === b.answer && !!a.changed === !!b.changed
    ? a
    : null;
}

const GONE = 'The pages we cite no longer say. They did when we first looked.';
const STILL = "The pages we read don't say.";
/** The part as it should now stand. */
export function newPart(item, decision, page, today) {
  const { current, part } = item;
  const notes = keepNotes(current.notes, page);
  const rest = { ...(notes.length ? { notes } : {}), checked: today };
  if (decision.answer !== 'no-evidence') {
    const base = decision.changed
      ? {
          part,
          answer: decision.answer,
          summary: decision.summary,
          ...Object.fromEntries(
            FIELDS.filter((k) => decision[k]).map((k) => [k, decision[k]]),
          ),
        }
      : Object.fromEntries(
          ['part', 'answer', 'summary', ...FIELDS]
            .filter((k) => current[k])
            .map((k) => [k, current[k]]),
        );
    return { ...base, sources: decision.sources ?? current.sources, ...rest };
  }
  const open = item.urls.filter(
    (u) => page(u)?.state === 'ok' && !isMarketingPage(u),
  );
  const own = current.sources.map((s) => s.url).filter((u) => open.includes(u));
  const gap = current.answer === 'no-evidence';
  return {
    part,
    answer: 'no-evidence',
    summary: gap ? (current.summary ?? STILL) : GONE,
    first_looked: gap ? current.first_looked : today,
    sources: (own.length ? [...new Set(own)] : open.slice(0, 2)).map((url) => ({
      url,
    })),
    ...rest,
  };
}

/** Writes the part into the YAML text; everything else keeps its layout. Throws when the result breaks the schema. */
export function editFile(text, item, part, page) {
  const doc = parseDocument(text);
  const at = item.viewId ? ['second_view', 'parts'] : ['parts'];
  const list = doc.getIn(at);
  const i = list.items.findIndex(
    (n) => isMap(n) && n.get('part') === item.part,
  );
  if (i < 0) throw new Error(`${item.key}: no such part`);
  doc.setIn([...at, i], doc.createNode(part));
  if (
    item.product_note &&
    !onPage(page(item.product_note.url), item.product_note.quote)
  )
    doc.delete('product_note');
  const out = doc.toString({ lineWidth: 0 });
  sharedPartsSchema.parse(parseDocument(out).toJS());
  return out;
}
