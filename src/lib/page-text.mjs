// A page as the reader saved it (scripts/render-text.mjs): first line says how it went, the rest is the page.
/** @returns {{ ok: boolean, whole: boolean, text: string }} */
export function readPage(file) {
  const t = String(file ?? '');
  const head = t.split('\n', 1)[0];
  const document = t !== '' && !/^(HTTP |UNREADABLE)/.test(head); // a PDF or Word file has no first line of its own
  const ok = document || /^HTTP 200 /.test(head);
  const text = ok ? (document ? t : t.slice(head.length + 1)) : '';
  return {
    ok: ok && text.trim() !== '',
    whole:
      ok &&
      !head.includes('not read in full') &&
      !/\n\[truncated at \d+ characters\]\s*$/.test(t),
    text,
  };
}

/** The pages as a prompt shows them. No page can close its own marker or open another. */
export const pagesBlock = (pages) =>
  pages
    .map(({ n, url, page }) => {
      const how = !page.ok
        ? ' (could not be read)'
        : page.whole
          ? ''
          : ' (not read in full)';
      const text = page.text.replace(/<(?=\/?page\b)/gi, '<\u200b');
      return `<page n="${n}" url="${url}">${how}\n${text}\n</page>`;
    })
    .join('\n\n');

/** The JSON array in a finished Claude run, or null: a cut-off run is not evidence. */
export function replyRows(out) {
  if (out?.subtype !== 'success' || out.is_error) return null;
  const s = String(out.result ?? '');
  try {
    const rows = JSON.parse(s.slice(s.indexOf('['), s.lastIndexOf(']') + 1));
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}
/** Fills a prompt. One pass, so nothing in a page is ever filled in. */
export const fill = (template, values) =>
  template.replace(/\{\{([A-Z]+)\}\}/g, (m, k) =>
    Object.hasOwn(values, k) ? values[k] : m,
  );
