// Plain page reads for the dedicated-or-shared pilot, the same for the monthly re-check and the desk that settles a flag, so
// a quote one of them accepts is one the other can find.
import { execFileSync } from 'node:child_process';
import { pageText } from '../src/lib/shared-parts-check.mjs';
import { blockedReason } from './render-lib.mjs';

// One site at a time, sites side by side: some refuse quick repeats.
export async function readPages(urls) {
  const out = new Map();
  const bySite = Map.groupBy(urls, (u) => new URL(u).hostname);
  await Promise.all(
    [...bySite.values()].map(async (list) => {
      for (const u of list) {
        out.set(u, await readPage(u));
        await sleep(700);
      }
    }),
  );
  return out;
}

async function readPage(url) {
  let why = '';
  for (let i = 0; i < 4; i++) {
    if (i) await sleep(4000 * i);
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(20_000),
      });
      if (res.status === 404 || res.status === 410)
        return { state: 'missing', why: `HTTP ${res.status}` };
      const body = Buffer.from(await res.arrayBuffer());
      const text =
        body.subarray(0, 5).toString('latin1') === '%PDF-'
          ? pdfText(body)
          : pageText(body.toString('utf8'));
      why =
        blockedReason({ status: res.status, text }) ??
        (res.ok ? '' : `HTTP ${res.status}`);
      if (!why) return { state: 'ok', text };
    } catch (e) {
      why = String(e?.message ?? e);
    }
  }
  return { state: 'unread', why };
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
