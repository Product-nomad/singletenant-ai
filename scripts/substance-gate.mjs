// npm run substance-gate -- [--retrofit] [<base-ref> | --all | <file>...]
// --retrofit: existing pages brought up to the rules skip the new-piece bars (5 sources, something new).
// Against a base ref, a page that was already published there is held to that bar and everything else to the full
// one, stubs and drafts being published included (Simon, 20 Dec 2026; docs/DECISIONS.md).
// Spec 5.1. Checks every article and guide changed since <base-ref> (default
// origin/main), or all of them, or the files named, plus written comparisons. Stub guides and draft
// articles are skipped. Exits 1 if any checked file fails. Used by CI on PRs.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { staleFacts } from '../src/lib/pair-facts.mjs';
import { PTU_GUIDES, ptuIssues } from '../src/lib/ptu.mjs';
import {
  checkArticle,
  existingPages,
  isPublished,
} from '../src/lib/substance-gate.mjs';

const PAIRS = 'src/content/pairs';
const DIRS = ['src/content/articles', 'src/content/guides', PAIRS];
const isContent = (p) =>
  DIRS.some((d) => p.startsWith(`${d}/`)) && /\.mdx?$/.test(p);

const retrofit = process.argv.includes('--retrofit');
const args = process.argv.slice(2).filter((a) => a !== '--retrofit');
let files;
let existing = new Set();
if (args[0] === '--all') {
  files = DIRS.flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`)).filter(
    isContent,
  );
} else if (args.length && args.every((a) => /\.mdx?$/.test(a))) {
  files = args;
} else {
  const base = args[0] || 'origin/main';
  const git = (...a) =>
    execFileSync('git', a, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  const from = git('merge-base', base, 'HEAD').trim();
  files = git('diff', '--name-only', from, 'HEAD', '--', ...DIRS)
    .split('\n')
    .filter((p) => isContent(p) && existsSync(p));
  const before = new Set(
    git('ls-tree', '-r', '--name-only', from, '--', ...DIRS).split('\n'),
  );
  existing = existingPages(files, before, (p) => git('show', `${from}:${p}`));
}

const vendors = readdirSync('src/content/vendors')
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => parse(readFileSync(`src/content/vendors/${f}`, 'utf8')));

// The three cost guides hold figures worked out from their recorded prices (src/lib/ptu.mjs); they are checked together.
const ptu = PTU_GUIDES.every((p) => existsSync(p))
  ? ptuIssues(
      Object.fromEntries(PTU_GUIDES.map((p) => [p, readFileSync(p, 'utf8')])),
    )
  : ['one of the three cost guides is missing (src/lib/ptu.mjs)'];

let checked = 0;
let failed = 0;
for (const path of files) {
  const text = readFileSync(path, 'utf8');
  if (!isPublished(text)) {
    console.log(`- ${path}: skipped (stub or draft)`);
    continue;
  }
  checked++;
  // A comparison sits on top of the site's own data, so it is held to the
  // existing-page bar, and its text must match that data.
  const pair = path.startsWith(`${PAIRS}/`);
  const r = checkArticle(text, vendors, {
    retrofit: retrofit || pair || existing.has(path),
    pair,
    computed: PTU_GUIDES.includes(path),
  });
  if (PTU_GUIDES.includes(path) && ptu.length) {
    r.failures.push(...ptu);
    r.ok = false;
  }
  if (pair) {
    const front = parse(text.match(/^---\n([\s\S]*?)\n---/)[1]);
    for (const i of staleFacts(front, vendors))
      r.failures.push(
        `out of date with our data: ${i}. Correct the text, then run: node scripts/pair-facts.mjs --write ${path}`,
      );
    r.ok = r.failures.length === 0;
  }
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
