// The verification desk's logic (docs/SPEC_phase1_desks.md 3.1). Pure functions:
// scripts/verify-desk.mjs does the file and process work.
//
// A unit is what one day's rotation re-reads: one cited source URL across the
// vendor profiles, or one pricing sheet in data/pricing/ (all its source pages,
// dated by its `checked`). Dates move only for claims whose quote is on the page
// as rendered, and only by editing the date scalar in the YAML text, so comments,
// folded notes and layout are never re-serialised.
import { isMap, isSeq, parseDocument } from 'yaml';

const DATE = /\d{4}-\d{2}-\d{2}/;
const MIN_QUOTE_CHARS = 8;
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

// 4 pages a day; 6 once 4 a day would take more than 45 days to cycle.
export function dailyPageCount(totalPages) {
  return Math.ceil(totalPages / 4) > 45 ? 6 : 4;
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

const normalise = (s) =>
  String(s ?? '')
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function quoteOnPage(pageText, quote) {
  const q = normalise(quote);
  return q.length >= MIN_QUOTE_CHARS && normalise(pageText).includes(q);
}

export function applyTextEdit(text, oldText, newText) {
  if (!oldText || text.split(oldText).length !== 2) {
    throw new Error('old text must occur exactly once');
  }
  return text.replace(oldText, () => newText);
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

const unreadable = (text) => text.startsWith('UNREADABLE');

// Check each result against the page text and sort it into confirmed, proposals and
// unconfirmed. Returns the report; does not write files.
export function judge(planData, results, pageText) {
  const claims = new Map();
  for (const u of planData.units)
    for (const c of u.claims) claims.set(c.id, { claim: c, unit: u });
  const seen = new Set();
  const report = {
    confirmed: [],
    proposals: [],
    review: [],
    unconfirmed: [],
    unreadable: [],
  };
  for (const u of planData.units) {
    for (const pg of u.pages)
      if (unreadable(pageText(pg))) report.unreadable.push(pg.url);
  }
  for (const r of Array.isArray(results) ? results : []) {
    const hit = claims.get(r?.id);
    if (!hit || seen.has(r.id)) continue;
    seen.add(r.id);
    const { claim, unit } = hit;
    const pages = unit.pages.filter(
      (pg) => claim.url === null || pg.url === claim.url,
    );
    const onPage = pages.some(
      (pg) => !unreadable(pageText(pg)) && quoteOnPage(pageText(pg), r.quote),
    );
    if (r.verdict === 'confirmed' && onPage) report.confirmed.push(claim.id);
    else if (
      r.verdict === 'differs' &&
      onPage &&
      (claim.fieldSources ?? 1) > 1
    ) {
      // Another page may carry what this one lacks (a DPA behind a "stated" FAQ):
      // a person or a later run decides, the desk doesn't edit.
      report.review.push({
        id: claim.id,
        quote: r.quote,
        reason: String(r.reason ?? r.summary ?? ''),
      });
    } else if (
      r.verdict === 'differs' &&
      onPage &&
      r.old_text &&
      typeof r.new_text === 'string'
    ) {
      report.proposals.push({
        id: claim.id,
        file: claim.file,
        vendor: claim.vendor,
        field: claim.field,
        url: claim.url ?? unit.pages[0].url,
        quote: r.quote,
        old_text: r.old_text,
        new_text: r.new_text,
        summary: String(r.summary ?? ''),
      });
    } else {
      const reason =
        r.verdict === 'confirmed' || r.verdict === 'differs'
          ? 'quote not found on the page'
          : String(r.reason ?? r.verdict ?? 'no verdict');
      report.unconfirmed.push({ id: claim.id, reason });
    }
  }
  for (const id of claims.keys())
    if (!seen.has(id)) report.unconfirmed.push({ id, reason: 'no result' });
  const ok = new Set(report.confirmed);
  report.incomplete_units = planData.units
    .filter((u) => !u.claims.every((c) => ok.has(c.id)))
    .map((u) => u.key);
  return report;
}
