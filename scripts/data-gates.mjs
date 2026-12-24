// npm run data-gates [today]: fail (exit 1) on a fact with no source, a date in
// the future, or a fact past the 60-day re-check line (/methodology/#last-verified).
// Runs before every build, so an overdue profile stops the deploy rather than
// going out stale. Fix by re-checking the source, or marking the fact unknown.
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { dataGateIssues } from '../src/lib/data-gates.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const today =
  process.argv[2] ??
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(
    new Date(),
  );

const yaml = (p) => parse(readFileSync(p, 'utf8'));
const vendors = readVendors();
const pricing = readdirSync('data/pricing')
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => yaml(`data/pricing/${f}`));
const dated = [
  ...yaml('data/changelog.yaml').map((e) => ({
    where: 'data/changelog.yaml',
    date: e.date,
  })),
  ...(yaml('data/changes.yaml') ?? []).map((c) => ({
    where: `data/changes.yaml ${c.id}`,
    date: c.date,
  })),
];

const issues = dataGateIssues({ vendors, pricing, dated, today });
for (const i of issues) console.error(`✗ ${i.kind}: ${i.where}: ${i.detail}`);
if (issues.length) {
  console.error(
    `\n${issues.length} data gate failure(s). Re-check the source, or mark the fact unknown; never move a date without a fresh check.`,
  );
  process.exit(1);
}
console.log(
  `✓ data gates (${today}): ${vendors.length} vendors, ${pricing.length} price sheets, ${dated.length} dated entries`,
);
