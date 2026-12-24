// The homepage stat strip, computed from the vendor data and the changelog so
// no count is ever written into copy. Jurisdictions are the ones
// /jurisdictions/ gives a section for from vendor data alone.
import { groupByJurisdiction } from './jurisdictions.mjs';

/**
 * @param {any[]} vendors vendor data (schema v2)
 * @param {{ date: string }[]} changelog
 */
export const homeStats = (vendors, changelog) => {
  const lastChange = changelog
    .map((e) => e.date)
    .sort()
    .at(-1);
  if (!lastChange) throw new Error('changelog has no entries');
  return {
    vendors: vendors.length,
    jurisdictions: groupByJurisdiction(vendors, []).length,
    lastChange,
  };
};
