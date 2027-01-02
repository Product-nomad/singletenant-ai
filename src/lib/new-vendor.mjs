// What a new vendor needs before it is published (Simon, 2 Jan 2027): the pages where it would say each thing, found and read to the
// end, and every answer given by two separate blind readings. Used by scripts/second-reader.mjs; no job can go round it.
import { countryName } from './companies.mjs';
import { KINDS } from './coverage.mjs';

/** Without the contract and the product's own documentation there is no profile. A missing page of any other kind leaves a gap. */
export const MUST_HAVE = ['terms', 'docs'];

/**
 * Why this vendor can't be published yet; empty when it can.
 * @param {Record<string, string[]> | undefined} list  its row in data/must-read.yaml
 * @param {(url: string) => string} how  full, part or failed
 */
export function pagesMissing(list, how) {
  if (!list) return ['it has no list of pages to read in data/must-read.yaml'];
  const out = KINDS.filter((k) => !Array.isArray(list[k])).map(
    (k) => `its list of pages says nothing about "${k}"`,
  );
  for (const k of MUST_HAVE)
    if (Array.isArray(list[k]) && !list[k].length)
      out.push(`no page found for "${k}"`);
  for (const url of new Set(KINDS.flatMap((k) => list[k] ?? [])))
    if (how(url) !== 'full')
      out.push(
        `${url} ${how(url) === 'part' ? "wasn't read in full" : "couldn't be read"}`,
      );
  return out;
}

/** Who you sign with and who owns them, as statements both readings must find on the pages: [{ statement, urls }]. */
export function companyStatements(row) {
  if (!row) return [];
  const owner = row.owner;
  return [
    ...row.signs_with.map((s) => ({
      statement: `${s.name}${s.country === 'not stated' ? '' : s.basis === 'address' ? `, with an address in ${countryName(s.country)},` : `, registered in ${countryName(s.country)},`} is the company that customers${s.for ? ` in ${s.for}` : ''} contract with`,
      urls: [s.url],
    })),
    ...(owner
      ? [
          {
            statement: `${owner.name} owns or controls ${row.signs_with.map((s) => s.name).join(' and ')}${owner.through ? `, through ${owner.through}` : ''}`,
            urls: [...new Set([owner.url, owner.register].filter(Boolean))],
          },
        ]
      : []),
  ];
}

/** Two blind readings as one answer: it counts only when both give it, and only for the pages both quoted. */
export function bothReadings(a, b) {
  if (!a || !b) return { why: 'one of the two readings is missing' };
  if (a.why) return a;
  if (b.why) return b;
  if (a.answer !== b.answer)
    return {
      why: `the two readings differ: "${a.answer}" and "${b.answer}"`,
    };
  if (!a.quotes) return a;
  const quotes = a.quotes.filter((q) => b.quotes?.some((r) => r.url === q.url));
  return quotes.length
    ? { ...a, ...quotes[0], quotes }
    : { why: 'the two readings rest on different pages' };
}

/** A YAML list of `- vendor: x` rows, or a map of `x:` blocks, without one vendor. Everything else keeps its own words. */
export const withoutVendor = (text, slug) =>
  text
    .split(/^(?=- \{? ?vendor: |[a-z0-9-]+:\s*$)/m)
    .filter((b) => {
      const m = b.match(/^- \{? ?vendor: ([a-z0-9-]+)|^([a-z0-9-]+):/);
      return (m?.[1] ?? m?.[2]) !== slug;
    })
    .join('');
