// The second reader (Simon, 31 Dec 2026): before a job changes a published answer, someone who sees neither our answer nor the
// first reader's reads the same pages in full and must give the same answer. If not, our answer stays and is flagged.
import {
  answerLabel,
  isGap,
  question,
  readAnswer,
  wordsCarry,
} from './answers.mjs';
import { quoteOnPage } from './quotes.mjs';

/** Characters of page text one reading may hold. Past this, items wait: fewer answers, never part of a page. */
export const SECOND_LIMIT = { sonnet: 90_000, haiku: 330_000 };

/**
 * What the second reader is asked. Items: { key, name, field, value, urls, statement? }. For an answer, nothing here says what
 * we publish, what the first reader said, or that anything changed.
 */
export function secondQuestions(items) {
  return items.map((i, n) => ({
    id: n + 1,
    product: i.name,
    question: i.statement
      ? `Do the pages state this (for a long note, all of the part they are the source for): ${JSON.stringify(i.statement)}? yes, no or unknown.`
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

/** One answer of the second reader, checked: { answer, quote, url } or { why }. */
export function secondAnswer(item, row) {
  if (!row) return { why: 'the second reader gave no answer' };
  if (item.statement) {
    if (row.answer !== 'yes') return { why: "the pages don't state all of it" };
    return item.pages.some(
      (p) => p.page.ok && quoteOnPage(p.page.text, row.quote),
    )
      ? { answer: 'yes', quote: String(row.quote) }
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
  const on = item.pages.filter(
    (p) => p.page.ok && quoteOnPage(p.page.text, row.quote),
  );
  if (!on.length) return { why: "the second reader's quote isn't on the page" };
  const url = on.find((p) =>
    wordsCarry(item.field, answer, String(row.quote), p.url),
  )?.url;
  return url
    ? { answer, quote: String(row.quote), url }
    : { why: "the second reader's quote doesn't carry the answer" };
}

/** null when the second reader agrees with `to`, else why not. */
export function disagreement(_item, to, second) {
  if (second.why) return second.why;
  return second.answer === to
    ? null
    : `two readers differ: "${answerLabel(to)}" and "${answerLabel(second.answer)}"`;
}
