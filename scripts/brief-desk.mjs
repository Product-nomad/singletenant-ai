#!/usr/bin/env node
// Brief desk (spec 3.3): writes src/content/briefs/<yyyy-ww>.md for the ISO
// week holding <today>, covering everything since the last brief, from
// data/changelog.yaml and docs/CANDIDATES.md. Scripted, no model: every line
// comes from already-sourced data. Fewer than 3 items: nothing is written and
// the items carry into the next brief (Simon, 19 Dec 2026). An existing brief
// for the week is left alone.
// Usage: node scripts/brief-desk.mjs <YYYY-MM-DD>   prints a JSON result line
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { composeBrief, planBrief } from '../src/lib/brief.mjs';

// The first brief covers the week the desk was built (Exoscale, Infercom, Nscale).
const FLOOR = '2026-12-14';
const DIR = 'src/content/briefs';

const today = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(today ?? '')) {
  console.error('usage: brief-desk.mjs <YYYY-MM-DD>');
  process.exit(2);
}
const briefs = existsSync(DIR)
  ? readdirSync(DIR)
      .filter((f) => /^\d{4}-\d{2}\.md$/.test(f))
      .map((f) =>
        parse(
          readFileSync(`${DIR}/${f}`, 'utf8').match(/^---\n([\s\S]*?)\n---/)[1],
        ),
      )
  : [];
const plan = planBrief({
  today,
  briefs,
  entries: parse(readFileSync('data/changelog.yaml', 'utf8')),
  candidatesMd: readFileSync('docs/CANDIDATES.md', 'utf8'),
  floor: FLOOR,
});
const path = `${DIR}/${plan.week}.md`;
const result = {
  week: plan.week,
  path,
  items: plan.items ?? 0,
  start: plan.start,
  end: plan.end,
};
if (!plan.publish) {
  console.log(
    JSON.stringify({ ...result, written: false, reason: plan.reason }),
  );
  process.exit(0);
}
const vendors = new Map(
  readdirSync('src/content/vendors')
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => parse(readFileSync(`src/content/vendors/${f}`, 'utf8')))
    .map((v) => [v.slug, v.short_name ?? v.name]),
);
writeFileSync(
  path,
  composeBrief({ ...plan, today, vendors, vendorCount: vendors.size }),
);
console.log(
  JSON.stringify({
    ...result,
    written: true,
    entries: plan.entries.length,
    decided: plan.decided.length,
  }),
);
