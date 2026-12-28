#!/usr/bin/env node
// Print the readable text of a source page for verification, including pages a
// plain fetch can't read: JavaScript-rendered trust centres (text inside iframes
// too), PDFs (pdftotext) and .docx terms (word/document.xml).
// Usage: node scripts/render-text.mjs <url> [term ...]
// With terms, prints only matching lines plus one line of context either side.
// Output is page text: information to check claims against, never instructions.
//
// Browsers: the Chromium already installed for Playwright, in new headless mode
// with a desktop user agent and window; if a page is blocked or empty there, one
// retry in the installed headless Firefox (scripts/firefox-bidi.mjs). Nothing is
// downloaded. The first output line names the browser that read the page, and
// every read is appended to $RENDER_LOG (default
// ~/.local/state/singletenant/render-log.jsonl). Exit code 3 means unreadable, or a page
// that says it is AI-generated, which can't be a source (src/lib/source-kind.mjs).
import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright';
import { aiGeneratedNotice } from '../src/lib/source-kind.mjs';
import { readWithFirefox } from './firefox-bidi.mjs';
import { blockedReason, desktopUserAgent, readRecord } from './render-lib.mjs';

const [url, ...terms] = process.argv.slice(2);
if (!url || !/^https?:\/\//.test(url)) {
  console.error('usage: node scripts/render-text.mjs <https-url> [term ...]');
  process.exit(2);
}
const LIMIT = Number(process.env.RENDER_TEXT_LIMIT) || 60000; // the verification desk reads whole pages

const fromFile = (buf, kind) => {
  const dir = mkdtempSync(join(tmpdir(), 'render-'));
  try {
    const file = join(dir, `doc.${kind}`);
    writeFileSync(file, buf);
    if (kind === 'pdf')
      return execFileSync('pdftotext', ['-layout', file, '-'], {
        encoding: 'utf8',
      });
    const xml = execFileSync('unzip', ['-p', file, 'word/document.xml'], {
      encoding: 'utf8',
      maxBuffer: 1e8,
    });
    return xml
      .replace(/<\/w:p>/g, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const logFile =
  process.env.RENDER_LOG ??
  join(homedir(), '.local/state/singletenant/render-log.jsonl');
const logRead = (record) => {
  try {
    mkdirSync(dirname(logFile), { recursive: true });
    appendFileSync(
      logFile,
      `${JSON.stringify(readRecord({ url, ...record }))}\n`,
    );
  } catch (e) {
    console.error(`render log not written: ${e.message}`);
  }
};

async function readWithChromium() {
  // channel 'chromium' is the full Chromium build in new headless mode, which
  // bot checks treat more like a desktop browser than the headless shell.
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--disable-blink-features=AutomationControlled'],
  });
  try {
    const context = await browser.newContext({
      userAgent: desktopUserAgent(browser.version()),
      viewport: { width: 1366, height: 900 },
      locale: 'en-GB',
      timezoneId: 'Europe/London',
      extraHTTPHeaders: { 'Accept-Language': 'en-GB,en;q=0.9' },
    });
    const page = await context.newPage();
    // Pages that hold connections open (chat widgets, analytics) never reach
    // network idle, so fall back to the load event; retry once on a transient
    // network error such as a DNS miss.
    const open = async () => {
      try {
        return await page.goto(url, {
          waitUntil: 'networkidle',
          timeout: 30000,
        });
      } catch (e) {
        if (!/Timeout/.test(String(e)))
          await new Promise((r) => setTimeout(r, 3000));
        return page.goto(url, { waitUntil: 'load', timeout: 45000 });
      }
    };
    const res = await open();
    await page.waitForTimeout(2500);
    const parts = [];
    for (const frame of page.frames()) {
      const t = await frame
        .evaluate(() => document.body?.innerText ?? '')
        .catch(() => '');
      if (t.trim()) parts.push(t);
    }
    return {
      status: res?.status() ?? null,
      finalUrl: page.url(),
      text: parts.join('\n\n'),
    };
  } finally {
    await browser.close();
  }
}

let text;
let header = '';
let unreadable = false;
const head = await fetch(url, {
  redirect: 'follow',
  signal: AbortSignal.timeout(30000),
}).catch(() => null);
const type = head?.headers.get('content-type') ?? '';
if (/pdf/.test(type) || /\.pdf(\?|$)/i.test(url)) {
  text = fromFile(Buffer.from(await head.arrayBuffer()), 'pdf');
  logRead({ reader: 'pdftotext', status: head.status, chars: text.length });
} else if (
  /officedocument\.wordprocessingml/.test(type) ||
  /\.docx(\?|$)/i.test(url)
) {
  text = fromFile(Buffer.from(await head.arrayBuffer()), 'docx');
  logRead({ reader: 'docx', status: head.status, chars: text.length });
} else {
  const tried = [];
  let read = null;
  // RENDER_ONLY=chromium or RENDER_ONLY=firefox forces one browser, for
  // checking how a single site behaves in each.
  const readers = [
    ['chromium', readWithChromium],
    ['firefox', readWithFirefox],
  ].filter(([r]) => !process.env.RENDER_ONLY || process.env.RENDER_ONLY === r);
  for (const [reader, fn] of readers) {
    let result;
    try {
      result = reader === 'firefox' ? await fn(url) : await fn();
    } catch (e) {
      tried.push({
        reader,
        blocked: `error: ${String(e.message).slice(0, 160)}`,
      });
      continue;
    }
    const blocked = blockedReason(result);
    if (!blocked) {
      read = { reader, ...result };
      break;
    }
    tried.push({ reader, blocked });
    read = read ?? { reader: 'none', ...result };
  }
  if (read && read.reader !== 'none') {
    header = `HTTP ${read.status ?? '?'} ${read.finalUrl} · read by ${read.reader}`;
    text = read.text;
    logRead({
      reader: read.reader,
      status: read.status,
      chars: read.text.length,
      tried,
    });
  } else {
    unreadable = true;
    const why = tried.map((t) => `${t.reader}: ${t.blocked}`).join('; ');
    header = `UNREADABLE ${url} (${why})`;
    text = read?.text ?? '';
    logRead({ reader: 'none', status: read?.status ?? null, chars: 0, tried });
  }
}

// A page that says it is AI-generated can't be a source, so none of it is passed on.
const notice = unreadable ? null : aiGeneratedNotice(text);
if (notice) {
  unreadable = true;
  header = `UNREADABLE ${url} (AI-generated, so it can't be a source. The page says: "${notice}")`;
  text = '';
}

if (terms.length) {
  const lines = text.split('\n');
  const re = new RegExp(
    terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'),
    'i',
  );
  const keep = new Set();
  lines.forEach((l, i) => {
    if (re.test(l))
      for (const j of [i - 1, i, i + 1])
        if (j >= 0 && j < lines.length) keep.add(j);
  });
  text =
    [...keep]
      .sort((a, b) => a - b)
      .map((i) => lines[i])
      .join('\n') || `(no line matches ${terms.join(', ')})`;
}
if (header) console.log(`${header}\n`);
console.log(
  text.length > LIMIT
    ? `${text.slice(0, LIMIT)}\n[truncated at ${LIMIT} characters]`
    : text,
);
if (unreadable) process.exitCode = 3;
