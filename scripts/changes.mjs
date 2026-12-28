// The structured change log, data/changes.yaml (src/lib/changes.mjs).
//   node scripts/changes.mjs backfill        rebuild every row from git history (first-parent main, from schema v2)
//   node scripts/changes.mjs sync [base]     add rows for this branch's field changes against base (default origin/main)
//   node scripts/changes.mjs check [base]    exit 1 if a field changed against base without a row (CI, on PRs)
// sync keeps a pending row's hand-written reason, cause and type; rows from earlier commits are never touched.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { parse, stringify } from 'yaml';
import {
  changeId,
  changesSchema,
  diffVendor,
  keepHandWritten,
  missingRows,
  splitForSync,
} from '../src/lib/changes.mjs';

const DIR = 'src/content/vendors';
const LOG = 'data/changes.yaml';
const SCHEMA_V2 = '57e678c'; // feat(data): vendor schema v2. Before it, vendor data carried no sources.
const git = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 64 << 20,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
const blob = (rev, path) => {
  try {
    return parse(git('show', `${rev}:${path}`));
  } catch {
    return null;
  }
};
const today = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(
    new Date(),
  );
const readLog = () =>
  existsSync(LOG) ? (parse(readFileSync(LOG, 'utf8')) ?? []) : [];
const changelog = parse(readFileSync('data/changelog.yaml', 'utf8'));

// The public changelog entry for the vendor gives the date, type and reason, when there is one: the newest entry
// naming the vendor from the 14 days up to the commit (a squash merge lands after the entry is written),
// preferring one of the same kind (an added or removed row matches an added or removed entry).
const DAY = 86_400_000;
function entryFor(date, vendor, kind) {
  const t = Date.parse(date);
  const near = changelog.filter(
    (e) =>
      (e.vendors ?? []).includes(vendor) &&
      Date.parse(e.date) <= t &&
      t - Date.parse(e.date) <= 14 * DAY,
  );
  return (
    (kind && near.find((e) => e.type === kind)) ??
    near.find((e) => !['added', 'removed'].includes(e.type) || !kind) ??
    near[0]
  );
}
const typeFor = (row, entry) =>
  row.type ?? (entry?.type === 'corrected' ? 'corrected' : 'updated');
const oneLine = (s) => s?.replace(/\s+/g, ' ').trim() || null;

function withIds(rows) {
  const used = new Map();
  return rows.map((r) => {
    const id = changeId(r);
    const n = (used.get(id) ?? 0) + 1;
    used.set(id, n);
    return { id: n > 1 ? `${id}-${n}` : id, ...r };
  });
}
const order = (rows) =>
  rows.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
const write = (rows) => {
  const res = changesSchema.safeParse(rows);
  if (!res.success)
    throw new Error(JSON.stringify(res.error.issues.slice(0, 3)));
  writeFileSync(
    LOG,
    `# Structured change log: one row per changed vendor field, newest first. Generated from the vendor YAML\n# (node scripts/changes.mjs); edit only reason, cause (vendor, record or null) or type to "corrected". Drives /changelog/, /data/changes.json\n# and /data/changes.xml. null means the value couldn't be recovered.\n${rows.length ? stringify(rows, { lineWidth: 0 }) : '[]\n'}`,
  );
};

function backfill() {
  const commits = git(
    'log',
    '--first-parent',
    '--reverse',
    '--format=%H %ad %s',
    '--date=short',
    `${SCHEMA_V2}^..HEAD`,
    '--',
    DIR,
  )
    .trim()
    .split('\n')
    .map((l) => {
      const [sha, date, ...subject] = l.split(' ');
      return { sha, date, subject: subject.join(' ') };
    });
  const rows = [];
  for (const c of commits) {
    const files = git(
      'diff-tree',
      '-r',
      '--no-commit-id',
      '--name-status',
      '--no-renames',
      `${c.sha}^`,
      c.sha,
      '--',
      DIR,
    )
      .trim()
      .split('\n')
      .filter((l) => l.endsWith('.yaml'))
      .map((l) => l.split('\t')[1]);
    for (const path of files) {
      const vendor = basename(path, '.yaml');
      const before = c.sha.startsWith(SCHEMA_V2)
        ? null
        : blob(`${c.sha}^`, path);
      const after = blob(c.sha, path);
      for (const d of diffVendor(before, after)) {
        const entry = entryFor(c.date, vendor, d.type);
        rows.push({
          date: entry?.date ?? c.date,
          type: typeFor(d, entry),
          vendor,
          field: d.field,
          old: d.old,
          new: d.new,
          source_url: d.source_url,
          reason: oneLine(entry?.summary) ?? c.subject,
          cause: null,
          commit: c.sha.slice(0, 7),
        });
      }
    }
  }
  write(withIds(order(keepHandWritten(rows.reverse(), readLog()))));
  console.log(`backfilled ${rows.length} rows from ${commits.length} commits`);
}

function branchDiffs(base) {
  const ref = git('merge-base', base, 'HEAD').trim();
  const paths = new Set([
    ...readdirSync(DIR)
      .filter((f) => f.endsWith('.yaml'))
      .map((f) => `${DIR}/${f}`),
    ...git('ls-tree', '--name-only', `${ref}:${DIR}`)
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((f) => `${DIR}/${f}`),
  ]);
  const out = [];
  for (const path of [...paths].sort()) {
    const vendor = basename(path, '.yaml');
    const after = existsSync(path) ? parse(readFileSync(path, 'utf8')) : null;
    for (const d of diffVendor(blob(ref, path), after))
      out.push({ vendor, ...d });
  }
  return { ref, diffs: out };
}

function baseLog(ref) {
  try {
    return parse(git('show', `${ref}:${LOG}`)) ?? [];
  } catch {
    return [];
  }
}

function sync(base) {
  const { diffs } = branchDiffs(base);
  const { kept, pending } = splitForSync(readLog(), baseLog(base));
  const date = today();
  const fresh = diffs.map((d) => {
    const prior = pending.find(
      (p) =>
        p.vendor === d.vendor &&
        p.field === d.field &&
        isDeepStrictEqual(p.new, d.new),
    );
    return {
      date: prior?.date ?? date,
      type: prior?.type ?? typeFor(d, entryFor(date, d.vendor)),
      vendor: d.vendor,
      field: d.field,
      old: d.old,
      new: d.new,
      source_url: d.source_url,
      reason: prior?.reason ?? oneLine(entryFor(date, d.vendor)?.summary),
      cause: prior?.cause ?? null, // written by hand: vendor, record, or null for not known
      commit: null,
    };
  });
  const ids = new Set(kept.map((r) => r.id));
  const named = withIds(fresh).map((r) =>
    ids.has(r.id) ? { ...r, id: `${r.id}-b` } : r,
  );
  write(order([...named, ...kept]));
  console.log(
    `${named.length} pending row(s) for this branch; ${kept.length} earlier rows kept`,
  );
}

function check(base) {
  const { diffs } = branchDiffs(base);
  const missing = missingRows(diffs, readLog());
  for (const m of missing)
    console.error(
      `✗ ${m.vendor} ${m.field ?? '(record)'}: changed to ${JSON.stringify(m.new)} with no row in ${LOG}`,
    );
  if (missing.length) {
    console.error(`\nRun: node scripts/changes.mjs sync ${base}`);
    process.exit(1);
  }
  console.log(
    `✓ change log covers this branch's ${diffs.length} field change(s)`,
  );
}

const [cmd, base = 'origin/main'] = process.argv.slice(2);
if (cmd === 'backfill') backfill();
else if (cmd === 'sync') sync(base);
else if (cmd === 'check') check(base);
else {
  console.error(
    'usage: node scripts/changes.mjs backfill | sync [base] | check [base]',
  );
  process.exit(2);
}
