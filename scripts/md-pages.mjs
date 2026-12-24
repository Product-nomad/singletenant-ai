// After `astro build`: markdown twins of hand-written pages (methodology), converted from the built HTML so they
// say exactly what the page says. An unsupported tag fails the build (src/lib/markdown.mjs htmlToMarkdown).
import { readFileSync, writeFileSync } from 'node:fs';
import { pageMarkdown } from '../src/lib/markdown.mjs';

const PAGES = ['/methodology/'];
for (const path of PAGES) {
  const html = readFileSync(`dist${path}index.html`, 'utf8');
  writeFileSync(`dist${path.slice(0, -1)}.md`, pageMarkdown(html, path));
  console.log(`md-pages: dist${path.slice(0, -1)}.md`);
}
