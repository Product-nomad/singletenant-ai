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
