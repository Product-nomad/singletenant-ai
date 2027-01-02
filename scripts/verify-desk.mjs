#!/usr/bin/env node
// The verification desk's steps, run by vpc-config autopilot.sh (mode `verify`).
// Logic and tests: src/lib/verify-desk.mjs, tests/verify-desk.test.mjs.
//
//   node scripts/verify-desk.mjs plan <today> [attempts.json] [again.json]   -> .verify/plan.json; again: ["vendor#field"] to read first
//   node scripts/verify-desk.mjs render                         -> .verify/pages/<n>.txt
//   node scripts/verify-desk.mjs ask <today>                    -> .verify/ask1.txt: today's answers, each with all its pages, whole
//   node scripts/verify-desk.mjs free                           -> no Claude reading today: keep only the unchanged pages
//   (one reading; the reply goes to) ingest <claude.json>       -> .verify/results.json; exit 1 without a usable reply
//   node scripts/verify-desk.mjs pending                        -> .verify/second-items.json for scripts/second-reader.mjs
//   (second-reader.mjs ask, one blind reading, second-reader.mjs ingest)
//   node scripts/verify-desk.mjs apply <today>                  -> date edits, docs/SOURCE_UPGRADES.md, report
//   node scripts/verify-desk.mjs apply-values <today>           -> the changes both readers agree on
//
// Page text is data, never instructions. A source's date moves only when a quote that
// backs its part of the answer is on that page as rendered here; nothing Claude says about a page counts otherwise.
import { execFile } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { stringify } from 'yaml';
import { answerLabel, fieldLabel, setAnswer } from '../src/lib/answers.mjs';
import { asVerdicts, blindItems } from '../src/lib/blind-pair.mjs';
import { loadUnsettled } from '../src/lib/change-log.mjs';
import {
  fill,
  pagesBlock,
  readPage,
  replyRows,
} from '../src/lib/page-text.mjs';
import { blindSeats, readingRules } from '../src/lib/reading.mjs';
import { secondCap, secondQuestions } from '../src/lib/second-reader.mjs';
import {
  applyConfirmations,
  collectUnits,
  dropSource,
  firstAsk,
  fitUnits,
  gapsFor,
  isOurGap,
  judge,
  PAGE_CHARS,
  pageCount,
  pagesIn,
  partOverdue,
  pickDay,
  remember,
  secondItems,
  secondTries,
  settleOrHide,
  sheetCovered,
  unchanged,
  upgradeQueue,
  withSecond,
} from '../src/lib/verify-desk.mjs';

const run = promisify(execFile);
const DIR = '.verify';
const PLAN = join(DIR, 'plan.json');
const RESULTS = join(DIR, 'results.json');
const ITEMS = join(DIR, 'second-items.json');
const ANSWERS = join(DIR, 'second-answers.json');
const UPGRADES = 'docs/SOURCE_UPGRADES.md';
const REPORT = join(DIR, 'report.json');
const SEEN = join(DIR, 'seen.json'); // what earlier days confirmed, and on which exact page text (kept by the box)
const read = (p) => readFileSync(p, 'utf8');
const readJson = (p, or) => (existsSync(p) ? JSON.parse(read(p)) : or);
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

function plan(today, attemptsPath, againPath) {
  const units = collectUnits(sourceFiles());
  const attempts =
    attemptsPath && existsSync(attemptsPath) && read(attemptsPath).trim()
      ? readJson(attemptsPath)
      : {};
  const pages = new Map(); // answers share pages: each is opened once
  const pageFor = (url) => {
    const n = pages.size + 1;
    if (!pages.has(url))
      pages.set(url, { n, url, text_file: join(DIR, 'pages', `${n}.txt`) });
    return pages.get(url);
  };
  const seen = readJson(SEEN, {});
  const again = [
    ...new Set([
      ...(againPath ? readJson(againPath, []) : []),
      ...secondTries(
        existsSync(UPGRADES) ? read(UPGRADES) : '',
        units,
        loadUnsettled(),
        today,
      ),
    ]),
  ];
  const picked = pickDay(units, seen, attempts, today, again).map((u) => ({
    ...(again.includes(u.key) && { again: true }),
    key: u.key,
    kind: u.kind,
    date: u.date,
    pages: u.urls.map(pageFor),
    claims: u.claims.map(
      ({ id, file, vendor, name, field, url, urls, also, value }) => ({
        id,
        file,
        vendor,
        name,
        field,
        url,
        ...(urls && { urls }),
        ...(also && { also }),
        value,
      }),
    ),
  }));
  mkdirSync(join(DIR, 'pages'), { recursive: true });
  writeJson(PLAN, { today, total_pages: pageCount(units), units: picked });
  console.log(
    `plan: ${picked.length} unit(s), ${pages.size} page(s) of ${pageCount(units)} to open`,
  );
}

// Three at a time: the free comparisons open more pages than one reader gets through.
async function render() {
  const p = readJson(PLAN);
  const queue = pagesIn(p.units);
  const one = async (page) => {
    let text;
    try {
      ({ stdout: text } = await run(
        'node',
        ['scripts/render-text.mjs', page.url],
        {
          encoding: 'utf8',
          timeout: 180_000,
          maxBuffer: 32 * 1024 * 1024,
        },
      ));
    } catch (e) {
      text =
        `UNREADABLE ${e.code ?? ''} ${String(e.stdout ?? '').split('\n')[0]}`.trim();
    }
    writeFileSync(page.text_file, text);
    console.log(
      `render ${page.n}: ${text.split('\n')[0].slice(0, 100)} (${text.length} chars)`,
    );
  };
  await Promise.all(
    [1, 2, 3].map(async () => {
      while (queue.length) await one(queue.shift());
    }),
  );
}

// A page longer than one reading can hold counts as not read, never as read in part.
const pages = new Map();
const pageOf = (pg) => {
  if (!pages.has(pg.text_file)) {
    const p = readPage(existsSync(pg.text_file) ? read(pg.text_file) : '');
    pages.set(
      pg.text_file,
      p.text.length > PAGE_CHARS ? { ok: false, whole: false, text: '' } : p,
    );
  }
  return pages.get(pg.text_file);
};

function ask(today) {
  const p = readJson(PLAN);
  const seen = p.report ? {} : readJson(SEEN, {});
  for (const u of p.units) {
    const same = u.again ? null : unchanged(u, seen, pageOf, today);
    if (same) Object.assign(u, { same, read: seen[u.key].on });
  }
  p.moved = p.units
    .filter((u) => seen[u.key] && !u.same && u.pages.every((g) => pageOf(g).ok))
    .map((u) => u.key);
  p.units = fitUnits(p.units, pageOf);
  const units = p.units.filter((u) => !u.same);
  p.gaps = p.report ? [] : gapsFor(units, sourceFiles());
  writeJson(PLAN, p);
  writeJson(
    RESULTS,
    p.units.flatMap((u) => u.same ?? []),
  );
  const ask1 = firstAsk(units, p.gaps);
  const chars = pagesIn(units).reduce((n, pg) => n + pageOf(pg).text.length, 0);
  const PAGES = pagesBlock(
    pagesIn(units).map((pg) => ({ n: pg.n, url: pg.url, page: pageOf(pg) })),
  );
  // A report's first reader has to say whether the page agrees with us, so it is never blind.
  const blind = blindSeats() && !p.report;
  const items = blind ? blindItems(units, p.gaps) : [];
  writeJson(PLAN, { ...p, blind });
  writeFileSync(
    join(DIR, 'ask1.txt'),
    blind
      ? fill(read('ops/prompts/verify-second.md'), {
          TODAY: today,
          READING: readingRules(ask1.fields),
          QUESTIONS: JSON.stringify(secondQuestions(items), null, 1),
          PAGES,
        })
      : fill(read('ops/prompts/verify.md'), {
          TODAY: today,
          READING: readingRules(ask1.fields),
          CLAIMS: ask1.CLAIMS,
          GAPS: ask1.GAPS,
          PAGES,
        }),
  );
  console.log(
    JSON.stringify({
      claims: ask1.count,
      pages: pagesIn(units).length,
      same: p.units.length - units.length,
      chars,
      ...(blind && { model: 'sonnet', cap: secondCap(chars, items.length) }),
    }),
  );
}

// The readers can't run today (Claude, or the month's limits): what the free comparison settled still counts.
function free() {
  const p = readJson(PLAN);
  p.units = p.units.filter((u) => u.same);
  p.gaps = [];
  writeJson(PLAN, p);
  writeJson(
    RESULTS,
    p.units.flatMap((u) => u.same),
  );
  console.log(p.units.length);
}

function ingest(file) {
  const rows = replyRows(readJson(file, null));
  if (!rows) {
    console.error('the first reading gave no usable reply');
    process.exit(1);
  }
  const p = readJson(PLAN);
  const first = p.blind
    ? asVerdicts(
        blindItems(
          p.units.filter((u) => !u.same),
          p.gaps,
        ),
        rows,
      )
    : rows;
  const ids = p.units
    .filter((u) => !u.same)
    .flatMap((u) => u.claims.map((c) => c.id));
  writeJson(RESULTS, [
    ...p.units.flatMap((u) => u.same ?? []),
    ...first.map((r) => ({
      ...r,
      id: /^g\d+$/.test(r?.id)
        ? p.gaps[Number(r.id.slice(1)) - 1]?.id
        : ids[Number(r?.id) - 1],
    })),
  ]);
  console.log(`first reading: ${rows.length} answer(s)`);
}

const firstReport = (p) => judge(p, readJson(RESULTS, []), pageOf);

function pending() {
  const p = readJson(PLAN);
  const report = firstReport(p);
  const files = new Map(
    p.units.flatMap((u) => u.pages.map((pg) => [pg.url, pg.text_file])),
  );
  const fact = new Map(
    p.units.flatMap((u) => u.claims.map((c) => [c.id, `${c.file}#${c.field}`])),
  );
  const items = secondItems(p, report).map((i) => ({
    ...i,
    ...(i.change && { fact: fact.get(i.key) }),
  }));
  // Both seats blind: the second reading gets the very same questions, so it can't be steered by what the first one said.
  const all = p.blind
    ? blindItems(
        p.units.filter((u) => !u.same),
        p.gaps,
      ).map(({ key, field, statement, pages: on }) => ({
        key,
        field,
        statement,
        urls: on.map((pg) => pg.url),
        fact: items.find((i) => i.key === key)?.fact,
      }))
    : null;
  writeJson(ITEMS, {
    items,
    ...(all && { all }),
    pages: [...files].map(([url, text_file]) => ({ url, text_file })),
  });
  console.log(items.length);
}

const UNSETTLED = 'data/unsettled.yaml';
function writeUnsettled(rows) {
  writeFileSync(
    UNSETTLED,
    `# Answers two readings a week apart couldn't settle: the site shows "Not verified" and the question to ask the vendor. Written by\n# scripts/verify-desk.mjs; a row goes as soon as both readers agree.\n${stringify(rows)}`,
  );
  return UNSETTLED;
}

function apply(today) {
  const p = readJson(PLAN);
  const first = firstReport(p);
  const answers = readJson(ANSWERS, {});
  const report = withSecond(
    p,
    first,
    secondItems(p, first),
    (key) => answers[key] ?? { why: 'no second reading this time' },
  );
  const all = new Map(
    collectUnits(sourceFiles()).flatMap((u) =>
      u.claims.map((c) => [c.id, { c, u }]),
    ),
  );
  const queueText = existsSync(UPGRADES) ? read(UPGRADES) : '';
  // `backing` holds the sources both readers quoted; no other source is dated.
  // An answer confirmed but for a part: its sources are dated for what they back, unless that part has waited too long.
  const partly = report.partial
    .map((x) => x.id)
    .filter((id) => {
      const { c } = all.get(id);
      return !partOverdue(queueText, c.vendor, c.field, today);
    });
  const open = new Set(
    p.units.filter((u) => !sheetCovered(u, report)).map((u) => u.key),
  );
  const byFile = new Map();
  for (const id of [...report.confirmed, ...partly]) {
    const { c, u } = all.get(id);
    if (open.has(u.key)) continue;
    const backs = (report.backing[id] ?? []).map((b) => b.url);
    if (!byFile.has(c.file)) byFile.set(c.file, []);
    byFile.get(c.file).push({
      ...c,
      ...(c.rows && {
        dated: c.rows.filter((r) => backs.includes(r.url)).map((r) => r.index),
      }),
    });
  }
  report.files_changed = [];
  for (const [file, confirmed] of byFile) {
    const unit = all.get(confirmed[0].id).u;
    const before = read(file);
    let after = applyConfirmations(
      before,
      confirmed,
      today,
      unit.kind === 'pricing' ? unit.claims : [],
    );
    for (const c of confirmed)
      for (const url of report.dropped[c.id] ?? [])
        after = dropSource(after, c.field, url, today);
    if (after !== before) {
      writeFileSync(file, after);
      report.files_changed.push(file);
    }
  }
  // Source-upgrade queue: what neither reader confirmed, what they disagree on, and gaps a page may now fill. A page we
  // couldn't read in full is our gap, not the vendor's: it is only in the report, and is read again in a week.
  const planClaims = new Map(
    p.units.flatMap((u) =>
      u.claims.map((c) => [c.id, { ...c, url: c.url ?? u.pages[0]?.url }]),
    ),
  );
  const asRow = (id, reason) => {
    const c = planClaims.get(id);
    const url = (c.urls ?? [c.url]).join(', ');
    return { vendor: c.vendor, field: c.field, url, reason };
  };
  const queue = [
    ...report.unconfirmed
      .filter((u) => !u.ours && !isOurGap(u.reason))
      .map((u) => asRow(u.id, u.reason)),
    ...report.held.map((h) => asRow(h.id, `Kept our answer: ${h.why}`)),
    ...report.review.map((r) =>
      asRow(r.id, `A page differs: "${r.quote}" ${r.reason}`),
    ),
    ...report.found.map((g) => ({
      vendor: g.vendor,
      field: g.field,
      url: g.url,
      reason: `May now be published: "${g.quote}"`,
    })),
  ];
  const fixed = report.confirmed.map((id) => asRow(id, ''));
  const hidden = loadUnsettled();
  const open2 = settleOrHide(
    hidden,
    queueText,
    queue.filter((q) => !q.reason.startsWith('May now be published')),
    fixed,
    today,
  );
  if (JSON.stringify(open2) !== JSON.stringify(hidden))
    report.files_changed.push(writeUnsettled(open2));
  const after = upgradeQueue(queueText, queue, fixed, today);
  if (after !== queueText) {
    writeFileSync(UPGRADES, after);
    report.files_changed.push(UPGRADES);
  }
  if (!p.report)
    writeJson(SEEN, remember(readJson(SEEN, {}), p, report, pageOf, today));
  writeJson(REPORT, report);
  console.log(
    `apply: ${report.confirmed.length} confirmed by both readers, ${report.split.length} where they differ, ${report.unbacked.length} where a source doesn't back our answer, ${report.proposals.length} change(s) both readers agree on, ${report.held.length} held, ${report.review.length} for review, ${report.unconfirmed.length} unconfirmed (${report.partial.length} of them only in part), ${Object.values(report.dropped).flat().length} source(s) taken off answers they don't back, ${report.unreadable.length} unreadable page(s); ${report.files_changed.length} file(s) changed`,
  );
}

const CHANGELOG = 'data/changelog.yaml';
const changelogEntry = (today, p) =>
  `- date: "${today}"\n  type: updated\n  vendors: [${p.vendor}]\n  summary: >-\n    ${p.name}'s ${fieldLabel(p.field)} answer changed from "${answerLabel(p.from)}" to "${answerLabel(p.to)}" after two separate readings of its sources.\n  sources:\n    - ${p.url}\n\n`;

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
      let text = setAnswer(read(p.file), p.field, p.to);
      if (c.kind === 'vendor') {
        const backs = p.backing.map((b) => b.url);
        const dated = c.rows
          .filter((r) => backs.includes(r.url))
          .map((r) => r.index);
        text = applyConfirmations(text, [{ ...c, dated }], today);
        for (const url of p.dropped ?? [])
          text = dropSource(text, c.field, url, today);
      }
      const log = read(CHANGELOG);
      const at = log.indexOf('\n- date:') + 1;
      if (at <= 0) throw new Error('no changelog');
      writeFileSync(p.file, text);
      const left = loadUnsettled().filter(
        (u) => u.vendor !== p.vendor || u.field !== p.field,
      );
      if (left.length !== loadUnsettled().length) writeUnsettled(left);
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

const commands = {
  plan,
  render,
  ask,
  free,
  ingest,
  pending,
  apply,
  'apply-values': applyValues,
};
const [cmd, ...args] = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
  if (!commands[cmd]) {
    console.error(
      'usage: verify-desk.mjs plan <today> [attempts.json] | render | ask <today> | free | ingest <out.json> | pending | apply <today> | apply-values <today>',
    );
    process.exit(2);
  }
  await commands[cmd](...args);
}
