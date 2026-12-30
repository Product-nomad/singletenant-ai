// Plain page reads for the dedicated-or-shared pilot, the same for the monthly re-check and the desk that settles a flag, so
// a quote one of them accepts is one the other can find.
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
      const text = pageText(await res.text());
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
