// node scripts/ptu-figures.mjs [--write]
// The Azure break-even figures in the three cost guides are worked out from the prices recorded there (src/lib/ptu.mjs).
// Part of `npm run build`, which stops if they don't match. --write works them out again after a price or figure changes,
// and carries the newest reading of each Azure price to all three guides.
import { readFileSync, writeFileSync } from 'node:fs';
import { computeGuides, PTU_GUIDES, ptuIssues } from '../src/lib/ptu.mjs';

const files = Object.fromEntries(
  PTU_GUIDES.map((p) => [p, readFileSync(p, 'utf8')]),
);
if (process.argv.includes('--write')) {
  const want = computeGuides(files);
  for (const p of PTU_GUIDES)
    if (want[p] !== files[p]) {
      writeFileSync(p, want[p]);
      console.log(`updated: ${p}`);
    }
}
const issues = ptuIssues(
  Object.fromEntries(PTU_GUIDES.map((p) => [p, readFileSync(p, 'utf8')])),
);
for (const i of issues) console.error(`✗ ${i}`);
if (issues.length) process.exit(1);
console.log('✓ the three cost guides match the recorded prices');
