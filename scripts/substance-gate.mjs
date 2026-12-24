// npm run substance-gate -- [--retrofit] [<base-ref> | --all | <file>...]
// --retrofit: existing pages brought up to the rules skip the new-piece bars (5 sources, something new).
// Spec 5.1. Checks every article and guide changed since <base-ref> (default
// origin/main), or all of them, or the files named. Stub guides and draft
// articles are skipped. Exits 1 if any checked file fails. Used by CI on PRs.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { checkArticle } from '../src/lib/substance-gate.mjs';

const DIRS = ['src/content/articles', 'src/content/guides'];
const isContent = (p) =>
  DIRS.some((d) => p.startsWith(`${d}/`)) && /\.mdx?$/.test(p);

const retrofit = process.argv.includes('--retrofit');
const args = process.argv.slice(2).filter((a) => a !== '--retrofit');
let files;
if (args[0] === '--all') {
  files = DIRS.flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`)).filter(
    isContent,
  );
} else if (args.length && args.every((a) => /\.mdx?$/.test(a))) {
  files = args;
} else {
  const base = args[0] || 'origin/main';
  files = execFileSync(
    'git',
    ['diff', '--name-only', `${base}...HEAD`, '--', ...DIRS],
    { encoding: 'utf8' },
  )
    .split('\n')
    .filter((p) => isContent(p) && existsSync(p));
}

const vendors = readdirSync('src/content/vendors')
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => parse(readFileSync(`src/content/vendors/${f}`, 'utf8')));

let checked = 0;
let failed = 0;
for (const path of files) {
  const text = readFileSync(path, 'utf8');
  const front = parse(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '') ?? {};
  if (front.status === 'stub' || front.draft === true) {
    console.log(
      `- ${path}: skipped (${front.status === 'stub' ? 'stub' : 'draft'})`,
    );
    continue;
  }
  checked++;
  const r = checkArticle(text, vendors, { retrofit });
  const counts = `${r.primary.length} primary sources, ${r.readings} "our reading", ${r.datedFacts.length} dated fact(s)${r.datedFacts.length ? ` (${r.datedFacts.join(', ')})` : ''}`;
  if (r.ok) {
    console.log(`✓ ${path}: ${counts}`);
  } else {
    failed++;
    console.error(`✗ ${path}: ${counts}`);
    for (const f of r.failures) console.error(`    ${f}`);
  }
}
console.log(`${checked} article(s) and guide(s) checked, ${failed} failing`);
process.exit(failed ? 1 : 0);
