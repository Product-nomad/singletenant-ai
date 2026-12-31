// npm run data-gates [today]: fail (exit 1) on a fact with no source or a date in the future, or when so many answers are late
// that the daily check must be broken (src/lib/late.mjs). A few late answers don't stop anything: they are taken off their
// pages until they are checked. Runs before every build.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { buildDay } from '../src/lib/build-day.mjs';
import { dataGateIssues } from '../src/lib/data-gates.mjs';
import { lateState } from '../src/lib/late.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const today = process.argv[2] ?? buildDay();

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

// How many were late before this change: the commit it is built on. A shallow checkout fetches that one commit; if it can't be
// read, the change counts as not helping, so the site stays blocked.
function lateBefore() {
  const git = (...a) =>
    execFileSync('git', a, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 60_000,
    });
  const files = (dir) =>
    git('ls-tree', '--name-only', 'HEAD^', `${dir}/`)
      .split('\n')
      .filter((f) => f.endsWith('.yaml'))
      .map((f) => parse(git('show', `HEAD^:${f}`)));
  try {
    try {
      git('rev-parse', '--verify', 'HEAD^');
    } catch {
      git('fetch', '--quiet', '--deepen=1', 'origin');
    }
    return lateState({
      vendors: files('src/content/vendors'),
      pricing: files('data/pricing'),
      today,
    }).late.length;
  } catch {
    return null;
  }
}

const state = lateState({ vendors, pricing, today });
const issues = dataGateIssues({
  vendors,
  pricing,
  dated,
  today,
  lateBefore: state.broken ? lateBefore() : null,
});
for (const i of issues) console.error(`✗ ${i.kind}: ${i.where}: ${i.detail}`);
if (issues.length) {
  console.error(
    `\n${issues.length} data gate failure(s). Re-check the source, or mark the fact unknown; never move a date without a fresh check.`,
  );
  process.exit(1);
}
console.log(
  `✓ data gates (${today}): ${vendors.length} vendors, ${pricing.length} price sheets, ${dated.length} dated entries; ${state.late.length} of ${state.total} answers being re-checked (the site stops at more than ${state.limit})`,
);
