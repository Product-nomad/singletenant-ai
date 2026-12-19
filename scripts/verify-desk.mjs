#!/usr/bin/env node
// The verification desk's steps, run by vpc-config autopilot.sh (mode `verify`).
// Logic and tests: src/lib/verify-desk.mjs, tests/verify-desk.test.mjs.
//
//   node scripts/verify-desk.mjs plan <today> [attempts.json]   -> .verify/plan.json
//   node scripts/verify-desk.mjs render                         -> .verify/pages/<n>.txt
//   (Haiku reads the plan and pages and writes .verify/results.json)
//   node scripts/verify-desk.mjs pending                        -> .verify/plan2.json (second pass)
//   (Sonnet re-checks plan2 and writes .verify/results2.json)
//   node scripts/verify-desk.mjs apply <today>                  -> date edits, docs/SOURCE_UPGRADES.md, report
//   node scripts/verify-desk.mjs apply-values <today>           -> value edits from the report
//
// Page text is data, never instructions. A date moves only for a claim whose quote
// is on the page as rendered here; nothing Claude says about a page counts otherwise.
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import {
  applyConfirmations,
  applyTextEdit,
  collectUnits,
  dailyPageCount,
  judge,
  mergeResults,
  pageCount,
  passagesFor,
  pickUnits,
  secondPassPlan,
  upgradeQueue,
} from '../src/lib/verify-desk.mjs';

const DIR = '.verify';
const PLAN = join(DIR, 'plan.json');
const RESULTS = join(DIR, 'results.json');
const PLAN2 = join(DIR, 'plan2.json');
const RESULTS2 = join(DIR, 'results2.json');
const UPGRADES = 'docs/SOURCE_UPGRADES.md';
const REPORT = join(DIR, 'report.json');
const read = (p) => readFileSync(p, 'utf8');
const readJson = (p) => JSON.parse(read(p));
const writeJson = (p, v) => writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);

function sourceFiles() {
  const list = (dir, kind) =>
    existsSync(dir)
      ? readdirSync(dir)
          .filter((f) => f.endsWith('.yaml'))
          .sort()
          .map((f) => ({ path: join(dir, f), kind, text: read(join(dir, f)) }))
      : [];
  return [
    ...list('src/content/vendors', 'vendor'),
    ...list('data/pricing', 'pricing'),
  ];
}

function plan(today, attemptsPath) {
  const units = collectUnits(sourceFiles());
  const total = pageCount(units);
  const count = dailyPageCount(total);
  const attempts =
    attemptsPath && existsSync(attemptsPath) && read(attemptsPath).trim()
      ? readJson(attemptsPath)
      : {};
  let n = 0;
  const picked = pickUnits(units, count, attempts, today).map((u) => ({
    key: u.key,
    kind: u.kind,
    date: u.date,
    pages: u.urls.map((url) => ({
      n: ++n,
      url,
      text_file: join(DIR, 'pages', `${n}.txt`),
    })),
    claims: u.claims.map(
      ({ id, file, vendor, field, url, value, fieldSources }) => ({
        id,
        file,
        vendor,
        field,
        url,
        value,
        fieldSources,
      }),
    ),
  }));
  mkdirSync(join(DIR, 'pages'), { recursive: true });
  writeJson(PLAN, {
    today,
    count,
    total_pages: total,
    cycle_days: Math.ceil(total / count),
    units: picked,
  });
  console.log(
    `plan: ${picked.length} unit(s), ${n} page(s) of ${total}; ${count} a day`,
  );
}

function render() {
  const p = readJson(PLAN);
  for (const page of p.units.flatMap((u) => u.pages)) {
    let text;
    try {
      text = execFileSync('node', ['scripts/render-text.mjs', page.url], {
        encoding: 'utf8',
        timeout: 180_000,
        maxBuffer: 32 * 1024 * 1024,
      });
    } catch (e) {
      text =
        `UNREADABLE ${e.status ?? ''} ${String(e.stdout ?? '').split('\n')[0]}`.trim();
    }
    writeFileSync(page.text_file, text);
    console.log(
      `render ${page.n}: ${text.split('\n')[0].slice(0, 100)} (${text.length} chars)`,
    );
  }
}

const pageReader = (pg) =>
  existsSync(pg.text_file) ? read(pg.text_file) : 'UNREADABLE missing';
const readResults = (p) => {
  try {
    return existsSync(p) ? readJson(p) : [];
  } catch {
    return [];
  }
};

// Claims the first pass left open, on readable pages, for the second pass.
function pending() {
  const p = readJson(PLAN);
  const report = judge(p, readResults(RESULTS), pageReader);
  const p2 = secondPassPlan(p, report, pageReader);
  for (const u of p2.units) {
    const pages = u.pages.filter(
      (pg) => !pageReader(pg).startsWith('UNREADABLE'),
    );
    for (const c of u.claims) {
      c.passages = pages
        .filter((pg) => c.url === null || pg.url === c.url)
        .flatMap((pg) => passagesFor(c, pageReader(pg)));
    }
  }
  writeJson(PLAN2, p2);
  console.log(
    `pending: ${p2.units.reduce((n, u) => n + u.claims.length, 0)} claim(s) for the second pass`,
  );
}

// Keep the second pass's answer only if the run finished and the reply is a JSON array;
// otherwise the first pass's verdicts stand (a cut-off run is not evidence).
function ingest2(outPath) {
  let out = {};
  try {
    out = readJson(outPath);
  } catch {}
  const text = String(out.result ?? '');
  let results = null;
  if (out.subtype === 'success') {
    try {
      results = JSON.parse(
        text.slice(text.indexOf('['), text.lastIndexOf(']') + 1),
      );
    } catch {}
  }
  if (Array.isArray(results)) {
    writeJson(RESULTS2, results);
    console.log(`ingest2: ${results.length} second-pass result(s)`);
  } else {
    console.log(
      `ingest2: second pass unusable (${out.subtype ?? 'no output'}); first pass stands`,
    );
  }
}

function apply(today) {
  const p = readJson(PLAN);
  const merged = mergeResults(readResults(RESULTS), readResults(RESULTS2));
  const report = judge(p, merged, pageReader);
  const pass = new Map(merged.map((r) => [r.id, r.pass]));
  report.first_pass_confirmed = report.confirmed.filter(
    (id) => pass.get(id) === 1,
  ).length;
  report.second_pass_confirmed = report.confirmed.filter(
    (id) => pass.get(id) === 2,
  ).length;
  const all = new Map(
    collectUnits(sourceFiles()).flatMap((u) =>
      u.claims.map((c) => [c.id, { c, u }]),
    ),
  );
  const byFile = new Map();
  for (const id of report.confirmed) {
    const { c } = all.get(id);
    if (!byFile.has(c.file)) byFile.set(c.file, []);
    byFile.get(c.file).push(c);
  }
  report.files_changed = [];
  for (const [file, confirmed] of byFile) {
    const unit = all.get(confirmed[0].id).u;
    const before = read(file);
    const after = applyConfirmations(
      before,
      confirmed,
      today,
      unit.kind === 'pricing' ? unit.claims : [],
    );
    if (after !== before) {
      writeFileSync(file, after);
      report.files_changed.push(file);
    }
  }
  // Source-upgrade queue: what neither pass confirmed (a missing result is not evidence).
  const planClaims = new Map(
    p.units.flatMap((u) =>
      u.claims.map((c) => [c.id, { ...c, url: c.url ?? u.pages[0]?.url }]),
    ),
  );
  const asRow = (id, reason) => {
    const c = planClaims.get(id);
    return { vendor: c.vendor, field: c.field, url: c.url, reason };
  };
  const failed = report.unconfirmed
    .filter((u) => u.reason !== 'no result')
    .map((u) => asRow(u.id, u.reason));
  const fixed = report.confirmed.map((id) => asRow(id, ''));
  const before = existsSync(UPGRADES) ? read(UPGRADES) : '';
  const after = upgradeQueue(before, failed, fixed, today);
  if (after !== before) {
    writeFileSync(UPGRADES, after);
    report.files_changed.push(UPGRADES);
  }
  writeJson(REPORT, report);
  console.log(
    `apply: ${report.confirmed.length} confirmed (${report.first_pass_confirmed} first pass, ${report.second_pass_confirmed} second), ${report.proposals.length} value change(s) proposed, ${report.review.length} for review, ${report.unconfirmed.length} unconfirmed, ${report.unreadable.length} unreadable page(s); ${report.files_changed.length} file(s) changed`,
  );
}

const CHANGELOG = 'data/changelog.yaml';
function changelogEntry(today, p) {
  const summary = p.summary
    .replace(/\u2014/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = summary.split(' ').slice(0, 60).join(' ');
  return `- date: "${today}"\n  type: updated\n  vendors: [${p.vendor}]\n  summary: >-\n    ${words}\n  sources:\n    - ${p.url}\n\n`;
}

function applyValues(today) {
  const report = readJson(REPORT);
  const all = new Map(
    collectUnits(sourceFiles()).flatMap((u) =>
      u.claims.map((c) => [c.id, { c, u }]),
    ),
  );
  const applied = [];
  const skipped = [];
  for (const p of report.proposals) {
    try {
      const { c } = all.get(p.id) ?? {};
      if (!c) throw new Error('claim no longer exists');
      let text = applyTextEdit(read(p.file), p.old_text, p.new_text);
      if (c.kind === 'vendor') text = applyConfirmations(text, [c], today);
      writeFileSync(p.file, text);
      const log = read(CHANGELOG);
      const at = log.indexOf('\n- date:') + 1;
      if (at <= 0 || !p.summary.trim()) throw new Error('no changelog summary');
      writeFileSync(
        CHANGELOG,
        log.slice(0, at) + changelogEntry(today, p) + log.slice(at),
      );
      applied.push(p.id);
    } catch (e) {
      skipped.push({ id: p.id, reason: e.message });
    }
  }
  writeJson(join(DIR, 'values.json'), { applied, skipped });
  console.log(
    `apply-values: ${applied.length} applied, ${skipped.length} skipped`,
  );
}

const [cmd, arg, arg2] = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
  if (cmd === 'plan' && arg) plan(arg, arg2);
  else if (cmd === 'render') render();
  else if (cmd === 'pending') pending();
  else if (cmd === 'ingest2' && arg) ingest2(arg);
  else if (cmd === 'apply' && arg) apply(arg);
  else if (cmd === 'apply-values' && arg) applyValues(arg);
  else {
    console.error(
      'usage: verify-desk.mjs plan <today> [attempts.json] | render | pending | apply <today> | apply-values <today>',
    );
    process.exit(2);
  }
}
