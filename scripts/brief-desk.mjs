#!/usr/bin/env node
// Brief desk (spec 3.3): writes src/content/briefs/<yyyy-ww>.md for the ISO
// week holding <today>, from data/changelog.yaml and docs/CANDIDATES.md.
// Scripted, no model: every line comes from already-sourced data. Idempotent:
// an existing brief for the week is left alone.
// Usage: node scripts/brief-desk.mjs <YYYY-MM-DD>   prints a JSON result line
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import {
  composeBrief,
  decidedInWeek,
  isoWeek,
  weekEntries,
} from '../src/lib/brief.mjs';

const today = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(today ?? '')) {
  console.error('usage: brief-desk.mjs <YYYY-MM-DD>');
  process.exit(2);
}
const week = isoWeek(today);
const path = `src/content/briefs/${week}.md`;
if (existsSync(path)) {
  console.log(JSON.stringify({ week, path, written: false, reason: 'exists' }));
  process.exit(0);
}

const vendors = new Map(
  readdirSync('src/content/vendors')
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => parse(readFileSync(`src/content/vendors/${f}`, 'utf8')))
    .map((v) => [v.slug, v.short_name ?? v.name]),
);
const entries = weekEntries(
  parse(readFileSync('data/changelog.yaml', 'utf8')),
  week,
);
const decided = decidedInWeek(readFileSync('docs/CANDIDATES.md', 'utf8'), week);

writeFileSync(
  path,
  composeBrief({
    week,
    today,
    entries,
    decided,
    vendors,
    vendorCount: vendors.size,
  }),
);
console.log(
  JSON.stringify({
    week,
    path,
    written: true,
    entries: entries.length,
    decided: decided.length,
  }),
);
