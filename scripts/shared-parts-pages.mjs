// Page reads for the dedicated-or-shared pilot, the same for the monthly re-check and the desk that settles a flag, so a
// quote one of them accepts is one the other can find. Read in a browser with every closed panel and tab opened
// (scripts/open-page.mjs): "Not stated" is only true of a page that was read in full. No fallback to a plain download: a
// page the browser couldn't open is "unread", which confirms nothing and clears nothing.
import { execFileSync } from 'node:child_process';
import { pageText, tidy } from '../src/lib/shared-parts-check.mjs';
import { openChromium, readWithChromium } from './chromium.mjs';
import { HIDDEN, OPENED } from './open-page.mjs';
import { blockedReason } from './render-lib.mjs';

// Two pages of one site at a time at most, sites side by side: some refuse quick repeats.
export async function readPages(urls) {
  const out = new Map();
  const bySite = Map.groupBy(urls, (u) => new URL(u).hostname);
  const sites = [...bySite.values()]
    .flatMap((list) => [
      list.filter((_, i) => i % 2 === 0),
      list.filter((_, i) => i % 2),
    ])
    .sort((a, b) => b.length - a.length);
  // One browser for all, and a new one if it dies: a crash must not leave every later page unread.
  let current = openChromium();
  const browser = async () => {
    const mine = current;
    if ((await mine).isConnected()) return mine;
    if (current === mine) current = openChromium();
    return current;
  };
  try {
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        for (let list = sites.shift(); list; list = sites.shift())
          for (const u of list) {
            const start = Date.now();
            const page = await readPage(u, browser);
            out.set(u, page);
            console.error(
              `${page.state} ${Math.round((Date.now() - start) / 1000)}s ${u}`,
            );
            await sleep(700);
          }
      }),
    );
  } finally {
    // A browser that crashed may never answer.
    await Promise.race([(await current).close(), sleep(10_000)]);
  }
  return out;
}

async function readPage(url, browser) {
  let why = '';
  for (let i = 0; i < 3; i++) {
    if (i) await sleep(5000 * i);
    try {
      const pdf = await readPdf(url);
      const { status, finalUrl, visible, text, partial } =
        pdf ?? (await readWithChromium(url, await browser()));
      if (status === 404 || status === 410)
        return { state: 'missing', why: `HTTP ${status}` };
      why =
        blockedReason({ status, text: visible }) ??
        (status >= 400 ? `HTTP ${status}` : partial ? 'not read in full' : '');
      if (!why)
        return {
          state: 'ok',
          text: tidy(withoutMarks(text)),
          ...(finalUrl !== url ? { finalUrl } : {}),
        };
      if (partial) break; // it would hang again
    } catch (e) {
      why = String(e?.message ?? e).split('\n')[0];
    }
  }
  return { state: 'unread', why };
}
// The reader's own headings aren't the page's words.
const withoutMarks = (text) =>
  text
    .split('\n')
    .filter((l) => !l.startsWith(OPENED) && l !== HIDDEN)
    .join('\n');

async function readPdf(url) {
  if (!/\.pdf(\?|$)/i.test(url)) {
    const head = await fetch(url, {
      method: 'HEAD',
      signal: AbortSignal.timeout(20_000),
    }).catch(() => null);
    if (!/pdf/.test(head?.headers.get('content-type') ?? '')) return null;
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  const body = Buffer.from(await res.arrayBuffer());
  if (body.subarray(0, 5).toString('latin1') !== '%PDF-') return null;
  const text = pdfText(body);
  return { status: res.status, finalUrl: res.url, visible: text, text };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// A contract is often a PDF. Its lines are joined into paragraphs, so a sentence over two lines is still one sentence.
export const joinLines = (t) =>
  pageText(
    t
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/\r/g, '')
      .replace(/([^\n])\n[ \t]*(?=[^\s])/g, '$1 '),
  );
function pdfText(body) {
  return joinLines(
    execFileSync('pdftotext', ['-layout', '-', '-'], {
      input: body,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    }),
  );
}
