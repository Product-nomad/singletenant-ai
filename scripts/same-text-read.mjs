// The two ways of reading a page, both run inside the browser (scripts/same-text.mjs), so nothing here can use what is outside
// its own function.

/** As an AI tool or search engine does: the HTML as sent, no scripts run, nothing hidden by styling. @param {string} html */
export function htmlWords(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const words = [];
  const walk = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    // A <noscript> is parsed here as tags, as by any reader that runs no scripts.
    const text = walk.currentNode.data.replace(/\s+/g, ' ').trim();
    if (text && !el.closest('script, style, template'))
      words.push({
        text,
        where: el.outerHTML
          .slice(0, el.outerHTML.indexOf('>') + 1)
          .slice(0, 120),
      });
  }
  const meta = (sel) => doc.querySelector(sel)?.getAttribute('content') ?? '';
  // Paragraphs, cells and list items of the page itself, whole, without what is nested in them as its own block.
  const BLOCK =
    'p, li, td, th, dd, dt, blockquote, h1, h2, h3, summary, .scope-note';
  const blocks = [...(doc.querySelector('main')?.querySelectorAll(BLOCK) ?? [])]
    .filter((el) => !el.querySelector(BLOCK) && !el.closest('noscript, form'))
    .map((el) => el.textContent.replace(/\s+/g, ' ').trim());
  return {
    words,
    blocks,
    head: [
      { from: 'the title', text: doc.title },
      { from: 'the description', text: meta('meta[name="description"]') },
      { from: 'the sharing title', text: meta('meta[property="og:title"]') },
    ],
    data: [...doc.querySelectorAll('script[type="application/ld+json"]')].map(
      (s) => s.textContent,
    ),
    twin: doc
      .querySelector('link[rel="alternate"][type="text/markdown"]')
      ?.getAttribute('href'),
  };
}

/** As a visitor does: what is on the screen now, or one click away on a panel, a list or the table's "more columns". */
export function shownWords() {
  for (const d of document.querySelectorAll('details')) d.open = true;
  for (const b of document.querySelectorAll('[data-cols-toggle]'))
    if (b.checkVisibility() && b.getAttribute('aria-pressed') !== 'true')
      b.click();
  const clear = (c) => c === 'transparent' || /^rgba\(.*, 0\)$/.test(c);
  const onScreen = (el, rects) => {
    if (
      !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })
    )
      return false;
    if (clear(getComputedStyle(el).color)) return false;
    if (
      !rects.some(
        (r) =>
          r.width > 1 &&
          r.height > 1 &&
          r.right + scrollX > 0 &&
          r.bottom + scrollY > 0,
      )
    )
      return false;
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      const r = p.getBoundingClientRect();
      if (s.overflow !== 'visible' && (r.width <= 1 || r.height <= 1))
        return false;
      if (/inset\((50|100)%/.test(s.clipPath)) return false;
    }
    return true;
  };
  const words = [];
  const add = (text, el) =>
    words.push({
      text: text.replace(/\s+/g, ' ').trim(),
      where: el.outerHTML.slice(0, el.outerHTML.indexOf('>') + 1).slice(0, 120),
    });
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode;
    const el = node.parentElement;
    if (!node.data.trim() || el.closest('script, style, template, noscript'))
      continue;
    const list = el.closest('select');
    const range = document.createRange();
    range.selectNodeContents(node);
    if (
      list
        ? onScreen(list, [...list.getClientRects()])
        : onScreen(el, [...range.getClientRects()])
    )
      add(node.data, el);
  }
  // Words that only the styling adds.
  for (const el of document.body.querySelectorAll('*'))
    for (const side of ['::before', '::after']) {
      const c = getComputedStyle(el, side).content;
      if (/^".*[\p{L}\p{N}].*"$/u.test(c) && el.checkVisibility())
        add(c.slice(1, -1), el);
    }
  return words;
}
