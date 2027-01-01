// The verification desk's logic (docs/SPEC_phase1_desks.md 3.1). Pure functions:
// scripts/verify-desk.mjs does the file and process work.
//
// A unit is what one day's rotation re-reads: one cited source URL across the
// vendor profiles, or one pricing sheet in data/pricing/ (all its source pages,
// dated by its `checked`). Dates move only for claims whose quote is on the page
// as rendered, and only by editing the date scalar in the YAML text, so comments,
// folded notes and layout are never re-serialised.
import { createHash } from 'node:crypto';
import { isMap, isSeq, parseDocument } from 'yaml';
import {
  answerOf,
  isGap,
  readAnswer,
  vendorFacts,
  wordsCarry,
} from './answers.mjs';
import { LATE_DAYS } from './late.mjs';
import { quoteOnPage } from './quotes.mjs';
import { disagreement } from './second-reader.mjs';

const DATE = /\d{4}-\d{2}-\d{2}/;
const RETRY_AFTER_DAYS = 7;
const DAY_MS = 86_400_000;

const days = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY_MS);
const minDate = (dates) => [...dates].sort()[0];

function vendorClaims(path, doc) {
  const sources = doc.get('sources');
  if (!isSeq(sources)) return [];
  const data = doc.toJS();
  const perField = new Map();
  for (const n of sources.items)
    perField.set(n.get('field'), (perField.get(n.get('field')) ?? 0) + 1);
  return sources.items.map((node, i) => {
    const field = node.get('field');
    return {
      id: `${path}#${i}`,
      file: path,
      kind: 'vendor',
      vendor: data.slug,
      name: data.name,
      field,
      url: node.get('url'),
      date: String(node.get('verified')),
      value: fieldValue(data, field),
      sourceIndex: i,
      fieldSources: perField.get(field),
    };
  });
}

function fieldValue(data, field) {
  const [head, rest] = field.split('.');
  if (head === 'compliance') {
    return (data.compliance ?? []).find((c) => c.cert === rest) ?? null;
  }
  const v = data[head];
  if (rest && v && typeof v === 'object') return v[rest] ?? null;
  return v ?? null;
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
  const byUrl = new Map();
  const units = [];
  for (const { path, kind, text } of files) {
    const doc = parseDocument(text);
    if (kind === 'pricing') {
      units.push(sheetUnit(path, doc));
      continue;
    }
    for (const claim of vendorClaims(path, doc)) {
      if (!byUrl.has(claim.url)) {
        const unit = {
          key: claim.url,
          kind: 'vendor',
          urls: [claim.url],
          claims: [],
        };
        byUrl.set(claim.url, unit);
        units.push(unit);
      }
      byUrl.get(claim.url).claims.push(claim);
    }
  }
  for (const u of units) {
    if (u.kind === 'vendor') u.date = minDate(u.claims.map((c) => c.date));
  }
  return units.sort(
    (a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key),
  );
}

export function pageCount(units) {
  return units.reduce((n, u) => n + u.urls.length, 0);
}

// A day reads whole pages up to DAY_CHARS of text, oldest check first. CANDIDATES pages are opened, which is free; what
// doesn't fit stays oldest and is first tomorrow. The gate spreads the month's money, so a dear day means a day off.
const STATED = 'yes';
export const CANDIDATES = 10;
export const DAY_CHARS = 130_000;
// One page may be longer than a day's share, up to what one reading can hold.
export const PAGE_CHARS = 400_000;

/** @param {any[]} units @param {(page: any) => { text: string }} pageOf */
export function fitUnits(units, pageOf, limit = DAY_CHARS) {
  const taken = [];
  let chars = 0;
  for (const u of units) {
    const size = u.same
      ? 0
      : u.pages.reduce((n, pg) => n + pageOf(pg).text.length, 0);
    if (chars && size && chars + size > limit) continue;
    taken.push(u);
    chars += size;
  }
  return taken;
}

/**
 * A page whose whole text is word for word what a paid reading confirmed is the same evidence: the same words get the same
 * answer. So it is opened, compared and dated, and the money goes to pages that changed. Anything else is read again: one
 * new word, one changed answer of ours, a page not read in full, or a reading older than
 * SAME_DAYS.
 * seen: { unitKey: { mark, on, claims: { "file#field": { value, quote } }, moved? } }; `moved` marks a page that has changed
 * since, so it waits for a paid reading instead of being compared every day.
 */
export const FULL_DAYS = 120;
// Comparing counts only this long after a paid reading. The answer then goes late by day 120 unless a reader has read the page
// again, so nothing is ever shown as current on a reading older than FULL_DAYS.
export const SAME_DAYS = FULL_DAYS - LATE_DAYS;
// Compared free each day, on top of the paid pages: every settled page comes round about every ten days.
export const FREE_PAGES = 20;
// How much of a site's menu the reader left out: the menu's length, not the page's words (scripts/render-lib.mjs).
const MENU_COUNT = /^\[\d+ lines of the site's menu[^\]]*\]$/m;
const markOf = (u, pageOf) => {
  const texts = u.pages.map(pageOf);
  if (!texts.every((p) => p.ok && p.whole)) return null;
  const words = texts.map((p) =>
    p.text.replace(MENU_COUNT, '').replace(/\s+/g, ' ').trim(),
  );
  return createHash('sha256').update(words.join('\n')).digest('hex');
};
const factOf = (c) => `${c.file}#${c.field}@${c.url ?? ''}`;

/** @returns {any[] | null} the unit's results, when nothing changed since they were read */
export function unchanged(u, seen, pageOf, today) {
  const s = seen[u.key];
  if (!s || s.moved || days(today) - days(s.on) > SAME_DAYS) return null;
  if (s.mark !== markOf(u, pageOf)) return null;
  const out = u.claims.map((c) => {
    const k = s.claims[factOf(c)];
    return (
      k?.value === JSON.stringify(c.value) && {
        id: c.id,
        verdict: 'confirmed',
        quote: k.quote,
      }
    );
  });
  return out.every(Boolean) ? out : null;
}

/** What to remember of a day: units a paid reading confirmed in full. quotes: { claimId: quote }. */
export function remember(seen, planData, report, quotes, pageOf, today) {
  const done = new Set(report.confirmed);
  const out = { ...seen };
  for (const u of planData.units) {
    if (u.same) continue;
    delete out[u.key];
    const mark = markOf(u, pageOf);
    if (!mark || !u.claims.every((c) => done.has(c.id) && quotes[c.id]))
      continue;
    out[u.key] = {
      mark,
      on: today,
      claims: Object.fromEntries(
        u.claims.map((c) => [
          factOf(c),
          { value: JSON.stringify(c.value), quote: quotes[c.id] },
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
 * Oldest first; of two as old, the one read by a paid reader longest ago. A page we read but couldn't confirm keeps its old
 * date, so it counts from the day we read it: otherwise it would return every week ahead of pages nobody has read yet.
 */
const oldestFirst = (seen, attempts) => (a, b) =>
  lastRead(a, attempts).localeCompare(lastRead(b, attempts)) ||
  (seen[a.key]?.on ?? '').localeCompare(seen[b.key]?.on ?? '') ||
  a.key.localeCompare(b.key);

/** A day's pages: the oldest that need a reader, and the oldest that only need comparing (free). */
export function pickDay(units, seen, attempts, today) {
  const sorted = [...units].sort(oldestFirst(seen, attempts));
  return [
    ...pickUnits(
      sorted.filter((u) => !freeNow(u, seen, today)),
      CANDIDATES,
      attempts,
      today,
    ),
    ...pickUnits(
      sorted.filter((u) => freeNow(u, seen, today) && u.date < today),
      FREE_PAGES,
      attempts,
      today,
    ),
  ].sort(oldestFirst(seen, attempts));
}

// attempts: { unitKey: 'YYYY-MM-DD' } of runs that couldn't confirm the whole unit.
// Such a unit waits RETRY_AFTER_DAYS, so one unreadable page can't pin the queue.
export function pickUnits(units, count, attempts, today) {
  const picked = [];
  let pages = 0;
  for (const u of units) {
    const last = attempts[u.key];
    if (last && days(today) - days(last) < RETRY_AFTER_DAYS) continue;
    if (picked.length && pages + u.urls.length > count) continue;
    picked.push(u);
    pages += u.urls.length;
    if (pages >= count) break;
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
// profile: each confirmed source date, then any evidence block (compliance entry,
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
  for (const c of confirmed) {
    if (dates[c.sourceIndex] === today) continue;
    dates[c.sourceIndex] = today;
    edits.push({
      node: sources.items[c.sourceIndex].get('verified', true),
      date: today,
    });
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

const UNREAD = 'source page unreadable';
const CUT = 'page not read in full';
const NONE = 'no result';
/** Reasons that say something about our reading, not about the vendor: never a reason to change or queue an answer. */
export const isOurGap = (reason) => [UNREAD, CUT, NONE].includes(reason);

/** What we couldn't verify for the vendors of a day's pages, so a page that now answers it isn't missed. */
export function gapsFor(units, files) {
  const out = [];
  const seen = new Set();
  for (const u of units) {
    if (u.kind !== 'vendor') continue;
    for (const c of u.claims) {
      if (seen.has(`${c.vendor} ${u.key}`)) continue;
      seen.add(`${c.vendor} ${u.key}`);
      const data = parseDocument(
        files.find((f) => f.path === c.file).text,
      ).toJS();
      for (const [field, f] of vendorFacts(data))
        if (isGap(f.answer) && field !== 'regions')
          out.push({
            id: `gap:${c.vendor}:${field}:${u.key}`,
            vendor: c.vendor,
            field,
            url: u.key,
          });
    }
  }
  return out;
}

// Check each result against the page text and sort it into confirmed, proposals, review, found and unconfirmed. Returns
// the report; does not write files. pageOf(page) -> readPage().
export function judge(planData, results, pageOf) {
  const claims = new Map();
  for (const u of planData.units)
    for (const c of u.claims) claims.set(c.id, { claim: c, unit: u });
  const gaps = new Map((planData.gaps ?? []).map((g) => [g.id, g]));
  const seen = new Set();
  const report = {
    confirmed: [],
    proposals: [],
    review: [],
    found: [],
    unconfirmed: [],
    unreadable: planData.units
      .flatMap((u) => u.pages)
      .filter((pg) => !pageOf(pg).ok)
      .map((pg) => pg.url),
  };
  const pagesOf = ({ claim, unit }) =>
    unit.pages.filter((pg) => claim.url === null || pg.url === claim.url);
  // Why a claim is open: a page we couldn't read in full shows nothing.
  const open = (hit, reason) => {
    const pages = pagesOf(hit).map(pageOf);
    if (pages.every((p) => !p.ok)) return UNREAD;
    return pages.every((p) => p.ok && p.whole) ? reason : CUT;
  };
  const quoted = (hit, quote) =>
    pagesOf(hit).find(
      (pg) => pageOf(pg).ok && quoteOnPage(pageOf(pg).text, quote),
    );
  for (const r of Array.isArray(results) ? results : []) {
    const gap = gaps.get(r?.id);
    if (gap && r.verdict === 'found') {
      const answer = readAnswer(gap.field, r.answer);
      const page = planData.units
        .flatMap((u) => u.pages)
        .find((pg) => pg.url === gap.url);
      if (
        answer &&
        !isGap(answer) &&
        quoteOnPage(pageOf(page).text, r.quote) &&
        wordsCarry(gap.field, answer, String(r.quote), gap.url)
      )
        report.found.push({ ...gap, answer, quote: String(r.quote) });
      continue;
    }
    const hit = claims.get(r?.id);
    if (!hit || seen.has(r.id)) continue;
    seen.add(r.id);
    const { claim } = hit;
    const page = quoted(hit, r.quote);
    const from = answerOf(claim.field, claim.value);
    const carries = (answer) =>
      !answer || wordsCarry(claim.field, answer, String(r.quote), page.url);
    const to =
      r.verdict === 'differs' ? readAnswer(claim.field, r.answer) : null;
    if (r.verdict === 'confirmed' && page && carries(from))
      report.confirmed.push(claim.id);
    else if (r.verdict === 'differs' && page && to && to === from)
      report.unconfirmed.push({
        id: claim.id,
        reason: 'the reader contradicted itself',
      });
    else if (
      r.verdict === 'differs' &&
      page &&
      ((claim.fieldSources ?? 1) > 1 || !to || isGap(to))
    ) {
      // Another page may carry what this one lacks (a DPA behind a "stated" FAQ), or the value is in our own words,
      // which no second reader can compare: the answer stays and is flagged.
      report.review.push({
        id: claim.id,
        quote: r.quote,
        reason: String(r.reason ?? ''),
      });
    } else if (r.verdict === 'differs' && page && carries(to)) {
      report.proposals.push({
        id: claim.id,
        file: claim.file,
        vendor: claim.vendor,
        name: claim.name ?? claim.vendor,
        field: claim.field,
        value: claim.value,
        url: page.url,
        urls: pagesOf(hit).map((pg) => pg.url),
        quote: r.quote,
        from,
        to,
      });
    } else {
      const reason =
        r.verdict === 'confirmed' || r.verdict === 'differs'
          ? page
            ? "the quote doesn't carry the answer"
            : 'quote not found on the page'
          : String(r.reason ?? r.verdict ?? 'no verdict');
      report.unconfirmed.push({ id: claim.id, reason: open(hit, reason) });
    }
  }
  for (const [id, hit] of claims)
    if (!seen.has(id)) report.unconfirmed.push({ id, reason: open(hit, NONE) });
  finish(planData, report);
  return report;
}

const finish = (planData, report) => {
  const ok = new Set(report.confirmed);
  report.incomplete_units = planData.units
    .filter((u) => !u.claims.every((c) => ok.has(c.id)))
    .map((u) => u.key);
};

/**
 * What the second reader gets: every proposed change, then what the first reader left open. For an answer it is told neither
 * ours nor the first reader's. Our own words (a note, a summary line) can only be confirmed, so there it is asked whether the
 * pages state them.
 */
export function secondItems(planData, report) {
  const open = new Map(report.unconfirmed.map((u) => [u.id, u.reason]));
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
    ...planData.units.flatMap((u) =>
      u.claims
        .filter((c) => open.has(c.id) && open.get(c.id) !== UNREAD)
        .map((c) => ({
          key: c.id,
          name: c.name ?? c.vendor,
          field: c.field,
          value: c.value,
          urls: c.url === null ? u.pages.map((pg) => pg.url) : [c.url],
          to: answerOf(c.field, c.value) ?? STATED,
          change: false,
          ...(answerOf(c.field, c.value) ? {} : { statement: c.value }),
        }))
        .filter((i) => i.statement || !isGap(i.to)),
    ),
  ];
}

/** The report once the second reader has answered. A change it doesn't agree with is held: our answer stays. */
export function withSecond(planData, report, items, answerFor) {
  const out = structuredClone(report);
  out.held = [];
  out.first_pass_confirmed = report.confirmed.length;
  for (const item of items) {
    const second = answerFor(item.key);
    const why = disagreement(item, item.to, second);
    if (item.change) {
      const p = out.proposals.find((x) => x.id === item.key);
      if (!why) {
        p.second_quote = second.quote;
        continue;
      }
      out.proposals = out.proposals.filter((x) => x !== p);
      out.held.push({ ...p, why });
    } else if (!why) {
      out.confirmed.push(item.key);
      out.unconfirmed = out.unconfirmed.filter((u) => u.id !== item.key);
    }
  }
  out.second_pass_confirmed = out.confirmed.length - out.first_pass_confirmed;
  finish(planData, out);
  return out;
}

// docs/SOURCE_UPGRADES.md: claims neither pass could confirm, for the discovery desk
// to find a better primary source. A row is keyed by vendor, field and cited URL;
// it is added once (no daily churn) and removed when the claim is confirmed.
const QUEUE_TITLE = '# Source upgrades';
const QUEUE_TABLE =
  '| Vendor | Field | Cited source | Why not confirmed | Since |\n|---|---|---|---|---|\n';
const queueKey = (r) => `${r.vendor}|${r.field}|${r.url}`;
const cell = (s) =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\|/g, '\\|')
    .slice(0, 160);

export function upgradeQueue(text, failed, confirmed, today) {
  let doc = text?.trim() ? text : `${QUEUE_TITLE}\n\n`;
  if (!doc.includes(QUEUE_TABLE))
    doc = `${doc.replace(/\s*$/, '\n\n')}${QUEUE_TABLE}`;
  const [head, rest] = doc.split(QUEUE_TABLE);
  const lines = rest.split('\n');
  const tableEnd = lines.findIndex((l) => !l.startsWith('|'));
  const rows = (tableEnd === -1 ? lines : lines.slice(0, tableEnd)).filter(
    Boolean,
  );
  const tail = tableEnd === -1 ? '' : lines.slice(tableEnd).join('\n');
  const keyOf = (line) => {
    const cells = line.split(/(?<!\\)\|/).map((c) => c.trim());
    return `${cells[1]}|${cells[2]}|${cells[3]}`;
  };
  const drop = new Set(confirmed.map(queueKey));
  const kept = rows.filter((l) => !drop.has(keyOf(l)));
  const have = new Set(kept.map(keyOf));
  for (const r of failed) {
    if (have.has(queueKey(r))) continue;
    have.add(queueKey(r));
    kept.push(
      `| ${r.vendor} | ${r.field} | ${r.url} | ${cell(r.reason)} | ${today} |`,
    );
  }
  return `${head}${QUEUE_TABLE}${kept.map((l) => `${l}\n`).join('')}${tail}`;
}
