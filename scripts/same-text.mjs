// npm run same-text   After a build, before every publish: each page is read twice, as an AI tool or search engine reads it (the
// HTML as sent) and as a visitor sees it (a real browser, on a wide screen and a phone, with every panel open and every table
// column shown). Any difference not allowed by name in src/lib/same-text.mjs stops the publish. Then one page of each kind is
// opened on the first day the daily update is overdue, when the notice must be there.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { LATE_NOTICE } from '../src/lib/late.mjs';
import {
  differences,
  figuresNotShown,
  missingFromTwin,
  statements,
  twinDifferences,
} from '../src/lib/same-text.mjs';
import { openChromium } from './chromium.mjs';
import { htmlWords, shownWords } from './same-text-read.mjs';

const DIST = process.argv[2] ?? 'dist';
const AT_ONCE = 6;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(DIST, path.endsWith('/') ? `${path}index.html` : path);
  if (!existsSync(file)) return res.writeHead(404).end();
  res
    .writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'text/plain' })
    .end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

const paths = readdirSync(DIST, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith('.html'))
  .map((f) => `/${f.replace(/(^|\/)index\.html$/, '$1')}`)
  .sort();
// /vendors/x/ and /vendors/y/ are one kind of page, /vendors/ is another.
const kind = (p) => p.replace(/^(\/[^/]+\/)[^/]+\/$/, '$1*/');

const browser = await openChromium();
const sizes = [
  { width: 1280, height: 900 },
  { width: 390, height: 844 },
];
const problems = [];
const screens = await Promise.all(
  sizes.map((viewport) => browser.newContext({ viewport })),
);

async function one(path) {
  const file = join(DIST, path.endsWith('/') ? `${path}index.html` : path);
  const html = readFileSync(file, 'utf8');
  const seen = [];
  let read;
  for (const context of screens) {
    const page = await context.newPage();
    await page.goto(base + path, { waitUntil: 'load' });
    seen.push(await page.evaluate(shownWords));
    read ??= await page.evaluate(htmlWords, html);
    await page.close();
  }
  problems.push(...differences(path, read.words, seen));
  const all = seen
    .flat()
    .map((w) => w.text)
    .join(' ');
  const head = [
    ...read.head,
    ...read.data.flatMap((d) => statements(JSON.parse(d))),
  ];
  problems.push(...figuresNotShown(path, head, all));
  const twin = read.twin && join(DIST, read.twin);
  if (twin) {
    const md = readFileSync(twin, 'utf8');
    problems.push(...missingFromTwin(read.twin, md, read.blocks));
    // Vendor twins are tables of facts, compared answer by answer in md-parity.mjs.
    if (!path.startsWith('/vendors/'))
      problems.push(...twinDifferences(read.twin, md, all));
  }
}

/** On the day the update is overdue: on the screen, and still not in the HTML. */
async function late(path) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const html = readFileSync(join(DIST, path, 'index.html'), 'utf8');
  const day = /data-late-bar="(\d{4}-\d{2}-\d{2})"/.exec(html)?.[1];
  if (!day) problems.push(`${path}: no day for the overdue notice`);
  else {
    await page.clock.setFixedTime(new Date(`${day}T12:00:00Z`));
    await page.goto(base + path, { waitUntil: 'load' });
    if (!(await page.getByText(LATE_NOTICE).isVisible()))
      problems.push(`${path}: overdue on ${day}, and the page doesn't say so`);
  }
  await context.close();
}

const queue = (jobs, run) =>
  Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let p = jobs.shift(); p; p = jobs.shift()) await run(p);
    }),
  );
const total = paths.length;
const kinds = [...new Map(paths.map((p) => [kind(p), p])).values()].filter(
  (p) => p.endsWith('/'),
);
const nKinds = kinds.length;
await queue([...paths], one);
await queue(kinds, late);
await browser.close();
server.close();
for (const p of problems.slice(0, 60)) console.log(`✗ ${p}`);
console.log(
  `same-text: ${total} pages read both ways, ${nKinds} kinds of page on an overdue day, ${problems.length} difference(s)`,
);
process.exit(problems.length || !total ? 1 : 0);
