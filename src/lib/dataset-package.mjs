// The dataset snapshot in `dataset/`, archived on Zenodo by its GitHub
// integration on each data release (authority track, Simon 14 Dec 2026). Same
// data, licence and attribution as /data/; every copy says where the
// maintained version lives.
import { CREDIT_TEXT, OWNER, WRITER_LABEL } from './authorship.mjs';
import { ATTRIBUTION } from './dataset.mjs';

const SITE = 'https://singletenant.ai';
const DATA_PAGE = `${SITE}/data/`;
const TITLE = 'Dedicated and single-tenant LLM hosting vendors';
const SUMMARY =
  'Vendors that publicly document a dedicated or single-tenant deployment option for LLM inference: deployment models, regions, parent jurisdiction, data residency, compliance certifications and pricing model, each fact with its primary source URL and the date it was checked.';
const UNKNOWN_NOTE =
  '"unknown" means the fact could not be confirmed from a primary source on the verified date; it is not a negative.';
const KEYWORDS = [
  'llm',
  'inference',
  'single-tenant',
  'dedicated hosting',
  'data residency',
  'data sovereignty',
  'compliance',
];

/** @param {{ version: string, count: number }} meta */
export const datasetReadme = ({ version, count }) => `# ${TITLE}

${SUMMARY}

This is a copy of the dataset maintained at **${DATA_PAGE}**, version
${version} (${count} vendors). The site is updated as vendors change; check it
for the current version, the methodology and the changelog.

## Files

- \`vendors.csv\`: one row per vendor.
- \`vendors.json\`: the same records with every fact's evidence URL and
  verified date.

## Notes

- ${UNKNOWN_NOTE}
- Inclusion and evidence levels (Contractual, Stated, Not verified) are defined
  at ${SITE}/methodology/.
- No vendor pays to be listed or to change its data.

## Licence and citation

CC BY 4.0. Please cite as: ${ATTRIBUTION}, version ${version}.

${CREDIT_TEXT} Corrections with a primary source: simon@singletenant.ai.
`;

/** @param {{ version: string, count: number }} meta */
// No version: Zenodo takes it from the release tag.
export const zenodoJson = ({ version, count }) => ({
  upload_type: 'dataset',
  title: TITLE,
  description: `<p>${SUMMARY}</p><p>Version ${version}, ${count} vendors. Maintained at <a href="${DATA_PAGE}">${DATA_PAGE}</a>, which has the current version, methodology and changelog.</p><p>${UNKNOWN_NOTE}</p><p>Researched and written by ${WRITER_LABEL}; published by ${OWNER}, who owns singletenant.ai.</p>`,
  creators: [{ name: 'Newton, Simon', affiliation: 'singletenant.ai' }],
  access_right: 'open',
  license: 'cc-by-4.0',
  keywords: KEYWORDS,
  related_identifiers: [
    {
      identifier: DATA_PAGE,
      relation: 'isVersionOf',
      resource_type: 'dataset',
    },
    {
      identifier: `${SITE}/methodology/`,
      relation: 'isDocumentedBy',
      resource_type: 'publication-other',
    },
  ],
});

/** @param {{ version: string }} meta */
export const citationCff = ({ version }) => `cff-version: 1.2.0
message: "If you use this dataset, please cite it as below."
type: dataset
title: "${TITLE}"
version: "${version}"
date-released: "${version}"
license: CC-BY-4.0
url: "${DATA_PAGE}"
authors:
  - family-names: Newton
    given-names: Simon
    affiliation: singletenant.ai
keywords:
${KEYWORDS.map((k) => `  - "${k}"`).join('\n')}
`;

const DATE_KEYS = new Set(['last_verified', 'verified']);
/** @param {unknown} value @returns {unknown} */
const withoutDates = (value) =>
  Array.isArray(value)
    ? value.map(withoutDates)
    : value && typeof value === 'object'
      ? Object.fromEntries(
          Object.entries(value)
            .filter(([k]) => !DATE_KEYS.has(k))
            .map(([k, v]) => [k, withoutDates(v)]),
        )
      : value;

// Material = any fact, vendor or source URL changed; re-check dates alone are not.
/** @param {{ vendors: unknown[] } | null} previous @param {{ vendors: unknown[] }} next */
export const materialChange = (previous, next) =>
  !previous ||
  JSON.stringify(withoutDates(previous.vendors)) !==
    JSON.stringify(withoutDates(next.vendors));

const MIN_DAYS_BETWEEN = 28;

/**
 * Whether to cut a data release now (at most monthly, only when material, and
 * only once Zenodo will archive it).
 * @param {{ zenodoEnabled: boolean, lastRelease: { tag: string, published: string } | null,
 *   previous: { vendors: unknown[] } | null, next: { version: string, vendors: unknown[] }, now: Date }} facts
 */
export const releaseDecision = ({
  zenodoEnabled,
  lastRelease,
  previous,
  next,
  now,
}) => {
  const tag = `data-${next.version}`;
  const no = (/** @type {string} */ reason) => ({
    release: false,
    tag,
    reason,
  });
  if (!zenodoEnabled) return no('Zenodo integration not enabled on the repo');
  if (lastRelease?.tag === tag) return no(`${tag} already released`);
  if (lastRelease) {
    const days =
      (now.getTime() - Date.parse(lastRelease.published)) / 86_400_000;
    if (days < MIN_DAYS_BETWEEN)
      return no(
        `last release ${lastRelease.tag} was ${Math.floor(days)} days ago`,
      );
  }
  if (!materialChange(previous, next))
    return no(`no material change since ${lastRelease?.tag}`);
  return {
    release: true,
    tag,
    reason: lastRelease
      ? `material change since ${lastRelease.tag}`
      : 'first release',
  };
};
