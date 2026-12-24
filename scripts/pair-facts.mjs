// node scripts/pair-facts.mjs [--write <file>...]
// Without --write: lists written comparisons that today's vendor data contradicts (exit 0; the page hides them itself).
// With --write: records today's facts in the named src/content/pairs files, after their text has been brought up to date.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse, stringify } from 'yaml';
import { pairFacts, staleFacts } from '../src/lib/pair-facts.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const DIR = 'src/content/pairs';
const vendors = readVendors();
const [flag, ...named] = process.argv.slice(2);
const read = (path) => {
  const text = readFileSync(path, 'utf8');
  const [, front, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  return { front, body, data: parse(front) };
};

if (flag === '--write') {
  for (const path of named) {
    if (!/^src\/content\/pairs\/[a-z0-9-]+\.md$/.test(path))
      throw new Error(`not a comparison file: ${path}`);
    const { front, body, data } = read(path);
    const facts = Object.fromEntries(
      data.pair.split('-vs-').map((slug) => {
        const v = vendors.find((x) => x.slug === slug);
        if (!v) throw new Error(`${slug} is not in the vendor data`);
        return [slug, pairFacts(v)];
      }),
    );
    // Only the facts block changes, so the rest of the file keeps its formatting.
    const rest = front
      .replace(/\n?^facts:\n(?:[ \t]+.*(?:\n|$))*/m, '\n')
      .trimEnd();
    writeFileSync(
      path,
      `---\n${rest}\n${stringify({ facts }).trimEnd()}\n---\n${body}`,
    );
    console.log(`recorded: ${path}`);
  }
} else {
  let stale = 0;
  for (const f of readdirSync(DIR)
    .filter((x) => x.endsWith('.md'))
    .sort()) {
    const issues = staleFacts(read(`${DIR}/${f}`).data, vendors);
    if (issues.length) stale++;
    for (const i of issues) console.log(`${DIR}/${f}: ${i}`);
  }
  console.log(`${stale} written comparison(s) out of date with the data`);
}
