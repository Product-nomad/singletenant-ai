// The verification desk's logic (docs/SPEC_phase1_desks.md 3.1). Pure functions:
// scripts/verify-desk.mjs does the file and process work.
//
// A unit is what the desk checks at a time: one answer of a vendor profile with all the pages it cites (Simon, 1 Jan 2027), or
// one pricing sheet in data/pricing/ (all its source pages, dated by its `checked`). An answer is judged on its sources
// together; each source only has to back its own part, shown by a quote that is on that page as rendered, and only then does
// that source's date move. Dates are edited as scalars in the YAML text, so comments, folded notes and layout are never
// re-serialised.
import { createHash } from 'node:crypto';
import { isMap, isSeq, parseDocument } from 'yaml';
import { jurisdictionName } from '../schemas/jurisdictions.mjs';
import {
  answerOf,
  fieldLabel,
  isGap,
  question,
  readAnswer,
  vendorFacts,
  wordsCarry,
} from './answers.mjs';
import { LATE_DAYS, SOVEREIGN_RESTS_ON } from './late.mjs';
import { backedBy } from './quotes.mjs';
import { disagreement, NOT_STATED } from './second-reader.mjs';

const DATE = /\d{4}-\d{2}-\d{2}/;
const RETRY_AFTER_DAYS = 7;
const DAY_MS = 86_400_000;

const days = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY_MS);
const minDate = (dates) => [...dates].sort()[0];

/** Each answer of a profile once, with every source row it has. */
function vendorClaims(path, doc) {
  const sources = doc.get('sources');
  if (!isSeq(sources)) return [];
  const data = doc.toJS();
  const byField = new Map();
  sources.items.forEach((node, index) => {
    const field = node.get('field');
    if (!byField.has(field)) byField.set(field, []);
    byField.get(field).push({
      url: node.get('url'),
      index,
      date: String(node.get('verified')),
    });
  });
  const urlsOf = (field) => (byField.get(field) ?? []).map((r) => r.url);
  return [...byField].map(([field, rows]) => ({
    id: `${path}#${field}`,
    file: path,
    kind: 'vendor',
    vendor: data.slug,
    name: data.name,
    field,
    url: rows[0].url,
    urls: urlsOf(field),
    // Read with the pages of the answers it is worked out from; those pages are dated with their own answers.
    ...(field.startsWith('sovereign_for.') && {
      also: SOVEREIGN_RESTS_ON.flatMap(urlsOf).filter(
        (url, i, a) => a.indexOf(url) === i && !urlsOf(field).includes(url),
      ),
    }),
    rows,
    date: minDate(rows.map((r) => r.date)),
    value: fieldValue(data, field),
  }));
}

// What the site says, without the date and link of the last check: those move without the answer changing.
const bare = (v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const { verified: _, evidence_url: __, ...rest } = v;
  return rest;
};
function fieldValue(data, field) {
  const [head, rest] = field.split('.');
  if (head === 'sovereign_for') {
    const place = jurisdictionName(rest);
    return `The parent company is incorporated in ${place}. The service can run in ${place}. The vendor says customer data can be kept in ${place}, and itself calls the service sovereign there.`;
  }
  if (head === 'compliance')
    return bare(data.compliance?.find((c) => c.cert === rest)) ?? null;
  const v = data[head];
  if (rest && v && typeof v === 'object') return v[rest] ?? null;
  return bare(v) ?? null;
}

function sheetUnit(path, doc) {
  const data = doc.toJS();
  const urls = (data.sources ?? []).map((s) => s.url);
  const claims = [
    ...(data.offers ?? []).map((offer, i) => ({
      field: `offers[${i}]`,
      url: offer.source ?? urls[0],
      value: offer,
    })),
    ...(data.notes ?? []).map((note, i) => ({
      field: `notes[${i}]`,
      url: null,
      value: note,
    })),
  ].map((c) => ({
    ...c,
    id: `${path}#${c.field}`,
    file: path,
    kind: 'pricing',
    vendor: data.vendor,
    date: String(data.checked),
  }));
  return {
    key: `pricing:${data.vendor}`,
    kind: 'pricing',
    date: String(data.checked),
    urls,
    claims,
  };
}

// files: [{ path, kind: 'vendor' | 'pricing', text }]. Units sorted oldest first.
export function collectUnits(files) {
  return files
    .flatMap(({ path, kind, text }) => {
      const doc = parseDocument(text);
      if (kind === 'pricing') return [sheetUnit(path, doc)];
      return vendorClaims(path, doc).map((claim) => ({
        key: `${claim.vendor}#${claim.field}`,
        kind: 'vendor',
        date: claim.date,
        urls: [...claim.urls, ...(claim.also ?? [])],
        claims: [claim],
      }));
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
}

/** Different pages: answers share them, and a page is opened and read once a day. */
export const pageCount = (units) => new Set(units.flatMap((u) => u.urls)).size;

// A day reads whole pages up to DAY_CHARS of text, oldest check first. CANDIDATES pages are opened, which is free; what
// doesn't fit stays oldest and is first tomorrow. The gate spreads the month's money, so a dear day means a day off.
const STATED = 'yes';
export const CANDIDATES = 20;
// 400,000 characters are about 170,000 tokens: both readings are then about $0.65 on the box's meter (1 January 2027). That is as much
// as the second reader holds, and with the fact checks' share of the month it brings a full cycle to about three weeks.
export const DAY_CHARS = 400_000;
// One page may be longer than a day's share, up to what one reading can hold.
export const PAGE_CHARS = 400_000;

const pageKey = (pg) => pg.text_file ?? pg.url ?? pg;
/** @param {any[]} units @param {(page: any) => { text: string }} pageOf */
export function fitUnits(units, pageOf, limit = DAY_CHARS) {
  const taken = [];
  const held = new Set();
  let chars = 0;
  for (const u of units) {
    const fresh = u.same ? [] : u.pages.filter((pg) => !held.has(pageKey(pg)));
    const size = fresh.reduce((n, pg) => n + pageOf(pg).text.length, 0);
    if (chars && size && chars + size > limit) continue;
    taken.push(u);
    for (const pg of fresh) held.add(pageKey(pg));
    chars += size;
  }
  return taken;
}

/**
 * An answer whose pages are word for word what two readers confirmed has the same evidence: the same words get the same
 * answer. So it is opened, compared and dated, and the money goes to pages that changed. Anything else is read again: one
 * new word, one changed answer of ours, a page not read in full, or a reading older than
 * SAME_DAYS.
 * seen: { unitKey: { mark, on, claims: { "file#field": { value, urls, quotes } }, moved? } }; `moved` marks a page that has changed
 * since, so it waits for the readers instead of being compared every day.
 */
export const FULL_DAYS = 120;
// Comparing counts only this long after a reading. The answer then goes late by day 120 unless a reader has read the page
// again, so nothing is ever shown as current on a reading older than FULL_DAYS.
export const SAME_DAYS = FULL_DAYS - LATE_DAYS;
// Compared free each day, on top of the pages being read: every settled page comes round about every ten days.
export const FREE_PAGES = 20;
// How much of a site's menu the reader left out: the menu's length, not the page's words (scripts/render-lib.mjs).
const MENU_COUNT = /^\[\d+ lines of the site's menu[^\]]*\]$/m;
const markOf = (pages, pageOf) => {
  const texts = pages.map(pageOf);
  if (!texts.every((p) => p.ok && p.whole)) return null;
  const words = texts.map((p) =>
    p.text.replace(MENU_COUNT, '').replace(/\s+/g, ' ').trim(),
  );
  return createHash('sha256').update(words.join('\n')).digest('hex');
};
const factOf = (c) => `${c.file}#${c.field}`;
const citedBy = (c, gone = []) =>
  (c.urls ?? [c.url ?? '']).filter((url) => !gone.includes(url)).join(' ');

/** @returns {any[] | null} the unit's results, when nothing changed since they were read */
export function unchanged(u, seen, pageOf, today) {
  const s = seen[u.key];
  if (!s || s.moved || days(today) - days(s.on) > SAME_DAYS) return null;
  if (s.mark !== markOf(u.pages, pageOf)) return null;
  const out = u.claims.map((c) => {
    const k = s.claims[factOf(c)];
    return (
      k?.value === JSON.stringify(c.value) &&
      k.urls === citedBy(c) && {
        id: c.id,
        verdict: 'confirmed',
        quotes: k.quotes,
      }
    );
  });
  return out.every(Boolean) ? out : null;
}

/** What to remember of a day: units two readers confirmed in full, every source included. */
export function remember(seen, planData, report, pageOf, today) {
  const open = new Set(report.incomplete_units);
  // Until 1 January 2027 a unit was one page, keyed by its address.
  const out = Object.fromEntries(
    Object.entries(seen).filter(([k]) => !k.startsWith('https://')),
  );
  for (const u of planData.units) {
    if (u.same) continue;
    delete out[u.key];
    const gone = u.claims.flatMap((c) => report.dropped?.[c.id] ?? []);
    const mark = markOf(
      u.pages.filter((pg) => !gone.includes(pg.url)),
      pageOf,
    );
    if (!mark || open.has(u.key)) continue;
    out[u.key] = {
      mark,
      on: today,
      claims: Object.fromEntries(
        u.claims.map((c) => [
          factOf(c),
          {
            value: JSON.stringify(c.value),
            urls: citedBy(c, gone),
            quotes: report.backing[c.id].map((b) => b.quote),
          },
        ]),
      ),
    };
  }
  for (const k of planData.moved ?? [])
    if (out[k] && out[k].on !== today) out[k] = { ...out[k], moved: true };
  return out;
}

const freeNow = (u, seen, today) => {
  const s = seen[u.key];
  return !!s && !s.moved && days(today) - days(s.on) <= SAME_DAYS;
};
const lastRead = (u, attempts) => [u.date, attempts[u.key] ?? ''].sort().at(-1);
/**
 * Oldest first; of two as old, the one read longest ago. A page we read but couldn't confirm keeps its old
 * date, so it counts from the day we read it: otherwise it would return every week ahead of pages nobody has read yet.
 */
const oldestFirst = (seen, attempts, first) => (a, b) =>
  Number(first.has(b.key)) - Number(first.has(a.key)) ||
  lastRead(a, attempts).localeCompare(lastRead(b, attempts)) ||
  (seen[a.key]?.on ?? '').localeCompare(seen[b.key]?.on ?? '') ||
  a.key.localeCompare(b.key);

/**
 * A day's answers: the oldest that need a reader, every other answer that can be checked on the same pages, and the oldest
 * that only need comparing (free). `again`: answers both readers must look at before any other, whatever their date: one reader
 * dated them, or a waiting correction met a newer answer (Simon, 1 Jan 2027). Never compared free, never made to wait.
 */
export function pickDay(units, seen, attempts, today, again = []) {
  const ahead = new Set(again);
  const inOrder = oldestFirst(seen, attempts, ahead);
  const sorted = [...units].sort(inOrder);
  const tried = Object.fromEntries(
    Object.entries(attempts).filter(([key]) => !ahead.has(key)),
  );
  const isFree = (u) => !ahead.has(u.key) && freeNow(u, seen, today);
  const paid = sorted.filter((u) => !isFree(u));
  const first = pickUnits(paid, CANDIDATES, tried, today);
  const open = new Set(first.flatMap((u) => u.urls));
  return [
    ...first,
    ...paid.filter(
      (u) =>
        !first.includes(u) &&
        u.date < today &&
        !waits(u, tried, today) &&
        u.urls.every((url) => open.has(url)),
    ),
    ...pickUnits(
      sorted.filter((u) => isFree(u) && u.date < today),
      FREE_PAGES,
      attempts,
      today,
    ),
  ].sort(inOrder);
}

// attempts: { unitKey: 'YYYY-MM-DD' } of runs that couldn't confirm the whole unit.
// Such a unit waits RETRY_AFTER_DAYS, so one unreadable page can't pin the queue.
const waits = (u, attempts, today) =>
  !!attempts[u.key] && days(today) - days(attempts[u.key]) < RETRY_AFTER_DAYS;
export function pickUnits(units, count, attempts, today) {
  const picked = [];
  const pages = new Set();
  for (const u of units) {
    if (waits(u, attempts, today)) continue;
    const all = new Set([...pages, ...u.urls]);
    if (picked.length && all.size > count) continue;
    picked.push(u);
    for (const url of u.urls) pages.add(url);
    if (pages.size >= count) break;
  }
  return picked;
}

// Replace the date inside each scalar's own text range, last first.
function spliceDates(text, edits) {
  let out = text;
  for (const { node, date } of edits.sort(
    (a, b) => b.node.range[0] - a.node.range[0],
  )) {
    const [start, end] = node.range;
    const slice = out.slice(start, end);
    if (!DATE.test(slice)) throw new Error(`no date at ${start}: ${slice}`);
    out = out.slice(0, start) + slice.replace(DATE, date) + out.slice(end);
  }
  return out;
}

const BLOCKS = {
  pricing: (f) => f === 'pricing' || f.startsWith('pricing.'),
  sovereignty: (f) => f.startsWith('sovereignty.'),
  isolation: (f) => f === 'isolation' || f.startsWith('isolation.'),
};

// Moves the dates of the confirmed claims in one file's text. For a vendor
// profile: each source date in the claim's `dated` rows (none if it names none), then any evidence block (compliance entry,
// pricing, sovereignty, isolation) whose evidence URL's sources are all newer,
// then last_verified to the oldest source date. For a pricing sheet: `checked`,
// only when every claim of the sheet (allClaims) is confirmed.
export function applyConfirmations(text, confirmed, today, allClaims = []) {
  const doc = parseDocument(text, { keepSourceTokens: false });
  const edits = [];
  if (confirmed.some((c) => c.kind === 'pricing')) {
    const ids = new Set(confirmed.map((c) => c.id));
    if (allClaims.length && allClaims.every((c) => ids.has(c.id))) {
      edits.push({ node: doc.get('checked', true), date: today });
    }
    return spliceDates(text, edits);
  }
  const sources = doc.get('sources');
  const dates = sources.items.map((n) => String(n.get('verified')));
  const rows = confirmed.flatMap((c) => c.dated ?? []);
  for (const i of new Set(rows)) {
    if (dates[i] === today) continue;
    dates[i] = today;
    edits.push({ node: sources.items[i].get('verified', true), date: today });
  }
  const sourceRows = sources.items.map((n, i) => ({
    field: n.get('field'),
    url: n.get('url'),
    date: dates[i],
  }));
  const moveBlock = (block, matches) => {
    if (!isMap(block) || !block.has('verified')) return;
    const rows = sourceRows.filter(
      (r) => matches(r.field) && r.url === block.get('evidence_url'),
    );
    if (!rows.length) return;
    const next = minDate(rows.map((r) => r.date));
    if (next > String(block.get('verified')))
      edits.push({ node: block.get('verified', true), date: next });
  };
  const compliance = doc.get('compliance');
  if (isSeq(compliance)) {
    for (const entry of compliance.items) {
      moveBlock(entry, (f) => f === `compliance.${entry.get('cert')}`);
    }
  }
  for (const [name, matches] of Object.entries(BLOCKS))
    moveBlock(doc.get(name), matches);
  const oldest = minDate(dates);
  if (doc.has('last_verified') && String(doc.get('last_verified')) !== oldest) {
    edits.push({ node: doc.get('last_verified', true), date: oldest });
  }
  return spliceDates(text, edits);
}

/**
 * Takes one source off an answer it doesn't back, and nothing else. An answer always keeps one. If the page was the link
 * shown for the answer, the link moves to a source that does back it.
 */
export function dropSource(text, field, url, today) {
  const doc = parseDocument(text);
  const rows = doc.get('sources').items;
  const row = rows.find(
    (n) => n.get('field') === field && n.get('url') === url,
  );
  const left = rows.filter((n) => n.get('field') === field && n !== row);
  if (!row || !left.length) return text;
  const from = text.lastIndexOf('\n', row.range[0]) + 1;
  const to = text.indexOf('\n', row.items.at(-1).value.range[1]) + 1;
  if (!/^\s*- /.test(text.slice(from, to)) || to <= from)
    throw new Error(`${field}: this source can't be taken out by itself`);
  const compliance = doc.get('compliance');
  const blocks = [
    ...(isSeq(compliance)
      ? compliance.items.map((n) => [
          n,
          (f) => f === `compliance.${n.get('cert')}`,
        ])
      : []),
    ...Object.entries(BLOCKS).map(([k, matches]) => [doc.get(k), matches]),
  ];
  const edits = [[from, to, '']];
  for (const [block, matches] of blocks) {
    if (!isMap(block) || !matches(field) || block.get('evidence_url') !== url)
      continue;
    if (
      rows.some(
        (n) => n !== row && matches(n.get('field')) && n.get('url') === url,
      )
    )
      continue;
    const best = [...left].sort((a, b) =>
      String(b.get('verified')).localeCompare(String(a.get('verified'))),
    )[0];
    const date = minDate(
      rows
        .filter(
          (n) =>
            n !== row &&
            matches(n.get('field')) &&
            n.get('url') === best.get('url'),
        )
        .map((n) => String(n.get('verified'))),
    );
    const at = (k) => block.get(k, true).range;
    edits.push([at('evidence_url')[0], at('evidence_url')[1], best.get('url')]);
    edits.push([at('verified')[0], at('verified')[1], `"${date}"`]);
  }
  const out = edits
    .sort((a, b) => b[0] - a[0])
    .reduce((t, [a, b, v]) => t.slice(0, a) + v + t.slice(b), text);
  return applyConfirmations(out, [], today);
}

/** The sources of a profile with a newer date than before, or not there before: [{ field, url, old }]. */
export function newDates(before, after) {
  const rows = (text) =>
    (text ? (parseDocument(text).toJS().sources ?? []) : []).map((s) => ({
      field: s.field,
      url: s.url,
      date: String(s.verified),
    }));
  const old = new Map(rows(before).map((r) => [`${r.field} ${r.url}`, r.date]));
  return rows(after)
    .map((r) => ({ ...r, old: old.get(`${r.field} ${r.url}`) ?? null }))
    .filter((r) => r.old === null || r.date > r.old);
}

/**
 * Takes back every new date that two readers didn't earn: a source we had gets its old date, one we didn't have goes. Every
 * job's edits pass here (scripts/second-reader.mjs enforce). backed(field, url): did the second reader quote that page too?
 * Throws when the file can't stand without such a source.
 */
export function undoDates(before, after, backed) {
  const bad = newDates(before, after).filter((r) => !backed(r.field, r.url));
  let text = after;
  for (const { field, url, old } of bad) {
    if (old) {
      const row = parseDocument(text)
        .get('sources')
        .items.find((n) => n.get('field') === field && n.get('url') === url);
      text = spliceDates(text, [
        { node: row.get('verified', true), date: old },
      ]);
      continue;
    }
    const out = dropSource(text, field, url, '');
    if (out === text)
      throw new Error(
        `${field}: its only source wasn't confirmed by two readers`,
      );
    text = out;
  }
  return { text: capDates(before, text), undone: bad };
}

/** A block's date, and the profile's, never newer than the sources they stand for. */
function capDates(before, text) {
  const doc = parseDocument(text);
  const was = before ? parseDocument(before).toJS() : {};
  const rows = doc.toJS().sources ?? [];
  const edits = [];
  const cap = (block, matches, old) => {
    if (!isMap(block) || !block.has('verified')) return;
    const mine = rows.filter(
      (r) => matches(r.field) && r.url === block.get('evidence_url'),
    );
    const top = mine.length
      ? minDate(mine.map((r) => String(r.verified)))
      : old && String(old);
    if (top && String(block.get('verified')) > top)
      edits.push({ node: block.get('verified', true), date: top });
  };
  const certs = doc.get('compliance');
  if (isSeq(certs))
    for (const n of certs.items)
      cap(
        n,
        (f) => f === `compliance.${n.get('cert')}`,
        was.compliance?.find((c) => c.cert === n.get('cert'))?.verified,
      );
  for (const [name, matches] of Object.entries(BLOCKS))
    cap(doc.get(name), matches, was[name]?.verified);
  const oldest = minDate(rows.map((r) => String(r.verified)));
  if (doc.has('last_verified') && String(doc.get('last_verified')) > oldest)
    edits.push({ node: doc.get('last_verified', true), date: oldest });
  return spliceDates(text, edits);
}

const UNREAD = 'source page unreadable';
const CUT = 'page not read in full';
const NONE = 'no result';
/** Reasons that say something about our reading, not about the vendor: never a reason to change or queue an answer. */
export const isOurGap = (reason) => [UNREAD, CUT, NONE].includes(reason);

/** What we couldn't verify for the vendors of a day's pages, so a page that now answers it isn't missed. */
export function gapsFor(units, files) {
  const pages = new Map(); // vendor file -> its pages open today
  for (const u of units)
    if (u.kind === 'vendor')
      for (const c of u.claims)
        pages.set(
          c.file,
          new Set([...(pages.get(c.file) ?? []), ...(c.urls ?? [c.url])]),
        );
  return [...pages].flatMap(([file, urls]) => {
    const data = parseDocument(files.find((f) => f.path === file).text).toJS();
    return [...vendorFacts(data)]
      .filter(([field, f]) => isGap(f.answer) && field !== 'regions')
      .map(([field]) => ({
        id: `gap:${data.slug}:${field}`,
        vendor: data.slug,
        field,
        urls: [...urls],
      }));
  });
}

const PART = 'No source for this part: ';
const squash = (s) => String(s).replace(/\s+/g, ' ').trim();
const ownWords = (v) =>
  typeof v === 'string' ? squash(v) : squash(JSON.stringify(v));
/** The parts of our own words a reader says no page backs, when they really are parts of them; else null. */
const openParts = (claim, r) => {
  const parts = (Array.isArray(r.missing) ? r.missing : []).map(squash);
  const all = ownWords(claim.value);
  return parts.length &&
    parts.every((p) => p.length > 2 && p !== all && all.includes(p))
    ? parts
    : null;
};
export const pagesOf = (unit, claim) =>
  unit.pages.filter((pg) =>
    claim.urls
      ? [...claim.urls, ...(claim.also ?? [])].includes(pg.url)
      : claim.url === null || pg.url === claim.url,
  );
const merge = (a, b) => [
  ...a,
  ...b.filter((x) => !a.some((y) => y.url === x.url && y.quote === x.quote)),
];
/** What both readers took from the same pages. Only these sources may get a new date (Simon, 1 Jan 2027). */
const shared = (a, b) =>
  merge(
    a.filter((x) => b.some((y) => y.url === x.url)),
    b.filter((x) => a.some((y) => y.url === x.url)),
  );
const ELSEWHERE = 'the two readers quoted different pages';
/** Both readers left the same parts of our words open, give or take a word at either end. */
const sameParts = (a, b) => {
  const near = (x, list) => list.some((y) => x.includes(y) || y.includes(x));
  return a.every((x) => near(x, b)) && b.every((x) => near(x, a));
};

// Check each result against the text of all the answer's pages and sort it into confirmed, partial, proposals, review, found
// and unconfirmed. Returns the report; does not write files. pageOf(page) -> readPage().
//   backing: { claimId: [{ url, quote }] }, the sources shown to back their part
//   partial: answers in our own words with a part no source backs; the rest of the answer is confirmed
export function judge(planData, results, pageOf) {
  const claims = new Map();
  for (const u of planData.units)
    for (const c of u.claims) claims.set(c.id, { claim: c, unit: u });
  const gaps = new Map((planData.gaps ?? []).map((g) => [g.id, g]));
  const allPages = [
    ...new Map(
      planData.units.flatMap((u) => u.pages).map((pg) => [pg.url, pg]),
    ).values(),
  ];
  const read = (pages) =>
    pages.map((pg) => ({ url: pg.url, page: pageOf(pg) }));
  const seen = new Set();
  const report = {
    confirmed: [],
    partial: [],
    proposals: [],
    review: [],
    found: [],
    unconfirmed: [],
    backing: {},
    dropped: {},
    whole: allPages
      .filter((pg) => pageOf(pg).ok && pageOf(pg).whole)
      .map((pg) => pg.url),
    unreadable: allPages.filter((pg) => !pageOf(pg).ok).map((pg) => pg.url),
  };
  // Why a claim is open: a page we couldn't read in full shows nothing.
  const open = ({ unit, claim }, reason) => {
    const pages = pagesOf(unit, claim).map(pageOf);
    if (pages.every((p) => !p.ok)) return UNREAD;
    return pages.every((p) => p.ok && p.whole) ? reason : CUT;
  };
  for (const r of Array.isArray(results) ? results : []) {
    const gap = gaps.get(r?.id);
    if (gap && r.verdict === 'found') {
      const answer = readAnswer(gap.field, r.answer);
      const hit = backedBy(
        read(allPages.filter((pg) => gap.urls.includes(pg.url))),
        r,
      ).find((b) => answer && wordsCarry(gap.field, answer, b.quote, b.url));
      if (hit && !isGap(answer)) report.found.push({ ...gap, ...hit, answer });
      continue;
    }
    const hit = claims.get(r?.id);
    if (!hit || seen.has(r.id)) continue;
    seen.add(r.id);
    const { claim, unit } = hit;
    const pages = read(pagesOf(unit, claim));
    const backing = backedBy(pages, r);
    const from = answerOf(claim.field, claim.value);
    const carrying = (answer) =>
      backing.find(
        (b) => !answer || wordsCarry(claim.field, answer, b.quote, b.url),
      );
    const to =
      r.verdict === 'differs' ? readAnswer(claim.field, r.answer) : null;
    const parts = r.verdict === 'partly' && !from && openParts(claim, r);
    if (r.verdict === 'confirmed' && carrying(from)) {
      report.confirmed.push(claim.id);
      report.backing[claim.id] = backing;
    } else if (parts && backing.length) {
      const reason = `${PART}${parts.map((p) => `"${p}"`).join('; ')}`;
      if (open(hit, reason) === reason) {
        report.partial.push({ id: claim.id, parts });
        report.backing[claim.id] = backing;
      }
      report.unconfirmed.push({ id: claim.id, reason: open(hit, reason) });
    } else if (r.verdict === 'differs' && backing.length && to && to === from)
      report.unconfirmed.push({
        id: claim.id,
        reason: 'the reader contradicted itself',
      });
    else if (
      r.verdict === 'differs' &&
      backing.length &&
      (!to ||
        isGap(to) ||
        (pages.length > 1 && !pages.every((p) => p.page.ok && p.page.whole)))
    ) {
      // A page we couldn't read in full may carry what these lack (a DPA behind a "stated" FAQ), or the value is in our own
      // words, which no second reader can compare: the answer stays and is flagged.
      report.review.push({
        id: claim.id,
        quote: backing[0].quote,
        reason: String(r.reason ?? ''),
      });
    } else if (r.verdict === 'differs' && carrying(to)) {
      const { url, quote } = carrying(to);
      report.proposals.push({
        id: claim.id,
        file: claim.file,
        vendor: claim.vendor,
        name: claim.name ?? claim.vendor,
        field: claim.field,
        value: claim.value,
        url,
        urls: pages.map((p) => p.url),
        quote,
        backing,
        from,
        to,
      });
    } else {
      const reason =
        r.verdict === 'confirmed' || r.verdict === 'differs'
          ? backing.length
            ? "the quote doesn't carry the answer"
            : 'quote not found on the page'
          : r.verdict === 'partly'
            ? 'the reader left a part open without naming it'
            : String(r.reason ?? r.verdict ?? 'no verdict');
      report.unconfirmed.push({ id: claim.id, reason: open(hit, reason) });
    }
  }
  for (const [id, hit] of claims)
    if (!seen.has(id)) report.unconfirmed.push({ id, reason: open(hit, NONE) });
  finish(planData, report);
  return report;
}

/** A price sheet has one date for all its pages, so each of them must back a line of it. */
export const sheetCovered = (u, report) =>
  u.kind !== 'pricing' ||
  u.pages.every((pg) =>
    u.claims.some((c) =>
      (report.backing[c.id] ?? []).some((b) => b.url === pg.url),
    ),
  );

/** idle: { claimId: urls }, pages read in full from which no reader took a word for a confirmed answer. */
const finish = (planData, report) => {
  const ok = new Set(report.confirmed);
  report.idle = {};
  const left = (c) => {
    const done = new Set([
      ...(report.backing[c.id] ?? []).map((b) => b.url),
      ...(report.dropped[c.id] ?? []),
    ]);
    return (c.urls ?? []).filter((url) => !done.has(url));
  };
  for (const c of planData.units.flatMap((u) => u.claims)) {
    const idle = left(c).filter(
      (url) =>
        report.whole.includes(url) &&
        !(report.used?.[c.id] ?? []).includes(url),
    );
    if (ok.has(c.id) && idle.length) report.idle[c.id] = idle;
  }
  report.incomplete_units = planData.units
    .filter(
      (u) =>
        !u.claims.every((c) => ok.has(c.id) && !left(c).length) ||
        !sheetCovered(u, report),
    )
    .map((u) => u.key);
};

/**
 * What the second reader gets: every proposed change, and every other answer of the day (Simon, 1 Jan 2027), except on pages we
 * couldn't open and pages word for word as two readers last confirmed them. For an answer it is told neither ours nor the first
 * reader's. Our own words (a note, a summary line) can only be confirmed, so there it is asked whether the pages state them.
 */
export function secondItems(planData, report) {
  const open = new Map(report.unconfirmed.map((u) => [u.id, u.reason]));
  const ok = new Set(report.confirmed);
  const ask = (wanted) =>
    planData.units.flatMap((u) =>
      u.claims
        .filter((c) => wanted(c, u))
        .map((c) => {
          const answer = answerOf(c.field, c.value);
          return {
            key: c.id,
            name: c.name ?? c.vendor,
            field: c.field,
            value: c.value,
            urls: pagesOf(u, c).map((pg) => pg.url),
            to: answer ?? STATED,
            change: false,
            ...(answer ? {} : { statement: c.value }),
          };
        }),
    );
  return [
    ...report.proposals.map((p) => ({
      key: p.id,
      name: p.name,
      field: p.field,
      value: p.value,
      urls: p.urls,
      to: p.to,
      change: true,
    })),
    ...ask((c) => open.has(c.id) && open.get(c.id) !== UNREAD),
    ...ask((c, u) => ok.has(c.id) && !u.same),
  ].filter((i) => i.change || i.statement || !isGap(i.to));
}

/**
 * The report once the second reader has answered. An answer is confirmed only when both readers give it: one reader's yes,
 * whichever reader it is, leaves the old date (Simon, 1 Jan 2027). Two lists say why an answer isn't confirmed, and no answer is in
 * both (Simon, 2 Jan 2027): `split`, where each reader found an answer and the two differ, and `unbacked`, where a reader says the
 * sources don't state our answer or some of our words. `backing` then holds only the
 * sources both readers quoted: of an answer with a part open, those of the rest, and only if both left the same part open.
 * A change the second doesn't agree with is held: our answer stays. A source comes
 * off an answer only when both readers gave the same answer, read that page in full and took nothing from it.
 */
export function withSecond(planData, report, items, answerFor) {
  const out = structuredClone(report);
  out.held = [];
  out.split = [];
  out.unbacked = [];
  out.used = {};
  const agreed = new Set(
    planData.units
      .filter((u) => u.same)
      .flatMap((u) => u.claims.map((c) => c.id)),
  );
  const split = (item, first, other) =>
    out.split.push({
      name: item.name,
      field: fieldLabel(item.field),
      first,
      second: other,
    });
  const unbacked = (item, words) =>
    out.unbacked.push({
      name: item.name,
      field: fieldLabel(item.field),
      words: words ?? [],
    });
  const openWhy = new Map(report.unconfirmed.map((u) => [u.id, u.reason]));
  out.first_pass_confirmed = report.confirmed.length;
  const unused = (urls, backing) =>
    urls.filter(
      (url) => out.whole.includes(url) && !backing.some((b) => b.url === url),
    );
  for (const item of items) {
    const second = answerFor(item.key);
    const why = disagreement(item, item.to, second);
    const theirs = second.quotes ?? [];
    const answered = second.answer || why === NOT_STATED;
    if (item.change) {
      const p = out.proposals.find((x) => x.id === item.key);
      if (!why) {
        const used = merge(p.backing, theirs);
        p.second_quote = second.quote;
        p.backing = shared(p.backing, theirs);
        p.dropped = unused(p.urls, used);
        if (p.backing.length) continue;
      }
      out.proposals = out.proposals.filter((x) => x !== p);
      out.held.push({ ...p, why: why ?? ELSEWHERE });
      if (!why) continue;
      if (answered) split(item, 'change', 'no');
    } else if (report.confirmed.includes(item.key)) {
      if (!why) {
        const used = merge(report.backing[item.key], theirs);
        out.used[item.key] = used.map((b) => b.url);
        out.backing[item.key] = shared(report.backing[item.key], theirs);
        if (!out.backing[item.key].length) continue;
        agreed.add(item.key);
        const gone = unused(report.idle[item.key] ?? [], used);
        if (gone.length) out.dropped[item.key] = gone;
      } else {
        out.unconfirmed.push({
          id: item.key,
          reason: why,
          // No usable second reading says nothing about the vendor's page: read again in a week, never queued.
          ...(!answered && { ours: true }),
        });
        if (second.answer && !isGap(second.answer)) split(item, 'yes', 'no');
        else if (answered) unbacked(item, openParts(item, second));
      }
    }
    const part = report.partial.find((x) => x.id === item.key);
    if (report.review.some((x) => x.id === item.key)) {
      if (!why) split(item, 'no', 'yes');
    } else if (openWhy.has(item.key) && !isOurGap(openWhy.get(item.key)))
      unbacked(item, part?.parts ?? openParts(item, second));
    if (!part) continue;
    const open = openParts(item, second);
    const both = open && sameParts(part.parts, open);
    out.backing[item.key] = both
      ? shared(report.backing[item.key], theirs)
      : [];
    if (both) agreed.add(item.key);
  }
  for (const id of report.confirmed)
    if (!agreed.has(id) && !out.unconfirmed.some((u) => u.id === id))
      out.unconfirmed.push({
        id,
        reason: out.used[id] ? ELSEWHERE : 'no second reading this time',
        ours: true,
      });
  out.confirmed = report.confirmed.filter((id) => agreed.has(id));
  out.partial = report.partial.filter((x) => agreed.has(x.id));
  out.first_pass_confirmed = out.confirmed.length;
  finish(planData, out);
  return out;
}

// docs/SOURCE_UPGRADES.md: answers neither pass could confirm, or only in part, for the discovery desk to find a better
// primary source. One row an answer (and one a gap a page may now fill): it is added once (no daily churn) and removed when
// the answer is confirmed.
const QUEUE_TITLE = '# Source upgrades';
const QUEUE_TABLE =
  '| Vendor | Field | Cited source | Why not confirmed | Since |\n|---|---|---|---|---|\n';
const GAP = 'May now be published';
const cell = (s) =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\|/g, '\\|')
    .slice(0, 400);
const cellsOf = (line) =>
  line.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
const kindOf = (reason) =>
  reason.startsWith(GAP) ? 'gap' : reason.startsWith(PART) ? 'part' : 'whole';
const splitQueue = (text) => {
  let doc = text?.trim() ? text : `${QUEUE_TITLE}\n\n`;
  if (!doc.includes(QUEUE_TABLE))
    doc = `${doc.replace(/\s*$/, '\n\n')}${QUEUE_TABLE}`;
  const [head, rest] = doc.split(QUEUE_TABLE);
  const lines = rest.split('\n');
  const end = lines.findIndex((l) => !l.startsWith('|'));
  return {
    head,
    rows: (end === -1 ? lines : lines.slice(0, end))
      .filter(Boolean)
      .map((line) => {
        const [, vendor, field, , reason, since] = cellsOf(line);
        return { line, vendor, field, kind: kindOf(reason), since };
      }),
    tail: end === -1 ? '' : lines.slice(end).join('\n'),
  };
};
const sameAnswer = (a) => (b) =>
  a.vendor === b.vendor &&
  a.field === b.field &&
  (a.kind === 'gap') === (b.kind === 'gap');

/** Has a part of this answer been without a source for as long as an answer may go unchecked? Then none of it is re-dated. */
export function partOverdue(text, vendor, field, today) {
  const row = splitQueue(text).rows.find(
    (r) => r.kind === 'part' && r.vendor === vendor && r.field === field,
  );
  return !!row && days(today) - days(row.since) >= LATE_DAYS;
}

export function upgradeQueue(text, failed, confirmed, today) {
  const { head, rows, tail } = splitQueue(text);
  let kept = rows.filter(
    (r) => r.kind === 'gap' || !confirmed.some(sameAnswer(r)),
  );
  for (const f of failed) {
    const r = { ...f, kind: kindOf(f.reason) };
    const old = kept.find(sameAnswer(r));
    const line = (since) =>
      `| ${r.vendor} | ${r.field} | ${r.url} | ${cell(r.reason)} | ${since} |`;
    if (old && old.kind === r.kind) {
      if (r.kind === 'part') old.line = line(old.since); // which part may change; how long one has been open doesn't
      continue;
    }
    kept = kept.filter((x) => x !== old);
    kept.push({ ...r, line: line(today), since: today });
  }
  return `${head}${QUEUE_TABLE}${kept.map((r) => `${r.line}\n`).join('')}${tail}`;
}

/** The pages of some units, each once. */
export const pagesIn = (units) => [
  ...new Map(units.flatMap((u) => u.pages).map((pg) => [pg.n, pg])).values(),
];

/** What the first reader is asked, for its prompt (ops/prompts/verify.md). */
export function firstAsk(units, gaps) {
  const asked = units
    .flatMap((u) => u.claims.map((c) => ({ c, u })))
    .map(({ c, u }, i) => ({
      id: i + 1,
      vendor: c.name ?? c.vendor,
      field: c.field,
      value: c.value,
      ...(answerOf(c.field, c.value) && {
        question: question(c.field, c.value),
      }),
      pages: pagesOf(u, c).map((pg) => pg.n),
    }));
  const open = gaps.map((g, i) => ({
    id: `g${i + 1}`,
    vendor: g.vendor,
    pages: pagesIn(units)
      .filter((pg) => g.urls.includes(pg.url))
      .map((pg) => pg.n),
    asks: fieldLabel(g.field),
    field: g.field,
  }));
  // Each kind of gap question once, not once per vendor.
  const asks = Object.fromEntries(
    [...new Set(gaps.map((g) => g.field))].map((f) => [f, question(f)]),
  );
  return {
    count: asked.length,
    fields: [...new Set([...asked, ...open].map((x) => x.field))],
    CLAIMS: asked.map((a) => JSON.stringify(a)).join('\n'),
    GAPS: gaps.length
      ? `${JSON.stringify(asks, null, 1)}\n${open.map((g) => JSON.stringify(g)).join('\n')}`
      : 'none',
  };
}

// ---------- answers nobody can settle (Simon, 2 Jan 2027) ----------
/** Days between the two tries. */
export const SETTLE_AGAIN_DAYS = 7;
// The kinds of answer that can be hidden on their own; the rest are our own words.
const SETTLED_FIELDS =
  /^(isolation|pricing|regions|sovereignty\.\w+|compliance\.\w+)$/;
const openWhole = (text) =>
  splitQueue(text).rows.filter(
    (r) => r.kind === 'whole' && SETTLED_FIELDS.test(r.field),
  );

/** Unit keys whose open answer has waited a week: both readers look at them first. */
export function secondTries(text, units, unsettled, today) {
  const rows = openWhole(text).filter(
    (r) =>
      days(today) - days(r.since) >= SETTLE_AGAIN_DAYS &&
      !unsettled.some((u) => u.vendor === r.vendor && u.field === r.field),
  );
  return units
    .filter((u) =>
      u.claims.some((c) =>
        rows.some((r) => r.vendor === c.vendor && r.field === c.field),
      ),
    )
    .map((u) => u.key);
}

/**
 * data/unsettled.yaml after a day. failed: today's answers both readers looked at and couldn't confirm; confirmed: those they did.
 * before: the queue as it stood this morning. An answer joins on its second failed try, a week or more after the first, and leaves
 * as soon as both readers agree.
 */
export function settleOrHide(unsettled, before, failed, confirmed, today) {
  const same = (a) => (b) => a.vendor === b.vendor && a.field === b.field;
  const kept = unsettled.filter((u) => !confirmed.some(same(u)));
  const waited = openWhole(before).filter(
    (r) => days(today) - days(r.since) >= SETTLE_AGAIN_DAYS,
  );
  const fresh = failed
    .filter((f) => waited.some(same(f)) && !kept.some(same(f)))
    .map(({ vendor, field }) => ({ vendor, field, since: today }));
  return [...kept, ...fresh].sort(
    (a, b) =>
      a.vendor.localeCompare(b.vendor) || a.field.localeCompare(b.field),
  );
}
