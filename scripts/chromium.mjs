// Reads a page in the Chromium installed for Playwright, in new headless mode, which bot checks treat more like a desktop
// browser than the headless shell. Everything a visitor could open is opened (scripts/open-page.mjs). Used by
// scripts/render-text.mjs and scripts/shared-parts-pages.mjs. Nothing is downloaded.
import { chromium } from 'playwright';
import { readAllIn, readAllUnclicked } from './open-page.mjs';
import { desktopUserAgent } from './render-lib.mjs';

const READ_LIMIT = 45_000; // the page's own limit on clicking is 30 seconds
const within = (promise, ms) => {
  let timer;
  const late = new Promise((r) => {
    timer = setTimeout(r, ms, null);
  });
  return Promise.race([promise.catch(() => null), late]).finally(() =>
    clearTimeout(timer),
  );
};

// A click can send a page's own script into an endless loop (Microsoft's "Expand table", 30 Dec 2026), which would hang us
// and in the end take the browser down. Stop the script, then read everything in the page without clicking.
async function readFrame(frame, cdp, limit) {
  const all = await within(frame.evaluate(...readAllIn), limit);
  if (all) return all;
  await within(cdp.send('Runtime.terminateExecution'), 5000);
  const unclicked = await within(frame.evaluate(...readAllUnclicked), 20000);
  return unclicked && { ...unclicked, partial: true };
}

export const openChromium = () =>
  chromium.launch({
    channel: process.env.RENDER_CHANNEL ?? 'chromium',
    args: ['--disable-blink-features=AutomationControlled'],
  });

/** @param {string} url @param {import('playwright').Browser} [shared] a browser to reuse; the caller closes it */
export async function readWithChromium(url, shared, limit = READ_LIMIT) {
  const browser = shared ?? (await openChromium());
  let context;
  try {
    context = await browser.newContext({
      userAgent: desktopUserAgent(browser.version()),
      viewport: { width: 1366, height: 900 },
      locale: 'en-GB',
      timezoneId: 'Europe/London',
      extraHTTPHeaders: { 'Accept-Language': 'en-GB,en;q=0.9' },
    });
    const page = await context.newPage();
    // Read once the text is there. Some pages never go quiet (chat widgets, analytics) or never finish loading (video), so
    // those waits have a limit and no page is given up for them. One retry on a network error such as a DNS miss.
    const open = async () => {
      const go = () =>
        page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 });
      // If the page is there but a slow script holds up the rest (databricks.com), read what has come.
      const res = await go().catch(async (e) => {
        if (/Timeout/.test(e.message) && page.url() !== 'about:blank')
          return null;
        await new Promise((r) => setTimeout(r, 3000));
        return go();
      });
      await page
        .waitForLoadState('networkidle', { timeout: 8000 })
        .catch(() => {});
      return res;
    };
    // A page can move the visitor on by itself after it loads (meta refresh, script): read where they end up.
    let status = null;
    page.on('response', (r) => {
      if (r.request().isNavigationRequest() && r.frame() === page.mainFrame())
        status = r.status();
    });
    const res = await open();
    status ??= res?.status() ?? null;
    let at;
    for (let i = 0; i < 5 && at !== page.url(); i++) {
      at = page.url();
      await page.waitForTimeout(2500);
    }
    const finalUrl = page.url();
    const parts = [];
    const cdp = await context.newCDPSession(page); // before anything can hang: a page that has can't be attached to
    for (const frame of page.frames()) {
      const got = await readFrame(frame, cdp, limit);
      if (got?.text.trim()) parts.push(got);
    }
    return {
      status,
      finalUrl,
      visible: parts.map((p) => p.visible).join('\n\n'),
      text: parts.map((p) => p.text).join('\n\n'),
      partial: parts.some((p) => p.partial),
    };
  } finally {
    if (context) await within(context.close(), 10000);
    if (!shared) await within(browser.close(), 10000);
  }
}
