// Weekly brief helpers (spec 3.3): ISO 8601 weeks, written "yyyy-ww", the
// changelog entries dated in a week, and the /brief/rss.xml feed. Dates are
// "YYYY-MM-DD" strings handled in UTC so the server's timezone never matters.

const DAY = 86_400_000;

const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const toIso = (d) => d.toISOString().slice(0, 10);

/** Monday of ISO week 1 of `year`: the week holding 4 January. */
const week1Monday = (year) => {
  const jan4 = Date.UTC(year, 0, 4);
  return jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * DAY;
};

export const weeksInYear = (year) =>
  Math.round((week1Monday(year + 1) - week1Monday(year)) / (7 * DAY));

export function isoWeek(iso) {
  const d = toDate(iso);
  const thursday = new Date(
    d.valueOf() + (3 - ((d.getUTCDay() + 6) % 7)) * DAY,
  );
  const year = thursday.getUTCFullYear();
  const week =
    1 + Math.floor((thursday.valueOf() - week1Monday(year)) / (7 * DAY));
  return `${year}-${String(week).padStart(2, '0')}`;
}

export const isWeek = (value) => {
  const m = /^(\d{4})-(\d{2})$/.exec(value ?? '');
  if (!m) return false;
  const week = Number(m[2]);
  return week >= 1 && week <= weeksInYear(Number(m[1]));
};

export function weekRange(week) {
  if (!isWeek(week)) throw new Error(`not an ISO week "yyyy-ww": ${week}`);
  const [year, n] = week.split('-').map(Number);
  const start = week1Monday(year) + (n - 1) * 7 * DAY;
  return {
    start: toIso(new Date(start)),
    end: toIso(new Date(start + 6 * DAY)),
  };
}

export function weekEntries(entries, week) {
  const { start, end } = weekRange(week);
  return entries.filter((e) => e.date >= start && e.date <= end);
}

const ENTITIES = {
  '<': '&lt;',
  '>': '&gt;',
  '&': '&amp;',
  "'": '&apos;',
  '"': '&quot;',
};
const escapeXml = (value) =>
  String(value).replace(/[<>&'"]/g, (c) => ENTITIES[c]);

/** briefs: collection entries ({ id, data: { title, description, pub_date: Date } }). */
export function briefRss(briefs, site) {
  const items = [...briefs]
    .sort((a, b) => b.data.pub_date.valueOf() - a.data.pub_date.valueOf())
    .map(
      (b) => `    <item>
      <title>${escapeXml(b.data.title)}</title>
      <link>${site}/brief/${b.id}/</link>
      <guid isPermaLink="true">${site}/brief/${b.id}/</guid>
      <description>${escapeXml(b.data.description)}</description>
      <pubDate>${b.data.pub_date.toUTCString()}</pubDate>
    </item>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>singletenant.ai: This week in single-tenant</title>
    <link>${site}/brief/</link>
    <atom:link href="${site}/brief/rss.xml" rel="self" type="application/rss+xml" />
    <description>A weekly brief on dedicated and single-tenant LLM hosting: new vendors, price changes, certifications and regulation, each linked to its source.</description>
    <language>en-gb</language>
${items}
  </channel>
</rss>
`;
}

/**
 * Sitemap rules for /brief/: the hub renders noindex until it lists a brief,
 * and each brief, and the hub, is dated by publication.
 * @param {{ id: string, data: { pub_date: string | Date } }[]} briefs
 */
export function briefSitemap(briefs, site) {
  if (briefs.length === 0) return { exclude: [`${site}/brief/`], lastmod: [] };
  const day = (d) => (d instanceof Date ? toIso(d) : String(d));
  const lastmod = briefs.map((b) => [
    `${site}/brief/${b.id}/`,
    day(b.data.pub_date),
  ]);
  lastmod.push([
    `${site}/brief/`,
    lastmod
      .map(([, d]) => d)
      .sort()
      .at(-1),
  ]);
  return { exclude: [], lastmod };
}
