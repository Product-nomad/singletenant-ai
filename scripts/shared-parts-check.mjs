// Monthly re-check of the dedicated-or-shared pilot (data/shared-parts). Free: plain page reads, no model.
//   node scripts/shared-parts-check.mjs [run]     read every source; write data/shared-parts-checks.yaml
//   node scripts/shared-parts-check.mjs catch-up  read only the answers the last run couldn't confirm
//   node scripts/shared-parts-check.mjs report    one line: flags and unread answers (no network)
//   node scripts/shared-parts-check.mjs score     parts answered per vendor, for our own use (no network)
// Runs in GitHub Actions (.github/workflows/shared-parts-check.yml); the box's daily data sync turns the result into a
// PR. A changed or missing source flags the answer on the page until someone re-reads it.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parse, stringify } from 'yaml';
import {
  CHECKS_FILE,
  evidenceCount,
  loadSharedParts,
  readSharedParts,
  views,
} from '../src/lib/shared-parts.mjs';
import {
  answersToCheck,
  checkAnswer,
  pageText,
} from '../src/lib/shared-parts-check.mjs';
import { blockedReason } from './render-lib.mjs';

const mode = process.argv[2] ?? 'run';
const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/London',
}).format(new Date());
const old = existsSync(CHECKS_FILE)
  ? (parse(readFileSync(CHECKS_FILE, 'utf8')) ?? {})
  : {};
const report = (answers) => {
  const rows = Object.entries(answers);
  const flagged = rows.filter(([, a]) => a.flag).map(([k]) => k);
  const unread = rows.filter(([, a]) => a.unread && !a.flag).map(([k]) => k);
  return [
    `${rows.length} answers`,
    `${flagged.length} flagged${flagged.length ? ` (${flagged.join(', ')})` : ''}`,
    `${unread.length} not read${unread.length ? ` (${unread.join(', ')})` : ''}`,
  ].join(', ');
};

if (mode === 'report') {
  console.log(report(old.answers ?? {}));
} else if (mode === 'score') {
  for (const d of loadSharedParts().values())
    for (const v of views(d))
      console.log(`${evidenceCount(v)} of ${v.parts.length}  ${v.product}`);
} else if (mode === 'run' || mode === 'catch-up') {
  const all = answersToCheck(readSharedParts());
  const settled = (a) => {
    const was = old.answers?.[a.key];
    return was?.checked === a.checked && !was.unread;
  };
  const todo = mode === 'run' ? all : all.filter((a) => !settled(a));
  const pages = await readPages([
    ...new Set(todo.flatMap((a) => a.sources.map((s) => s.url))),
  ]);
  const answers = {};
  for (const a of all)
    answers[a.key] = todo.includes(a)
      ? checkAnswer(a, old.answers?.[a.key], (u) => pages.get(u), today)
      : old.answers[a.key];
  if (todo.length)
    writeFileSync(
      CHECKS_FILE,
      `# Monthly re-check of data/shared-parts (scripts/shared-parts-check.mjs). Generated; don't edit.\n${stringify({ run: new Date().toISOString(), answers }, { lineWidth: 0 })}`,
    );
  for (const [u, p] of pages)
    if (p.state !== 'ok') console.log(`${p.state}: ${u} (${p.why})`);
  for (const [k, a] of Object.entries(answers))
    if (a.flag) console.log(`FLAG ${k}: ${a.flag.why} ${a.flag.url}`);
  console.log(report(answers));
} else {
  console.error(`unknown mode ${mode}`);
  process.exit(2);
}

// One site at a time, sites side by side: some refuse quick repeats.
async function readPages(urls) {
  const out = new Map();
  const bySite = Map.groupBy(urls, (u) => new URL(u).hostname);
  await Promise.all(
    [...bySite.values()].map(async (list) => {
      for (const u of list) {
        out.set(u, await readPage(u));
        await sleep(700);
      }
    }),
  );
  return out;
}

async function readPage(url) {
  let why = '';
  for (let i = 0; i < 4; i++) {
    if (i) await sleep(4000 * i);
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(20_000),
      });
      if (res.status === 404 || res.status === 410)
        return { state: 'missing', why: `HTTP ${res.status}` };
      const text = pageText(await res.text());
      why =
        blockedReason({ status: res.status, text }) ??
        (res.ok ? '' : `HTTP ${res.status}`);
      if (!why) return { state: 'ok', text };
    } catch (e) {
      why = String(e?.message ?? e);
    }
  }
  return { state: 'unread', why };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
