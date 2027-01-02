// Volume limits (spec 5.2): merges per ISO week, Monday to Sunday by merge
// date, for the desk labels. A desk at its limit doesn't run Claude that week,
// and a qualified PR that would exceed it waits for the next week.
import { isoWeek } from './brief.mjs';

// Vendors: 14 while the queue of docs/CANDIDATES.md is cleared, two a day (Simon, 2 Jan 2027). Afterwards the desk runs once a week
// again, so it can't come near this.
export const LIMITS = { article: 1, brief: 1, vendor: 14, review: 2 };

const labelNames = (labels) =>
  (labels ?? []).map((l) => (typeof l === 'string' ? l : l.name));

/**
 * @param {{ mergedAt: string | null, labels: ({name: string} | string)[] }[]} prs  e.g. gh pr list --state merged
 * @param {keyof LIMITS} desk
 * @param {string} today YYYY-MM-DD
 */
export function volume(prs, desk, today) {
  if (!(desk in LIMITS)) throw new Error(`unknown desk ${desk}`);
  const week = isoWeek(today);
  const count = prs.filter(
    (p) =>
      p.mergedAt &&
      labelNames(p.labels).includes(`desk:${desk}`) &&
      isoWeek(p.mergedAt.slice(0, 10)) === week,
  ).length;
  return {
    desk,
    week,
    count,
    limit: LIMITS[desk],
    atLimit: count >= LIMITS[desk],
  };
}
