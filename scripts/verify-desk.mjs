#!/usr/bin/env node
// The verification desk's steps, run by vpc-config autopilot.sh (mode `verify`).
// Logic and tests: src/lib/verify-desk.mjs, tests/verify-desk.test.mjs.
//
//   node scripts/verify-desk.mjs plan <today> [attempts.json]   -> .verify/plan.json
//   node scripts/verify-desk.mjs render                         -> .verify/pages/<n>.txt
//   (Claude reads the plan and pages and writes .verify/results.json)
//   node scripts/verify-desk.mjs apply <today>                  -> date edits, .verify/report.json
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
  pageCount,
  pickUnits,
} from '../src/lib/verify-desk.mjs';

const DIR = '.verify';
const PLAN = join(DIR, 'plan.json');
const RESULTS = join(DIR, 'results.json');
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

function apply(today) {
  const p = readJson(PLAN);
  const results = existsSync(RESULTS) ? readJson(RESULTS) : [];
  const report = judge(p, results, (pg) =>
    existsSync(pg.text_file) ? read(pg.text_file) : 'UNREADABLE missing',
  );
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
  writeJson(REPORT, report);
  console.log(
    `apply: ${report.confirmed.length} confirmed, ${report.proposals.length} value change(s) proposed, ${report.review.length} for review, ${report.unconfirmed.length} unconfirmed, ${report.unreadable.length} unreadable page(s); ${report.files_changed.length} file(s) changed`,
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
  else if (cmd === 'apply' && arg) apply(arg);
  else if (cmd === 'apply-values' && arg) applyValues(arg);
  else {
    console.error(
      'usage: verify-desk.mjs plan <today> [attempts.json] | render | apply <today> | apply-values <today>',
    );
    process.exit(2);
  }
}
