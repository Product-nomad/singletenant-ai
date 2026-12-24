// Which evidence pages need an Internet Archive copy. Pure; the network side is
// scripts/archive-sources.mjs. A page needs one when it has none, or when it was
// re-read after its copy was taken (the copy no longer matches the check).

/** url -> newest check date, across vendor facts and pricing sheets */
export function evidenceUrls(vendors, pricing = []) {
  const out = new Map();
  const add = (url, date) => {
    if (url && (!out.has(url) || out.get(url) < date)) out.set(url, date);
  };
  for (const v of vendors) {
    for (const s of v.sources ?? []) add(s.url, s.verified);
    for (const c of v.compliance ?? []) add(c.evidence_url, c.verified);
    for (const b of [v.pricing, v.sovereignty, v.isolation])
      add(b?.evidence_url, b?.verified);
  }
  for (const p of pricing)
    for (const s of p.sources ?? []) add(s.url, p.checked);
  return out;
}

/** URLs to archive, oldest check first: no copy yet, or a copy older than the latest check. */
export function needsArchive(urls, archive) {
  return [...urls]
    .filter(([url, date]) => !archive[url] || archive[url].archived < date)
    .sort((a, b) =>
      a[1] === b[1] ? a[0].localeCompare(b[0]) : a[1] < b[1] ? -1 : 1,
    )
    .map(([url, date]) => ({ url, date }));
}

/** A Wayback snapshot URL's capture date (YYYY-MM-DD), or null. */
export const snapshotDate = (snapshot) => {
  const m = /\/web\/(\d{4})(\d{2})(\d{2})\d*\//.exec(snapshot ?? '');
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
};
