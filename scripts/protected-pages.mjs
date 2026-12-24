#!/usr/bin/env node
// Print the protected content files as JSON: {"complete": true|false, "files": [...]}.
// Usage: node scripts/protected-pages.mjs [homepage.html]   (default: fetch https://singletenant.ai/)
// complete is false when the homepage couldn't be read; the retrofit desk then treats every page as protected.
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { contentFile, protectedPages } from '../src/lib/protected.mjs';

const explicit = parse(readFileSync('data/protected-pages.yaml', 'utf8')) ?? [];
let html = '';
let complete = true;
try {
  html = process.argv[2]
    ? readFileSync(process.argv[2], 'utf8')
    : await (
        await fetch('https://singletenant.ai/', {
          signal: AbortSignal.timeout(20000),
        })
      ).text();
  if (!/<nav\b/.test(html)) complete = false;
} catch {
  complete = false;
}
const files = protectedPages(explicit, html).map((p) => contentFile(p));
console.log(JSON.stringify({ complete, files }));
