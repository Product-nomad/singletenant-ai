// node scripts/archive-sources.mjs [max=40]: save an Internet Archive copy of
// evidence pages that have none, or were re-read after their copy, and record
// it in data/archive.yaml (url -> { snapshot, archived }). Uses an existing
// capture within 7 days of the check when there is one, else asks Save Page
// Now. Never fails the run: a page that can't be saved is retried next time.
// Runs weekly in GitHub Actions (.github/workflows/archive.yml); archive.org
// refuses TLS from the Minisforum's address.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse, stringify } from 'yaml';
import {
  evidenceUrls,
  needsArchive,
  snapshotDate,
} from '../src/lib/archive.mjs';
import { loadSharedParts, views } from '../src/lib/shared-parts.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const FILE = 'data/archive.yaml';
const max = Number(process.argv[2] ?? 40);
const UA =
  'singletenant.ai evidence archiver (+https://singletenant.ai/methodology/#last-verified)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DAY = 86_400_000;

const archive = existsSync(FILE)
  ? (parse(readFileSync(FILE, 'utf8')) ?? {})
  : {};
const pricing = readdirSync('data/pricing')
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => parse(readFileSync(`data/pricing/${f}`, 'utf8')));
const pilots = [...loadSharedParts().values()].map((d) => ({
  checked: d.checked,
  sources: views(d).flatMap((v) => v.parts.flatMap((p) => p.sources)),
}));
const todo = needsArchive(
  evidenceUrls(readVendors(), [...pricing, ...pilots]),
  archive,
).slice(0, max);

async function existing(url, date) {
  const ts = date.replaceAll('-', '');
  const res = await fetch(
    `https://archive.org/wayback/available?url=${encodeURIComponent(url)}&timestamp=${ts}`,
    { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30_000) },
  );
  const snap = (await res.json())?.archived_snapshots?.closest;
  if (!snap?.available || snap.status !== '200') return null;
  const at = snapshotDate(snap.url);
  return at && at >= date && Date.parse(at) - Date.parse(date) <= 7 * DAY
    ? snap.url.replace(/^http:/, 'https:')
    : null;
}

async function save(url) {
  const res = await fetch(`https://web.archive.org/save/${url}`, {
    headers: { 'User-Agent': UA },
    redirect: 'follow',
    signal: AbortSignal.timeout(120_000),
  });
  const loc = res.headers.get('content-location');
  const snap = loc ? `https://web.archive.org${loc}` : res.url;
  return res.ok && snapshotDate(snap) ? snap : null;
}

let saved = 0;
let failed = 0;
for (const { url, date } of todo) {
  try {
    const snap = (await existing(url, date)) ?? (await save(url));
    if (snap) {
      archive[url] = { snapshot: snap, archived: snapshotDate(snap) };
      saved++;
      console.log(`✓ ${url} -> ${snap}`);
    } else {
      failed++;
      console.log(`· ${url}: not saved (will retry)`);
    }
  } catch (e) {
    failed++;
    console.log(`· ${url}: ${e.message} (will retry)`);
  }
  await sleep(8_000);
}

const sorted = Object.fromEntries(
  Object.entries(archive).sort(([a], [b]) => a.localeCompare(b)),
);
writeFileSync(
  FILE,
  `# Internet Archive copies of evidence pages (scripts/archive-sources.mjs). Generated; don't edit.\n${stringify(sorted, { lineWidth: 0 })}`,
);
console.log(
  `archived ${saved}, not saved ${failed}, ${Object.keys(sorted).length} pages on record`,
);
