// What an AI tool or search engine reads must be what a visitor sees (Simon, 2 Jan 2027). They read the page's HTML as it was
// sent, whatever styling hides and without running its scripts, so a hidden "this site is overdue" was read as true on every page.
// scripts/same-text.mjs opens every built page in a browser and compares the two; any difference not listed here stops the publish.

/** Differences that can't mislead, in full, each with its reason. A new one needs a line here. */
export const ALLOWED = [
  {
    only: 'html',
    on: /^\/shortlist\/$/,
    text: /^(The shortlist needs JavaScript\. Without it, the|vendor table|has the same facts\.)$/,
    why: 'for a reader without scripts, and true for it',
  },
  {
    only: 'html',
    on: /^\/check-claim\/$/,
    text: /^(The checker needs JavaScript\. The|methodology|explains what counts as evidence\.)$/,
    why: 'for a reader without scripts, and true for it',
  },
  {
    only: 'html',
    on: /^\/compare\/$/,
    text: /^(Pick a vendor in the|directory|; every profile links its comparisons with the other \d+ vendors\.)$/,
    why: 'the picker replaces it once scripts run; true either way',
  },
  {
    only: 'html',
    on: /^\/corrections\/$/,
    text: /^Leave this empty$/,
    why: 'a trap for spam programs; it says nothing about a vendor or the site',
  },
  {
    only: 'screen',
    on: /^\/(vendors\/)?$/,
    text: /^All \d+ vendors shown$/,
    why: 'the count the table’s own filter keeps',
  },
  {
    on: /^\/(vendors\/)?$/,
    text: /^Show (all|fewer) columns$/,
    why: 'the label of a button, which says what the next press does',
  },
  {
    only: 'html',
    on: /^\/$/,
    text: /^Tools for buyers$/,
    why: 'a heading for screen readers, above links everyone sees',
  },
];

/** What only a text version says: about itself and its dates, which md-parity.mjs compares with the record. */
export const ABOUT_THE_TEXT_VERSION =
  /singletenant\.ai\/|^- (Published|Last verified|Analysis): |^The quotes, sources and check dates behind each answer are on the vendor pages\.$|^Each vendor link goes to its profile, where every fact carries its source URL and check date\.$/;

/** @typedef {{ text: string, where: string }} Words one run of text, and the element it is in */

const count = (rows) => {
  const out = new Map();
  for (const r of rows) out.set(r.text, (out.get(r.text) ?? 0) + 1);
  return out;
};

/**
 * @param {string} path the page
 * @param {Words[]} html every run of text in the HTML as sent
 * @param {Words[][]} screens the runs a visitor can see, for each screen size
 * @returns {string[]} what stops the publish
 */
export function differences(path, html, screens) {
  const sent = count(html);
  // A table can turn into cards on a phone: the same words in another element. Each element counts once, whichever screen shows it.
  const byElement = new Map();
  for (const s of screens)
    for (const [k, n] of count(
      s.map((r) => ({ text: `${r.text}\n${r.where}` })),
    ))
      byElement.set(k, Math.max(n, byElement.get(k) ?? 0));
  const shown = new Map();
  for (const [k, n] of byElement) {
    const text = k.split('\n')[0];
    shown.set(text, n + (shown.get(text) ?? 0));
  }
  const allowed = (only, text) =>
    ALLOWED.some(
      (a) => (a.only ?? only) === only && a.on.test(path) && a.text.test(text),
    );
  const where = (rows, text) => rows.find((r) => r.text === text)?.where ?? '';
  const out = [];
  for (const [t, n] of sent)
    if (n > (shown.get(t) ?? 0) && !allowed('html', t))
      out.push(
        `${path}: in the HTML but not on the screen: "${t.slice(0, 160)}" (${where(html, t)})`,
      );
  for (const [t, n] of shown)
    if (n > (sent.get(t) ?? 0) && !allowed('screen', t))
      out.push(
        `${path}: on the screen but not in the HTML: "${t.slice(0, 160)}" (${where(screens.flat(), t)})`,
      );
  return out;
}

const FIGURE = /(?<![\w.])[$€£]?\d[\d,.]*\d|(?<![\w.])\d(?!\w)/g;
const DATE = /\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?/g;

/**
 * The title, description and structured data are read by machines alone. Every figure in them must be on the page.
 * @param {string} path @param {{ from: string, text: string }[]} head @param {string} seen everything a visitor can see
 */
export const figuresNotShown = (path, head, seen) =>
  head.flatMap(({ from, text }) =>
    [...new Set(text.replace(DATE, '').match(FIGURE) ?? [])]
      .filter((f) => !seen.includes(f))
      .map((f) => `${path}: ${from} says ${f}, which the page doesn't show`),
  );

/** The pieces of structured data that say something: no addresses, no names of types. */
export function statements(data, at = 'structured data') {
  if (Array.isArray(data)) return data.flatMap((d) => statements(d, at));
  if (data && typeof data === 'object')
    return Object.entries(data)
      .filter(([k]) => !/^(@|url$|sameAs$|position$|version$|date)/.test(k))
      .flatMap(([k, v]) => statements(v, k));
  const text = String(data ?? '');
  return /^https?:/.test(text)
    ? []
    : [{ from: `structured data (${at})`, text }];
}

/** What a page says and its text version may leave out: ways to use the site, and labels of its own layout. */
export const ONLY_ON_THE_PAGE = [
  {
    text: /^(Build a shortlist|Check a claim|Dedicated or shared\?|Compare all vendors in the pilot|The gaps are also on our list)/,
    why: 'a link to another page of the site',
  },
  {
    text: /^(Work for a vendor, or know a public source\?|Send it to us\.|Each vendor's name links to|The answer to a question above may be in here\.)/,
    why: 'how to use what is next to it on the page',
  },
  {
    text: /^Each certification shows its evidence level:/,
    why: 'how to read the badges; the text version explains its own table',
  },
  {
    text: /^The profile keeps its original address\.$/,
    why: 'about the address, which the text version gives',
  },
];

const plain = (t) =>
  t
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}$€£%]+/gu, ' ')
    .trim();

/**
 * A page's text version, for AI tools: every sentence and figure of it is on the page.
 * @param {string} path @param {string} md @param {string} seen
 */
export function twinDifferences(path, md, seen) {
  const page = ` ${plain(seen)} `;
  return md
    .replace(/\]\([^)]*\)/g, ']')
    .split(/\n|\||(?<=[.!?])\s/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        plain(s).split(' ').length >= 6 &&
        !ABOUT_THE_TEXT_VERSION.test(s) &&
        !page.includes(` ${plain(s)} `),
    )
    .map((s) => `${path}: only in the text version: "${s.slice(0, 160)}"`);
}

/**
 * The other way round: every sentence a visitor reads in the page is in its text version.
 * @param {string} path of the text version @param {string} md @param {string[]} blocks the page's paragraphs, cells and list items
 */
export function missingFromTwin(path, md, blocks) {
  const twin = ` ${plain(md.replace(/\]\([^)]*\)/g, ']').replace(/https?:\/\/\S+/g, ' '))} `;
  return [...new Set(blocks.flatMap((b) => b.split(/(?<=[.!?])\s/)))]
    .map((s) => s.trim())
    .filter(
      (s) =>
        /[.!?]$/.test(s) &&
        plain(s).split(' ').length >= 5 &&
        !ONLY_ON_THE_PAGE.some((a) => a.text.test(s)) &&
        !twin.includes(` ${plain(s)} `),
    )
    .map(
      (s) =>
        `${path}: the page says it, the text version doesn't: "${s.slice(0, 160)}"`,
    );
}
