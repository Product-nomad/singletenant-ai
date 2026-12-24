// gh pr list --state merged --json mergedAt,labels | node scripts/volume.mjs <desk> <YYYY-MM-DD>
// Prints the desk's merges this ISO week against its limit (spec 5.2) as JSON.
import { readFileSync } from 'node:fs';
import { volume } from '../src/lib/volume.mjs';

const [desk, today] = process.argv.slice(2);
if (!desk || !/^\d{4}-\d{2}-\d{2}$/.test(today ?? '')) {
  console.error(
    'usage: volume.mjs <article|brief|vendor|review> <YYYY-MM-DD> < merged-prs.json',
  );
  process.exit(2);
}
console.log(
  JSON.stringify(volume(JSON.parse(readFileSync(0, 'utf8')), desk, today)),
);
