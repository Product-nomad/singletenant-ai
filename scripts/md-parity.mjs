// After the build: every markdown twin says what its HTML page says (src/lib/md-parity.mjs). Fails on any gap.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { buildDay } from '../src/lib/build-day.mjs';
import { withReports } from '../src/lib/cert-reports.mjs';
import {
  loadCompanies,
  loadReports,
  loadUnsettled,
} from '../src/lib/change-log.mjs';
import { companyFor } from '../src/lib/companies.mjs';
import { withoutLate, withoutUnsettled } from '../src/lib/late.mjs';
import {
  guideParity,
  textParity,
  vendorParity,
} from '../src/lib/md-parity.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';
import { guideSchema } from '../src/schemas/guide.mjs';

const read = (p) => readFileSync(join('dist', p), 'utf8');
const problems = [];
const check = (name, list) => {
  for (const p of list) problems.push(`${name}: ${p}`);
};
let n = 0;
for (const file of readVendors('src/content/vendors')) {
  const shown = withReports(
    withoutLate(withoutUnsettled(file, loadUnsettled()), buildDay()),
    loadReports(),
  );
  const top = shown.sovereignty.parent_jurisdiction;
  const v = { ...shown, company: companyFor(loadCompanies(), shown.slug, top) };
  check(
    `vendors/${v.slug}.md`,
    vendorParity(
      v,
      read(`vendors/${v.slug}/index.html`),
      read(`vendors/${v.slug}.md`),
    ),
  );
  n += 1;
}
for (const f of readdirSync('src/content/guides').filter((x) =>
  x.endsWith('.md'),
)) {
  const id = f.replace(/\.md$/, '');
  const data = guideSchema.parse(
    parse(
      /^---\n([\s\S]*?)\n---\n/.exec(
        readFileSync(join('src/content/guides', f), 'utf8'),
      )?.[1] ?? '',
    ),
  );
  const twin = `guides/${id}.md`;
  if (data.status !== 'published') {
    if (existsSync(join('dist', twin)))
      problems.push(`${twin}: a stub guide must not have a twin`);
    continue;
  }
  check(
    twin,
    guideParity({ data }, read(`guides/${id}/index.html`), read(twin)),
  );
  n += 1;
}
check(
  'methodology.md',
  textParity(read('methodology/index.html'), read('methodology.md')),
);
n += 1;
// Every alternate link points at a twin that exists.
for (const page of ['vendors', 'guides']) {
  for (const d of readdirSync(join('dist', page), {
    withFileTypes: true,
  }).filter((x) => x.isDirectory())) {
    const html = read(`${page}/${d.name}/index.html`);
    const alt =
      /<link rel="alternate" type="text\/markdown" href="([^"]+)"/.exec(
        html,
      )?.[1];
    if (alt && !existsSync(join('dist', alt)))
      problems.push(`${page}/${d.name}/: alternate ${alt} is missing`);
  }
}
if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`md-parity: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`md-parity: ${n} twins match their pages`);
