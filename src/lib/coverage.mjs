// Did we look everywhere the vendor would say it? (Simon, 2 Jan 2027.) "Not stated" is a claim about the vendor, so it is only shown
// when a page of every kind was found (data/must-read.yaml) and read to the end (data/coverage.yaml). Otherwise: "Not verified".
import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { ageOn } from './late.mjs';

export const KINDS = [
  'terms',
  'agreement',
  'trust',
  'docs',
  'regions',
  'pricing',
];
export const KIND_LABELS = {
  terms: 'the terms',
  agreement: 'the data processing agreement',
  trust: 'the trust centre and security pages',
  docs: "the product's documentation",
  regions: 'the list of regions',
  pricing: 'the price list',
};
/** A reading this old no longer counts: the page may say something else by now. */
export const GOOD_FOR_DAYS = 60;
/** Read again after this long, so one bad week never costs a vendor its "Not stated". */
export const AGAIN_DAYS = 21;

const load = (f) =>
  existsSync(f) ? (parse(readFileSync(f, 'utf8')) ?? {}) : {};
export const loadMustRead = () => load('data/must-read.yaml');
export const loadCoverage = () => load('data/coverage.yaml').pages ?? {};

const isRead = (row, today) =>
  row?.how === 'full' && ageOn(row.on, today) < GOOD_FOR_DAYS;

/** What stands between a vendor and "Not stated": [{ kind, url?, why }]. Empty when everything was found and read in full. */
export function notCovered(vendor, today, must, pages) {
  const list = must[vendor] ?? {};
  return KINDS.flatMap((kind) => {
    const urls = list[kind] ?? [];
    if (!urls.length) return [{ kind, why: 'not found' }];
    return urls
      .filter((u) => !isRead(pages[u], today))
      .map((url) => ({
        kind,
        url,
        why:
          pages[url]?.how === 'part'
            ? 'not read in full'
            : pages[url]?.how === 'full'
              ? 'read too long ago'
              : 'could not be read',
      }));
  });
}

/** May we say this vendor doesn't state something? */
export const mayNotState = (
  vendor,
  today,
  must = loadMustRead(),
  pages = loadCoverage(),
) => notCovered(vendor, today, must, pages).length === 0;

/** Pages to open today: never read in full, or read a while ago. */
export const pagesDue = (today, must, pages) =>
  [
    ...new Set(
      Object.values(must).flatMap((l) => KINDS.flatMap((k) => l[k] ?? [])),
    ),
  ].filter(
    (u) => pages[u]?.how !== 'full' || ageOn(pages[u].on, today) >= AGAIN_DAYS,
  );

/** The reading of one page as readPage() gives it. A page with almost no words on it hasn't been read. */
export const howRead = (p) =>
  !p.ok || p.text.replace(/\s+/g, ' ').trim().length < 200
    ? 'failed'
    : p.whole
      ? 'full'
      : 'part';

/** A failed visit never wipes out a good reading from before: that one simply grows old. */
export function record(pages, today, read) {
  const out = { ...pages };
  for (const [url, how] of Object.entries(read))
    if (how === 'full' || out[url]?.how !== 'full')
      out[url] = { on: today, how };
  return out;
}
