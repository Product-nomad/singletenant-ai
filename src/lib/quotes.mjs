// Is a quote on the page as read? Quote marks, dashes and spacing aside, it must be word for word.
const MIN_QUOTE_CHARS = 8;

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

/** The quotes of one answer, one for each page that backs part of it: `quotes`, or a single `quote`. */
export const quotesOf = (r) =>
  [...(Array.isArray(r?.quotes) ? r.quotes : []), r?.quote]
    .map((q) => (q && typeof q === 'object' ? q.quote : q))
    .filter((q, i, a) => typeof q === 'string' && a.indexOf(q) === i);

/**
 * Which pages those quotes are on: [{ url, quote }]. pages: [{ url, page }], page from readPage(). A page may
 * carry two (a table's heading and the product's row). A quote that is on none of them counts for nothing.
 */
export const backedBy = (pages, r) =>
  quotesOf(r).flatMap((quote) =>
    pages
      .filter(({ page }) => page.ok && quoteOnPage(page.text, quote))
      .map(({ url }) => ({ url, quote })),
  );
