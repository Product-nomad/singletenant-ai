// Diff check for vendor records: every field whose value changed between two
// versions must have a source for that field (or one of its sub-keys) that is
// new or carries a later verified date than before. The schema already makes
// every claimed field carry a source; this closes the gap where a value is
// edited but its source date is left alone. A source dated today counts as
// re-read, so a second edit on the day of a check isn't refused. A check date that only moves back, with nothing else in the
// answer changed, needs no source (Simon, 1 Jan 2027): it can't make anything look fresher.

const EXEMPT = new Set([
  'slug',
  'name',
  'url',
  'last_verified',
  'sources',
  'featured',
]);

const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const belongsTo = (sourceField, field) =>
  sourceField === field || sourceField.startsWith(`${field}.`);

const sourceKey = (s) => `${s.field} ${s.url}`;

/** The same value with its check dates taken out, and those dates in order. */
function undated(value) {
  const dates = [];
  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);
    if (!v || typeof v !== 'object') return v;
    const { verified, ...rest } = v;
    dates.push(verified ?? null);
    return Object.fromEntries(
      Object.entries(rest).map(([k, x]) => [k, walk(x)]),
    );
  };
  return { rest: walk(value), dates };
}

const notLater = (a, b) => a === b || (!!a && !!b && b < a);

/** Only the check dates of this answer changed, and none of them moved forward: not on the answer, nor on its sources. */
function onlyDatedBack(base, head, field) {
  const [a, b] = [undated(base[field]), undated(head[field])];
  const rows = (v) =>
    (v.sources ?? []).filter((s) => belongsTo(s.field, field));
  const [was, now] = [undated(rows(base)), undated(rows(head))];
  return (
    sameValue(a.rest, b.rest) &&
    sameValue(was.rest, now.rest) &&
    a.dates.every((d, i) => notLater(d, b.dates[i])) &&
    was.dates.every((d, i) => notLater(d, now.dates[i]))
  );
}

/** @param {string} [today] YYYY-MM-DD, Europe/London */
export function unsourcedChanges(base, head, today) {
  if (!base) return [];
  const before = new Map(
    (base.sources ?? []).map((s) => [sourceKey(s), s.verified]),
  );
  const fields = new Set([...Object.keys(base), ...Object.keys(head)]);
  const findings = [];
  for (const field of fields) {
    if (EXEMPT.has(field) || sameValue(base[field], head[field])) continue;
    if (onlyDatedBack(base, head, field)) continue;
    const refreshed = (head.sources ?? []).some((s) => {
      if (!belongsTo(s.field, field)) return false;
      const old = before.get(sourceKey(s));
      return old === undefined || s.verified > old || s.verified === today;
    });
    if (!refreshed) findings.push(field);
  }
  return findings.sort();
}
