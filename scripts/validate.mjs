// npm run validate: schema check for every vendor YAML plus the public
// changelog, without a full Astro build (SPEC §5, piece 6a; changelog at
// piece 7). The Zod schemas in src/schemas/ are the single source of truth;
// this script only loads and applies them. Also enforces the house style
// rule that copy we own carries no em dashes (U+2014) anywhere under src/.
// Used as the merge gate for vendor research (pieces 6a–6k).
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { parse } from 'yaml';
import { DEPLOYMENT_LABELS } from '../src/lib/labels.mjs';
import { loadRetired, retiredProblems } from '../src/lib/retired.mjs';
import { changelogSchema } from '../src/schemas/changelog.mjs';
import { vendorSchema } from '../src/schemas/vendor.mjs';

const dir = new URL('../src/content/vendors/', import.meta.url).pathname;
const files = readdirSync(dir).filter((f) => f.endsWith('.yaml'));
const slugs = new Set();

let failed = 0;
for (const file of files) {
  const raw = parse(readFileSync(join(dir, file), 'utf8'));
  const result = vendorSchema.safeParse(raw);
  if (result.success) {
    const slug = basename(file, '.yaml');
    if (result.data.slug !== slug) {
      failed++;
      console.error(`✗ ${file}: slug '${result.data.slug}' ≠ filename`);
      continue;
    }
    slugs.add(slug);
    const unknown = result.data.deployment_models.filter(
      (t) => !DEPLOYMENT_LABELS[t],
    );
    if (unknown.length) {
      failed++;
      console.error(
        `✗ ${file}: deployment_models "${unknown.join('", "')}" not in the list. Use the closest of: ${Object.keys(DEPLOYMENT_LABELS).join(', ')}`,
      );
      continue;
    }
    console.log(`✓ ${file}`);
  } else {
    failed++;
    console.error(`✗ ${file}`);
    for (const issue of result.error.issues) {
      console.error(`    ${issue.path.join('.')}: ${issue.message}`);
    }
  }
}

console.log(`\n${files.length - failed}/${files.length} vendor files valid`);

// data/changelog.yaml — schema, newest-first order, and every referenced
// vendor slug must have a vendor file or be in data/retired-vendors.yaml.
const changelogFile = new URL('../data/changelog.yaml', import.meta.url)
  .pathname;
const changelogResult = changelogSchema.safeParse(
  parse(readFileSync(changelogFile, 'utf8')),
);
const retired = loadRetired();
const retiredSlugs = new Set(retired.map((r) => r.slug));
if (changelogResult.success) {
  const unknown = changelogResult.data
    .flatMap((e) => e.vendors)
    .filter((slug) => !slugs.has(slug) && !retiredSlugs.has(slug));
  const problems = retiredProblems(retired, slugs, changelogResult.data);
  if (problems.length > 0) {
    failed++;
    for (const p of problems) console.error(`✗ retired-vendors.yaml: ${p}`);
  }
  if (unknown.length > 0) {
    failed++;
    console.error(
      `✗ changelog.yaml: unknown vendor slug(s): ${[...new Set(unknown)].join(', ')}`,
    );
  } else {
    console.log(`✓ changelog.yaml (${changelogResult.data.length} entries)`);
  }
} else {
  failed++;
  console.error('✗ changelog.yaml');
  for (const issue of changelogResult.error.issues) {
    console.error(`    ${issue.path.join('.')}: ${issue.message}`);
  }
}

// House style: no em dashes (U+2014) anywhere in src/. Applies to rendered
// copy and to comments alike, so the rule stays simple and can't regress.
const EM_DASH = '—';
const srcDir = new URL('../src/', import.meta.url).pathname;

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walk(full));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

const emDashHits = [];
for (const file of walk(srcDir)) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (line.includes(EM_DASH)) {
      emDashHits.push(`${relative(srcDir, file)}:${i + 1}`);
    }
  });
}

if (emDashHits.length > 0) {
  failed++;
  console.error(
    '✗ em dash (U+2014) found in src/; rewrite with a comma, colon, or full stop:',
  );
  for (const hit of emDashHits) console.error(`    src/${hit}`);
} else {
  console.log('✓ no em dashes in src/');
}

if (failed > 0) process.exit(1);
