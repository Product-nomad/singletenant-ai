// The second reader (Simon, 31 Dec 2026): before a job changes a published answer, someone who sees neither our answer nor the
// first reader's reads the same pages in full and must give the same answer. If not, our answer stays and is flagged.
import {
  answerLabel,
  isGap,
  question,
  readAnswer,
  wordsCarry,
} from './answers.mjs';
import { backedBy } from './quotes.mjs';

/** Characters of page text one reading may hold. Past this, items wait: fewer answers, never part of a page. */
// It is as much as one answer's own pages may hold (PAGE_CHARS in verify-desk.mjs), so a day the first reader read always fits.
export const SECOND_LIMIT = 400_000;

/** USD to set aside for one Sonnet reading, at the box's meter prices (vpc-config platform/config.json): $2 in, $10 out. */
export function secondCap(chars, questions) {
  const tokens = { in: chars / 2.3 + 3_000, out: 4_000 + questions * 650 };
  const usd = (tokens.in * 2 + tokens.out * 10) / 1e6;
  return Math.min(1.3, Math.max(0.1, Math.ceil(usd * 20) / 20));
}

export const NOT_STATED = "the pages don't state all of it";

/**
 * What the second reader is asked. Items: { key, name, field, value, urls, statement? }. For an answer, nothing here says what
 * we publish, what the first reader said, or that anything changed.
 */
export function secondQuestions(items) {
  return items.map((i, n) => ({
    id: n + 1,
    product: i.name,
    question: i.statement
      ? `Do the pages, taken together, state every part of this: ${JSON.stringify(i.statement)}? yes, no or unknown.`
      : question(i.field, i.value),
    pages: i.pages.map((p) => p.n),
  }));
}

/**
 * Items whose pages fit, in order; the rest wait. pageOf(url) -> readPage().
 * @returns {{ items: any[], pages: any[], waiting: any[], chars: number }}
 */
export function fitItems(items, pageOf, limit) {
  const pages = new Map();
  const taken = [];
  const waiting = [];
  let chars = 0;
  for (const item of items) {
    const fresh = [...new Set(item.urls)].filter((u) => !pages.has(u));
    const more = fresh.reduce((n, u) => n + pageOf(u).text.length, 0);
    if (chars + more > limit) {
      waiting.push(item);
      continue;
    }
    for (const url of fresh)
      pages.set(url, { n: pages.size + 1, url, page: pageOf(url) });
    chars += more;
    taken.push({
      ...item,
      pages: [...new Set(item.urls)].map((u) => pages.get(u)),
    });
  }
  return { items: taken, pages: [...pages.values()], waiting, chars };
}

/** One answer of the second reader, checked: { answer, quote, url, quotes: [{ url, quote }] } or { why }. */
export function secondAnswer(item, row) {
  if (!row) return { why: 'the second reader gave no answer' };
  const quotes = backedBy(item.pages, row);
  if (item.statement) {
    if (row.answer !== 'yes')
      return {
        why: NOT_STATED,
        ...(row.answer === 'no' && { quotes, missing: row.missing }),
      };
    return quotes.length
      ? { answer: 'yes', ...quotes[0], quotes }
      : { why: "the second reader's quote isn't on the page" };
  }
  const answer = readAnswer(item.field, row.answer);
  if (!answer) return { why: "the second reader's answer wasn't usable" };
  if (isGap(answer))
    // Only pages read in full can show that something is missing.
    return item.pages.every((p) => p.page.ok && p.page.whole)
      ? { answer }
      : {
          why: "a page couldn't be read in full, so nothing can be called missing",
        };
  if (!quotes.length)
    return { why: "the second reader's quote isn't on the page" };
  const main = quotes.find((q) =>
    wordsCarry(item.field, answer, q.quote, q.url),
  );
  return main
    ? { answer, ...main, quotes }
    : { why: "the second reader's quote doesn't carry the answer" };
}

/** null when the second reader agrees with `to`, else why not. */
export function disagreement(_item, to, second) {
  if (second.why) return second.why;
  return second.answer === to
    ? null
    : `two readers differ: "${answerLabel(to)}" and "${answerLabel(second.answer)}"`;
}
