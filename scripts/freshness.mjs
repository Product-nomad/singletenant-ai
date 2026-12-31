// npm run freshness -- [today] [day of the last build]
// Prints one JSON object for the daily health run: answers late now, and answers that go late within two weeks
// (src/lib/late.mjs). With the day the live site was last built, `rebuild` lists the vendors whose late answers have changed
// since, so counts and headlines need a new build. `--record` writes data/late-answers.yaml, the change that causes one.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse, stringify } from 'yaml';
import { buildDay } from '../src/lib/build-day.mjs';
import { freshness } from '../src/lib/freshness.mjs';
import { lateAnswers } from '../src/lib/late.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const [today = buildDay(), built] = process.argv
  .slice(2)
  .filter((a) => a !== '--record');
const vendors = readVendors();
const pricing = readdirSync('data/pricing')
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => parse(readFileSync(`data/pricing/${f}`, 'utf8')));
const out = freshness({ vendors, pricing, today });
if (built) {
  const key = (v, day) =>
    lateAnswers(v, day)
      .map((l) => l.field)
      .join();
  const sheets = (day) =>
    freshness({ vendors: [], pricing, today: day })
      .late.map((l) => l.id)
      .join();
  out.rebuild = vendors
    .filter((v) => key(v, built) !== key(v, today))
    .map((v) => v.slug);
  if (sheets(built) !== sheets(today)) out.rebuild.push('price lists');
}
if (process.argv.includes('--record'))
  writeFileSync(
    'data/late-answers.yaml',
    `# Answers left out of the site while they are re-checked, on the day named. Generated (scripts/freshness.mjs --record).\n${stringify({ on: today, answers: out.late.map((l) => l.id) }, { lineWidth: 0 })}`,
  );
console.log(JSON.stringify(out));
