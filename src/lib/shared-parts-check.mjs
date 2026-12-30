// The monthly re-check of the dedicated-or-shared pilot, without the network (scripts/shared-parts-check.mjs reads the
// pages). Free: no model. It can only confirm that a page still says what we quoted, or flag an answer for a person or
// a desk to re-read. It never writes an answer.
import { createHash } from 'node:crypto';

export const answerKey = (vendor, viewId, part) =>
  `${vendor}/${viewId ?? 'main'}/${part}`;

const ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};
/** One kind of quote mark, one kind of space, no empty lines. @param {string} text */
export const tidy = (text) =>
  text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ ?\n[\n ]*/g, '\n');

/** A page's text, one block per line, so that a sentence can't run into the next heading. @param {string} html */
export const pageText = (html) =>
  tidy(
    html
      .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(
        /<\/?(p|div|li|ul|ol|h[1-6]|t[dhr]|table|section|article|header|footer|nav|br|pre|dt|dd)\b[^>]*>/gi,
        '\n',
      )
      .replace(/<[^>]*>/g, '')
      .replace(/&#x([0-9a-f]{1,6});/gi, (_, h) =>
        String.fromCodePoint(Number.parseInt(h, 16)),
      )
      .replace(/&#(\d{1,7});/g, (_, n) => String.fromCodePoint(Number(n)))
      .replace(/&([a-z]{2,6});/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m),
  );

export const sentences = (text) =>
  text
    .split(/\n|(?<=[.!?]) /)
    .map((s) => s.trim())
    .filter(Boolean);
// Some pages carry their builder's data and code in the text. It names every product and changes at each rebuild, so it
// says nothing about the page's own words (Nebius's contract page, 30 Dec 2026).
const CODE = /"\s*:\s*(["{[\d]|true|false|null)|\\u00[0-9a-f]{2}|_jsxs?\(/i;
const prose = (text) => sentences(text).filter((s) => !CODE.test(s));
const hash = (s) =>
  createHash('sha256').update(s.toLowerCase()).digest('hex').slice(0, 10);

const WHO =
  /tenan|customer|\bshar(e|ed|es|ing)\b|dedicated|isolat|exclusiv|separat|segregat|account/i;
const ABOUT = {
  gpu: /\bgpus?\b/i,
  'host-server': /\b(servers?|hosts?|nodes?|machines?|hardware)\b/i,
  network: /network|\bvpcs?\b|fabric/i,
  storage: /storage|\bstored?\b|bucket|\bdisks?\b|volume/i,
  'control-plane': /control plane/i,
  logs: /\blog(s|ged|ging)?\b/i,
  'prompt-caching': /cach(e|ed|es|ing)\b/i,
  'staff-access': /employee|personnel|\bstaff\b|support access|our engineers/i,
};

/**
 * What one source says now: the sentence a quote sits in, or (for a page that didn't say) the sentences that touch the
 * part. null when the quote is gone.
 */
export function fingerprint(text, part, quote) {
  if (!quote) return [...new Set(aboutPart(text, part).map(hash))].sort();
  const q = quote.replace(/\s+/g, ' ');
  const one = prose(text).filter((s) => s.includes(q));
  if (one.length) return [...new Set(one.map(hash))].sort();
  // A quote that runs over two sentences or blocks.
  return text.replace(/\s+/g, ' ').includes(q) ? [hash(q)] : null;
}

/** The sentences of a page that touch a part and say who uses it. @param {string} text @param {string} part */
export const aboutPart = (text, part) =>
  prose(text).filter((s) => ABOUT[part].test(s) && WHO.test(s));

/** The sentences a page didn't have at the last baseline, for the run's log. @param {any} record @param {string} url */
export const newSentences = (record, url, text, part) =>
  [...new Set(aboutPart(text, part))].filter(
    (s) => !(record.base[url] ?? []).includes(hash(s)),
  );

/** Every answer in the pilot, with what to re-read for it. @param {any[]} files */
export const answersToCheck = (files) =>
  files.flatMap((d) =>
    [
      [null, d.parts],
      ...(d.second_view ? [[d.second_view.id, d.second_view.parts]] : []),
    ].flatMap(([viewId, parts]) =>
      parts.map((p) => ({
        key: answerKey(d.vendor, viewId, p.part),
        part: p.part,
        checked: p.checked ?? d.checked,
        sources: [
          ...p.sources,
          ...p.notes,
          // The product note is what makes the first part's answer about the right product.
          ...(p.part === 'gpu' && viewId === null && d.product_note
            ? [d.product_note]
            : []),
        ].map(({ url, quote }) => ({ url, quote })),
      })),
    ),
  );

/**
 * One answer against the pages as they are now.
 * @param {ReturnType<typeof answersToCheck>[number]} a
 * @param {any} was its record from the last run, if any
 * @param {(url: string) => { state: 'ok' | 'missing' | 'unread', text?: string }} page
 * @param {string} today
 */
export function checkAnswer(a, was, page, today) {
  const id = (s) => (s.quote ? `${s.url} "${hash(s.quote)}"` : s.url);
  // A new reading, or other evidence, starts a new baseline.
  const same =
    was?.checked === a.checked &&
    Object.keys(was.base).every((k) => a.sources.some((s) => id(s) === k));
  const base = same ? { ...was.base } : {};
  let flag;
  let unread = false;
  const raise = (why, url) => {
    flag ??= { why, url, since: (same && was.flag?.since) || today };
  };
  for (const s of a.sources) {
    const p = page(s.url);
    if (p.state === 'unread') {
      unread = true;
      continue;
    }
    if (p.state === 'missing') {
      raise('missing', s.url);
      continue;
    }
    const now = fingerprint(p.text ?? '', a.part, s.quote);
    if (!now) {
      raise('quote', s.url);
      continue;
    }
    const before = base[id(s)];
    if (!before) base[id(s)] = now;
    else if (
      s.quote
        ? !now.some((h) => before.includes(h))
        : now.some((h) => !before.includes(h))
    )
      raise(s.quote ? 'context' : 'gap', s.url);
  }
  // A page that couldn't be read clears nothing and confirms nothing.
  if (!flag && unread && same) flag = was.flag;
  const read = !flag && !unread ? today : same ? was.read : a.checked;
  return {
    checked: a.checked,
    read,
    ...(unread ? { unread: true } : {}),
    ...(flag ? { flag } : {}),
    base,
  };
}
