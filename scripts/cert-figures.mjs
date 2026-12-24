// Part of `npm run build`: the certification article's figures are recomputed from the vendor data, and the build stops
// if they differ (src/lib/cert-scope.mjs). Whoever changes a certification or its scope updates the article with it.
import { existsSync, readFileSync } from 'node:fs';
import { ARTICLE, certFigureIssues } from '../src/lib/cert-scope.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

if (!existsSync(ARTICLE)) {
  console.error(`✗ ${ARTICLE} is missing`);
  process.exit(1);
}
const issues = certFigureIssues(readFileSync(ARTICLE, 'utf8'), readVendors());
for (const i of issues) console.error(`✗ ${ARTICLE}: ${i}`);
if (issues.length) {
  console.error(
    '\nThe certification article no longer matches the vendor data. Update the lines above in the same change, and `updated` in its frontmatter.',
  );
  process.exit(1);
}
console.log('✓ certification article matches the vendor data');
