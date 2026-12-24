// Reverse-ordered compare pairs -> canonical (alphabetical-by-slug) page, for
// public/_redirects (scripts/gen-redirects.mjs). Cloudflare matches a rule's path
// exactly, so each reverse pair gets a rule with and without the trailing slash.
/** @param {string[]} slugs */
export function compareRedirects(slugs) {
  const sorted = [...slugs].sort((a, b) => a.localeCompare(b));
  const rules = [];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const to = `/compare/${sorted[i]}-vs-${sorted[j]}/`;
      const reverse = `/compare/${sorted[j]}-vs-${sorted[i]}`;
      rules.push({ from: `${reverse}/`, to, status: 301 });
      rules.push({ from: reverse, to, status: 301 });
    }
  }
  return rules;
}

// Retired or merged pages -> the page that replaces them (data/redirects.yaml; retrofit desk, Simon 20 Dec 2026).
// Same-site paths only, no self-redirects and no chains, so every rule lands on a real page in one hop.
/** @param {{from: string, to: string}[]} entries */
export function pageRedirects(entries) {
  const path = (p) => typeof p === 'string' && /^\/[a-z0-9/-]*\/$/.test(p);
  const froms = new Set(entries.map((e) => e.from));
  const rules = [];
  for (const { from, to } of entries) {
    if (!path(from) || !path(to))
      throw new Error(
        `redirect ${from} -> ${to}: both must be site paths like /blog/x/`,
      );
    if (from === to) throw new Error(`redirect ${from} points at itself`);
    if (froms.has(to))
      throw new Error(
        `redirect ${from} -> ${to} is a chain: ${to} redirects too`,
      );
    rules.push({ from, to, status: 301 });
    rules.push({ from: from.replace(/\/$/, ''), to, status: 301 });
  }
  return rules;
}
