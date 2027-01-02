// Who a customer signs with, and who owns that company (data/companies.yaml; Simon, 2 Jan 2027): two separate facts, never one.
import { jurisdictionName } from '../schemas/jurisdictions.mjs';

/** The country at the top, as far as anyone names it. */
export const topCountry = (row) =>
  row.owner?.country ?? row.signs_with[0].country;

/** A vendor's row, or null when its record says another country: then only the record is shown, until the row is checked again. */
export const companyFor = (rows, slug, parent) => {
  const row = rows.find((r) => r.vendor === slug);
  return row && topCountry(row) === parent ? row : null;
};

// Any country can sign a contract, so these names come from the standard list, not the site's filters.
const NAMES = new Intl.DisplayNames(['en-GB'], { type: 'region' });
export const countryName = (c) =>
  c === 'not stated' ? 'country not stated' : NAMES.of(c);
export const SIGNS_WITH = 'You sign with';
export const OWNED_BY = 'Owned by';
export const NO_PARENT = 'No parent named';
export const signsWords = (row) =>
  row.signs_with
    .map(
      (s) =>
        `${s.for ? `${s.for}: ` : ''}${s.name} (${countryName(s.country)})`,
    )
    .join('; ');
export const ownerWords = (row) =>
  row.owner
    ? `${row.owner.name} (${countryName(row.owner.country)})${row.owner.through ? `, through ${row.owner.through}` : ''}`
    : NO_PARENT;
/** Where we looked for a parent, and what else a buyer should know. Same words on the page and in its text version. */
export const lookedWords = (row) => {
  if (!row.looked) return '';
  const what = row.looked.map((l) => l.what);
  return `We looked in ${what.slice(0, -1).join(', ')} and ${what.at(-1)}.`;
};
/** Both facts in a sentence, for a shortlist, the claim checker or an AI tool. */
export const companyWords = (row) =>
  `${SIGNS_WITH} ${signsWords(row)}. ${row.owner ? `${OWNED_BY} ${ownerWords(row)}` : NO_PARENT}.${row.looked ? ` ${lookedWords(row)}` : ''}${row.note ? ` ${row.note}` : ''}`;
/** For a table: the country, and whose it is. */
export const topWords = (row, parent) =>
  row && !row.owner
    ? `${jurisdictionName(parent)}, no parent named`
    : `${jurisdictionName(parent)} parent`;
