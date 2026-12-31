// Reads a page in the Chromium installed for Playwright, in new headless mode, which bot checks treat more like a desktop
// browser than the headless shell. Everything a visitor could open is opened (scripts/open-page.mjs). Used by
// scripts/render-text.mjs and scripts/shared-parts-pages.mjs. Nothing is downloaded.
import { chromium } from 'playwright';
import { readAllBut, readAllUnclicked } from './open-page.mjs';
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
async function readFrame(frame, cdp, limit, skip) {
  let gone = false;
  const all = await within(
    frame.evaluate(...readAllBut(skip)).catch((e) => {
      gone = /navigation|destroyed|detached/i.test(e.message);
      return null;
    }),
    limit,
  );
  if (all?.left !== undefined) return { left: all.left };
  if (all) return all;
  if (gone) {
    const name = await within(
      frame.evaluate(() => window.name),
      5000,
    );
    return { left: name?.startsWith('clicked: ') ? name.slice(9) : '' };
  }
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
    // Read once the text is there and has stopped growing. "Loaded" can't be the sign: some pages never report it
    // (databricks.com), some take 20 seconds to send any text (azure.microsoft.com), some never go quiet.
    const open = async () => {
      const go = () => page.goto(url, { waitUntil: 'commit', timeout: 30000 });
      const res = await go().catch(async () => {
        await new Promise((r) => setTimeout(r, 3000));
        return go();
      });
      const size = () =>
        within(
          page.evaluate(() => document.body?.innerText.trim().length ?? 0),
          3000,
        );
      for (let last = -1, still = 0, i = 0; i < 40 && still < 3; i++) {
        const now = (await size()) ?? 0;
        still = now > 0 && now === last ? still + 1 : 0;
        last = now;
        await page.waitForTimeout(700);
      }
      await page
        .waitForLoadState('networkidle', { timeout: 6000 })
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
    const main = page.mainFrame();
    const skip = [];
    let got = await readFrame(main, cdp, limit, skip);
    // A button that takes the visitor elsewhere: open the page again and leave that button alone.
    while (got?.left !== undefined && skip.length < 8) {
      if (!got.left || skip.includes(got.left)) break;
      skip.push(got.left);
      await open();
      got = await readFrame(main, cdp, limit, skip);
    }
    if (got?.left !== undefined) {
      await open();
      got = await within(main.evaluate(...readAllUnclicked), 20000);
      if (got) got.partial = true;
    }
    if (got?.text.trim()) parts.push(got);
    for (const frame of page.frames().filter((f) => f !== main)) {
      const inner = await readFrame(frame, cdp, limit, []);
      if (inner?.text?.trim()) parts.push(inner);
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
