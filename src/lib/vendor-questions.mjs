// "Ask the vendor" on each profile (Simon, 30 Dec 2026): what the vendor's public pages don't answer, in words a buyer can
// send. The same questions as /open-questions/, so an answer in the data removes one from both.
import { loadChanges, loadNoEvidence, loadUnreadPages } from './change-log.mjs';
import { datasetRecords } from './dataset.mjs';
import { openQuestions } from './open-questions.mjs';
import { loadSharedParts, sharedPartQuestions } from './shared-parts.mjs';

/** @param {any} data one vendor after the schema */
export const vendorQuestions = (data) => {
  const shared = loadSharedParts().get(data.slug);
  return [
    ...openQuestions(
      datasetRecords([{ data }]),
      loadChanges(),
      loadNoEvidence(),
    ),
    ...(shared ? sharedPartQuestions(shared, data.name) : []),
  ];
};

// Why we couldn't read a page, in words for a buyer.
const WHY = {
  broken: "wouldn't load for us in a real browser",
  'sign-in': 'needs a sign-in',
  request: 'only sent by the vendor on request',
};
/**
 * What we couldn't read for one vendor, or for every vendor.
 * @param {string} [slug]
 * @returns {{ vendor: string, what: string, url: string, why: string, tried: string, reason: string }[]}
 */
export const unreadPages = (slug) =>
  loadUnreadPages()
    .filter((u) => !slug || u.vendor === slug)
    .map((u) => ({ ...u, reason: WHY[u.why] }));
