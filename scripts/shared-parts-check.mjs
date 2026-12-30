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
  newSentences,
} from '../src/lib/shared-parts-check.mjs';
import { readPages } from './shared-parts-pages.mjs';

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
    if (a.flag) {
      console.log(`FLAG ${k}: ${a.flag.why} ${a.flag.url}`);
      const text = pages.get(a.flag.url)?.text;
      if (a.flag.why === 'gap' && text)
        for (const s of newSentences(a, a.flag.url, text, k.split('/').pop()))
          console.log(`  new: ${s.slice(0, 300)}`);
    }
  console.log(report(answers));
} else {
  console.error(`unknown mode ${mode}`);
  process.exit(2);
}
