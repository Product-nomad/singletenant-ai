// The structured change log, data/changes.yaml: one row per changed field of a
// vendor profile (id, date, type, vendor, field, old, new, source_url, reason,
// commit). Rows are diffed from the vendor YAML, never typed in by hand, so the
// log can't disagree with what was published. A re-check that only moves a
// date is not a change. Values that can't be recovered are null.
import { isDeepStrictEqual } from 'node:util';
import { z } from 'astro/zod';

// Who moved (Simon, 28 Dec 2026): `vendor` = the vendor's own evidence changed; `record` = we corrected, regraded or
// added to our own record; null = we can't tell. Never guessed.
export const CAUSES = ['vendor', 'record'];
export const CAUSE_LABELS = {
  vendor: "vendor's evidence changed",
  record: 'our own record',
};
export const causeLabel = (cause) => CAUSE_LABELS[cause] ?? 'cause not known';
export const CHANGE_TYPES = ['added', 'updated', 'corrected', 'removed'];

const sorted = (a) => [...(a ?? [])].sort();
const orUnknown = (v) => v ?? 'unknown';

// field -> how to read its published value from a record (old v2 shapes included)
const SCALARS = {
  name: (d) => d.name ?? null,
  url: (d) => d.url ?? null,
  category: (d) => d.category ?? null,
  tagline: (d) => d.tagline ?? null,
  renamed: (d) => d.renamed ?? null,
  deployment_models: (d) => sorted(d.deployment_models),
  regions: (d) => sorted(d.regions),
  sovereign_for: (d) => sorted(d.sovereign_for),
  notes: (d) => d.notes?.trim() ?? null,
  pricing: (d) =>
    d.pricing
      ? {
          model: orUnknown(d.pricing.model),
          public: orUnknown(d.pricing.public),
        }
      : null,
  'sovereignty.data_residency_guarantee': (d) =>
    orUnknown(d.sovereignty?.data_residency_guarantee),
  'sovereignty.parent_jurisdiction': (d) =>
    orUnknown(d.sovereignty?.parent_jurisdiction),
  isolation: (d) => orUnknown(d.isolation?.level),
};

const certs = (d) => new Map((d?.compliance ?? []).map((c) => [c.cert, c]));

// The source behind a field's new value: the fact's own evidence link, else the
// newest-dated sources[] entry for the field. null when none can be traced.
function sourceFor(d, field, value) {
  if (d == null || value == null) return null;
  if (field.startsWith('compliance.'))
    return certs(d).get(field.slice(11))?.evidence_url ?? null;
  const block =
    { pricing: d.pricing, isolation: d.isolation }[field] ??
    (field.startsWith('sovereignty.') ? d.sovereignty : null);
  if (block?.evidence_url) return block.evidence_url;
  const keys =
    field === 'sovereign_for'
      ? value.map((j) => `sovereign_for.${j}`)
      : [field];
  const hits = (d.sources ?? [])
    .filter((s) => keys.includes(s.field))
    .sort((a, b) => (a.verified < b.verified ? 1 : -1));
  return hits[0]?.url ?? null;
}

/**
 * Field-level differences between two versions of one vendor record (null = absent).
 * @returns {{ field: string|null, old: unknown, new: unknown, source_url: string|null, type?: string }[]}
 */
export function diffVendor(before, after) {
  if (!before && !after) return [];
  if (!before || !after)
    return [
      {
        field: null,
        old: null,
        new: null,
        source_url: null,
        type: before ? 'removed' : 'added',
      },
    ];
  const rows = [];
  for (const [field, read] of Object.entries(SCALARS)) {
    const [o, n] = [read(before), read(after)];
    if (!isDeepStrictEqual(o, n))
      rows.push({
        field,
        old: o,
        new: n,
        source_url: sourceFor(after, field, n),
      });
  }
  const [cb, ca] = [certs(before), certs(after)];
  for (const cert of [...new Set([...cb.keys(), ...ca.keys()])].sort()) {
    // A condition is part of the fact: adding or changing one is a change to the certification.
    // So is its scope (what it covers), written after the level.
    const level = (c) => {
      if (!c) return null;
      const base = c.condition
        ? `${c.level} (${c.condition})`
        : (c.level ?? true);
      return c.scope ? `${base}, scope: ${c.scope}` : base;
    };
    const [o, n] = [level(cb.get(cert)), level(ca.get(cert))];
    const field = `compliance.${cert}`;
    if (!isDeepStrictEqual(o, n))
      rows.push({
        field,
        old: o,
        new: n,
        source_url: sourceFor(after, field, n),
      });
  }
  return rows.sort((a, b) => a.field.localeCompare(b.field));
}

export const changeId = ({ date, vendor, field }) =>
  [date, vendor, field?.toLowerCase().replace(/[^a-z0-9]+/g, '-')]
    .filter(Boolean)
    .join('-');

/**
 * A log rebuilt from history keeps what was written by hand (cause, reason, type) on the same change in the current log,
 * same day first. Each current row is used once, so a value that went back and forth keeps its own marks.
 */
export function keepHandWritten(rebuilt, current) {
  const left = [...current];
  return rebuilt.map((r) => {
    const same = (c) =>
      c.vendor === r.vendor &&
      c.field === r.field &&
      isDeepStrictEqual(c.new, r.new) &&
      isDeepStrictEqual(c.old, r.old);
    let i = left.findIndex((c) => same(c) && c.date === r.date);
    if (i < 0) i = left.findIndex(same);
    if (i < 0) return r;
    const [was] = left.splice(i, 1);
    return {
      ...r,
      date: was.date,
      type: was.type,
      reason: was.reason,
      cause: was.cause ?? null,
    };
  });
}

/** Who moved, where the kind of change settles it: a correction or an added vendor is ours. */
export const settledCause = (r) =>
  r.cause ?? (['corrected', 'added'].includes(r.type) ? 'record' : null);

/** Diffs (vendor, field, new) that have no row in the log. */
export const missingRows = (diffs, rows) =>
  diffs.filter(
    (d) =>
      !rows.some(
        (r) =>
          r.vendor === d.vendor &&
          r.field === d.field &&
          isDeepStrictEqual(r.new, d.new),
      ),
  );

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const changeRowSchema = z
  .object({
    id: z.string().regex(/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/),
    date: isoDate,
    type: z.enum(CHANGE_TYPES),
    vendor: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    field: z.string().nullable(),
    old: z.unknown().nullable(),
    new: z.unknown().nullable(),
    source_url: z.string().url().nullable(),
    reason: z.string().min(1).nullable(),
    cause: z.enum(CAUSES).nullable().optional(),
    commit: z
      .string()
      .regex(/^[0-9a-f]{7,40}$/)
      .nullable(),
  })
  .strict();

export const changesSchema = z
  .array(changeRowSchema)
  .superRefine((rows, ctx) => {
    const seen = new Set();
    rows.forEach((r, i) => {
      if (seen.has(r.id))
        ctx.addIssue({
          code: 'custom',
          path: [i, 'id'],
          message: `duplicate id ${r.id}`,
        });
      seen.add(r.id);
      if (i > 0 && r.date > rows[i - 1].date)
        ctx.addIssue({
          code: 'custom',
          path: [i, 'date'],
          message: 'rows must be newest first',
        });
    });
  });

const SITE = 'https://singletenant.ai';

/** The body of /data/changes.json. */
export const changesJson = (rows) => ({
  $schema: `${SITE}/data/changes.schema.json`,
  name: 'singletenant.ai structured change log',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  documentation: `${SITE}/changelog/`,
  dataset: `${SITE}/data/vendors.json`,
  notes:
    'One row per changed vendor field, newest first. A re-check that only moves a date is not a change. cause says who moved: vendor (evidence published by the vendor changed), record (we corrected, regraded or added to our own record) or null (cause not known). Elsewhere null means the value could not be recovered from the history. Rows start at schema v2 (7 July 2026); earlier data carried no sources.',
  count: rows.length,
  changes: rows,
});

export const changesJsonSchema = () => ({
  ...z.toJSONSchema(
    z
      .object({
        $schema: z.string().url().optional(),
        name: z.string(),
        license: z.string().url(),
        documentation: z.string().url(),
        dataset: z.string().url(),
        notes: z.string(),
        count: z.number().int(),
        changes: z.array(changeRowSchema.loose()),
      })
      .loose(),
  ),
  $id: `${SITE}/data/changes.schema.json`,
  title: 'singletenant.ai structured change log',
});

const xml = (v) =>
  String(v).replace(
    /[<>&'"]/g,
    (c) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        "'": '&apos;',
        '"': '&quot;',
      })[c],
  );
export const formatChangeValue = (v) => {
  if (v === null || v === undefined) return 'none';
  if (v === true) return 'listed';
  if (Array.isArray(v)) return v.length ? v.join(', ') : 'none';
  if (typeof v === 'object')
    return Object.entries(v)
      .map(([k, x]) => `${k}: ${x}`)
      .join('; ');
  return String(v);
};
const rowTitle = (r, name) =>
  r.field === null
    ? `${name}: ${r.type === 'added' ? 'added to the database' : 'removed from the database'}`
    : `${name}: ${r.field} ${formatChangeValue(r.old)} → ${formatChangeValue(r.new)}`;

/** RSS 2.0 for /data/changes.xml: the newest `limit` rows. names: slug -> vendor name */
export function changesRss(rows, names, limit = 100) {
  const items = rows
    .slice(0, limit)
    .map((r) => {
      const name = names.get(r.vendor) ?? r.vendor;
      const link = `${SITE}/changelog/#${r.id}`;
      const desc = [
        `${r.type[0].toUpperCase()}${r.type.slice(1)}.`,
        r.reason,
        r.source_url ? `Source: ${r.source_url}` : 'Source: not recorded.',
      ]
        .filter(Boolean)
        .join(' ');
      return `    <item>
      <title>${xml(rowTitle(r, name))}</title>
      <link>${link}</link>
      <guid isPermaLink="false">singletenant.ai-change-${r.id}</guid>
      <description>${xml(desc)}</description>
      <category>${r.type}</category>
      <pubDate>${new Date(`${r.date}T12:00:00Z`).toUTCString()}</pubDate>
    </item>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>singletenant.ai data changes</title>
    <link>${SITE}/changelog/</link>
    <atom:link href="${SITE}/data/changes.xml" rel="self" type="application/rss+xml" />
    <description>Every field-level change to the singletenant.ai vendor database, with the old and new value and the source.</description>
    <language>en-gb</language>
${items}
  </channel>
</rss>
`;
}

/**
 * Days, newest first, for /changelog/: each narrative entry (data/changelog.yaml)
 * with the field-level rows of the same day and vendors, plus that day's rows no
 * entry names.
 */
export function changelogTimeline(entries, rows) {
  const dates = [
    ...new Set([...entries.map((e) => e.date), ...rows.map((r) => r.date)]),
  ]
    .sort()
    .reverse();
  return dates.map((date) => {
    const dayRows = rows.filter((r) => r.date === date);
    const used = new Set();
    const dayEntries = entries
      .filter((e) => e.date === date)
      .map((entry) => {
        const mine = dayRows.filter(
          (r) => !used.has(r.id) && (entry.vendors ?? []).includes(r.vendor),
        );
        for (const r of mine) used.add(r.id);
        return { entry, rows: mine };
      });
    return {
      date,
      entries: dayEntries,
      unmatched: dayRows.filter((r) => !used.has(r.id)),
    };
  });
}

/**
 * Which rows a branch's sync keeps as they are, and which pending rows it may rebuild. A row already on the base
 * branch belongs to merged work, even while its commit is still null (the daily backfill fills it in), so a sync
 * never drops it; only this branch's own pending rows are rebuilt.
 * @param {{ id: string, commit: string | null }[]} rows the branch's data/changes.yaml
 * @param {{ id: string }[]} baseRows the base branch's data/changes.yaml
 */
export const splitForSync = (rows, baseRows) => {
  const onBase = new Set(baseRows.map((r) => r.id));
  return {
    kept: rows.filter((r) => r.commit !== null || onBase.has(r.id)),
    pending: rows.filter((r) => r.commit === null && !onBase.has(r.id)),
  };
};
