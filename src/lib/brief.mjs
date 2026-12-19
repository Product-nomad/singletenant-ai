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

// ---------- the brief desk: compose a week's brief from sourced data ----------

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** "14 to 20 December 2026", "30 November to 6 December 2026", "28 December 2026 to 3 January 2027". */
export function rangeLabel(start, end) {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  const tail = `${ed} ${MONTHS[em - 1]} ${ey}`;
  if (sy !== ey) return `${sd} ${MONTHS[sm - 1]} ${sy} to ${tail}`;
  if (sm !== em) return `${sd} ${MONTHS[sm - 1]} to ${tail}`;
  return `${sd} to ${tail}`;
}

export const weekLabel = (week) => {
  const { start, end } = weekRange(week);
  return rangeLabel(start, end);
};

const cells = (row) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim().replace(/\\\|/g, '|'));

/** Declined and parked rows of the "## Decided" table in docs/CANDIDATES.md dated start to end. */
export function decidedBetween(markdown, start, end) {
  const section = markdown.split(/^## /m).find((s) => s.startsWith('Decided'));
  if (!section) return [];
  return section
    .split('\n')
    .filter((l) => l.startsWith('|') && !/^\|\s*(Vendor|-)/.test(l))
    .map(cells)
    .filter((c) => c.length >= 5)
    .map((c) => ({ vendor: c[0], decision: c[3], date: c.at(-1) }))
    .filter(
      (d) => d.date >= start && d.date <= end && !/^listed\b/i.test(d.decision),
    )
    .map(({ vendor, decision }) => ({ vendor, decision }));
}

const escapeHtml = (s) => String(s).replace(/</g, '&lt;').replace(/>/g, '&gt;');
const host = (url) => new URL(url).hostname.replace(/^www\./, '');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const SECTIONS = [
  ['added', 'New vendors', (n) => `${plural(n, 'vendor', 'vendors')} added`],
  ['updated', 'Updates', (n) => plural(n, 'update', 'updates')],
  ['corrected', 'Corrections', (n) => plural(n, 'correction', 'corrections')],
  ['removed', 'Removed', (n) => `${plural(n, 'vendor', 'vendors')} removed`],
];

/**
 * The week's brief as a Markdown file (frontmatter and body). Every line comes
 * from a changelog entry or a CANDIDATES decision, so it carries their sources.
 * @param {{ week: string, start: string, end: string, today: string, entries: object[], decided: {vendor: string, decision: string}[],
 *   vendors: Map<string, string>, vendorCount: number }} input  vendors: slug -> display name
 */
export function composeBrief({
  week,
  start,
  end,
  today,
  entries,
  decided,
  vendors,
  vendorCount,
}) {
  const label = rangeLabel(start, end);
  const intro =
    start === weekRange(week).start
      ? "This week's changes"
      : `Changes from ${label}`;
  const counts = SECTIONS.map(([type, , phrase]) => {
    const n = entries.filter((e) => e.type === type).length;
    return n ? phrase(n) : null;
  }).filter(Boolean);
  let description;
  if (counts.length)
    description = `${counts.join(', ')}. Every item links to its source.`;
  else
    description = `No changes to the database this week; ${plural(decided.length, 'vendor', 'vendors')} looked at and not listed.`;

  const head = [
    '---',
    `title: ${JSON.stringify(`This week in single-tenant: ${label}`)}`,
    `description: ${JSON.stringify(description)}`,
    `week: "${week}"`,
    `pub_date: ${today}`,
    '---',
    '',
  ].join('\n');

  const who = (slugs) =>
    slugs
      .map((s) => (vendors.has(s) ? `[${vendors.get(s)}](/vendors/${s}/)` : s))
      .join(', ');
  const item = (e) => {
    const lead = e.vendors?.length ? `**${who(e.vendors)}**: ` : '';
    const src = e.sources?.length
      ? ` Sources: ${e.sources.map((u) => `[${host(u)}](${u})`).join(', ')}`
      : '';
    return `- ${lead}${escapeHtml(e.summary.trim())}${src}`;
  };

  const parts = [
    `The database lists ${plural(vendorCount, 'vendor', 'vendors')}. ${intro}, from the [changelog](/changelog/):`,
  ];
  for (const [type, heading] of SECTIONS) {
    const list = entries.filter((e) => e.type === type);
    if (list.length)
      parts.push(`## ${heading}\n\n${list.map(item).join('\n')}`);
  }
  if (decided.length) {
    const lines = decided.map(({ vendor, decision }) => {
      const m = /^(\w+):\s*([\s\S]*)$/.exec(decision);
      return m
        ? `- **${escapeHtml(vendor)}** (${m[1].toLowerCase()}): ${escapeHtml(m[2])}`
        : `- **${escapeHtml(vendor)}**: ${escapeHtml(decision)}`;
    });
    parts.push(
      `## Looked at and not listed\n\nFrom the discovery desk's [decisions](https://github.com/Product-nomad/singletenant-ai/blob/main/docs/CANDIDATES.md):\n\n${lines.join('\n')}`,
    );
  }
  return `${head}\n${parts.join('\n\n')}\n`;
}

/** A brief needs at least this many items (changelog entries plus decisions); fewer carry into the next one. */
export const BRIEF_MIN_ITEMS = 3;

const isoOf = (d) => (d instanceof Date ? toIso(d) : String(d));

/**
 * What this week's brief would cover: everything since the day after the last
 * published brief (or since the floor week, for the first), to today.
 * @param {{ today: string, briefs: {week: string, pub_date: string | Date}[], entries: object[],
 *   candidatesMd: string, floor: string }} input
 */
export function planBrief({ today, briefs, entries, candidatesMd, floor }) {
  const week = isoWeek(today);
  if (briefs.some((b) => b.week === week))
    return { week, publish: false, reason: 'exists' };
  const last = briefs
    .map((b) => isoOf(b.pub_date))
    .filter((d) => d < today)
    .sort()
    .at(-1);
  const start = last
    ? toIso(new Date(toDate(last).valueOf() + DAY))
    : weekRange(isoWeek(floor)).start;
  const end = today;
  const inWindow = entries.filter((e) => e.date >= start && e.date <= end);
  const decided = decidedBetween(candidatesMd, start, end);
  const items = inWindow.length + decided.length;
  const publish = items >= BRIEF_MIN_ITEMS;
  return {
    week,
    start,
    end,
    entries: inWindow,
    decided,
    items,
    publish,
    ...(publish ? {} : { reason: 'too few items' }),
  };
}
