// Jurisdiction vocabulary shared by parent_jurisdiction, sovereign_for,
// regions and article front matter. Extended by hand as vendors are added:
// a code used anywhere in the data but missing here fails the build (vendor
// schema + tests/jurisdictions.test.mjs).
//
// Countries use ISO 3166-1 alpha-2 codes (GB for the United Kingdom, not UK).
// Blocs are named groups; `members` lists only the countries in this map, so
// a bloc's membership grows with the map. Areas are region buckets that are
// not jurisdictions (no law attaches to them).

export const COUNTRIES = {
  AE: 'United Arab Emirates',
  AT: 'Austria',
  BR: 'Brazil',
  CA: 'Canada',
  CH: 'Switzerland',
  FR: 'France',
  GB: 'United Kingdom',
  LU: 'Luxembourg',
  MX: 'Mexico',
  NL: 'Netherlands',
  US: 'United States',
  ZA: 'South Africa',
};

// Countries a parent company may be in before any profile uses them (Simon, 2 Jan 2027: the site is global), so the desk that adds
// vendors never needs a code change. They are not yet choices in a filter or the MCP server: move one up when a profile uses it.
export const MORE_COUNTRIES = {
  AU: 'Australia',
  BE: 'Belgium',
  CN: 'China',
  CZ: 'Czechia',
  DE: 'Germany',
  DK: 'Denmark',
  ES: 'Spain',
  FI: 'Finland',
  HK: 'Hong Kong',
  IE: 'Ireland',
  IL: 'Israel',
  IN: 'India',
  IT: 'Italy',
  JP: 'Japan',
  KR: 'South Korea',
  KY: 'Cayman Islands',
  NO: 'Norway',
  PL: 'Poland',
  PT: 'Portugal',
  SA: 'Saudi Arabia',
  SE: 'Sweden',
  SG: 'Singapore',
  TW: 'Taiwan',
};

// EU means the EU/EEA, the same scope as the former 'europe' region bucket.
export const BLOCS = {
  EU: {
    name: 'EU/EEA',
    // biome-ignore format: one line
    members: ['AT', 'BE', 'CZ', 'DE', 'DK', 'ES', 'FI', 'FR', 'IE', 'IT', 'LU', 'NL', 'NO', 'PL', 'PT', 'SE'],
  },
};

export const AREAS = {
  APAC: 'Asia-Pacific',
  GLOBAL: 'Global',
};

const has = (map, code) => Object.hasOwn(map, code);

/** @param {string} code */
export const isCountry = (code) =>
  has(COUNTRIES, code) || has(MORE_COUNTRIES, code);
/** @param {string} code a country or bloc: something law attaches to */
export const isJurisdiction = (code) => isCountry(code) || has(BLOCS, code);
/** @param {string} code anything a region list may hold */
export const isRegionCode = (code) =>
  has(COUNTRIES, code) || has(BLOCS, code) || has(AREAS, code);

/** @param {string} code */
export const jurisdictionName = (code) =>
  COUNTRIES[code] ??
  MORE_COUNTRIES[code] ??
  BLOCS[code]?.name ??
  AREAS[code] ??
  code;

// True when `code` is `country` itself or a bloc that contains it.
/** @param {string} code @param {string} country */
export const covers = (code, country) =>
  code === country || (BLOCS[code]?.members.includes(country) ?? false);
