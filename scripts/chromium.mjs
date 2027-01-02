// Reads a page in the Chromium installed for Playwright, in new headless mode, which bot checks treat more like a desktop
// browser than the headless shell. Everything a visitor could open is opened (scripts/open-page.mjs). Used by
// scripts/render-text.mjs and scripts/shared-parts-pages.mjs. Nothing is downloaded.
import { chromium } from 'playwright';
import { afterLeaving, readAllBut, readAllUnclicked } from './open-page.mjs';
import { desktopUserAgent } from './render-lib.mjs';

const READ_LIMIT = 95_000; // the page's own limit on clicking is 60 seconds, and the last panels may take longer
const REOPEN_LIMIT = 90_000; // after that: read without clicking, and say so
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
async function readFrame(frame, cdp, limit, skip, suspects = [], told = {}) {
  let gone = false;
  told.last = null;
  const all = await within(
    frame.evaluate(...readAllBut(skip, suspects)).catch((e) => {
      gone = /navigation|destroyed|detached/i.test(e.message);
      return null;
    }),
    limit,
  );
  if (all?.left !== undefined) return all;
  if (all) return { ...all, partial: !!all.unopened?.length };
  if (gone) {
    const { clicked = [], sure = false } = told.last ?? {};
    return { left: clicked.at(-1) ?? '', sure, suspects: clicked };
  }
  await within(cdp.send('Runtime.terminateExecution'), 5000);
  const unclicked = await within(frame.evaluate(...readAllUnclicked), 20000);
  return unclicked && { ...unclicked, partial: true };
}

/** A frame we got nothing from, big enough to hold words the visitor sees. */
async function showsText(frame) {
  const box = await within(
    frame.frameElement().then((el) => el.boundingBox()),
    3000,
  );
  return !!box && box.width > 200 && box.height > 100;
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
    // What was clicked last, told by the page as it happens (TELL in open-page.mjs).
    const told = { last: null };
    await cdp.send('Runtime.enable');
    await cdp.send('Runtime.addBinding', { name: '__pageReaderClicked' });
    cdp.on('Runtime.bindingCalled', ({ name, payload }) => {
      if (name !== '__pageReaderClicked') return;
      try {
        const { clicked, sure } = JSON.parse(payload);
        told.last = { clicked: JSON.parse(clicked), sure: sure === true };
      } catch {} // the page's own call, not ours
    });
    const skip = [];
    let suspects = [];
    let got = await readFrame(main, cdp, limit, skip, suspects, told);
    // A button that takes the visitor elsewhere: open the page again and leave that button alone.
    const giveUp = Date.now() + REOPEN_LIMIT;
    while (got?.left !== undefined && Date.now() < giveUp) {
      const next = afterLeaving(got, skip, suspects);
      if (!next) break;
      suspects = next;
      await open();
      got = await readFrame(main, cdp, limit, skip, suspects, told);
    }
    if (got?.left !== undefined) {
      await open();
      got = await within(main.evaluate(...readAllUnclicked), 20000);
      if (got) got.partial = true;
    }
    if (got?.text.trim()) parts.push(got);
    for (const frame of page.frames().filter((f) => f !== main)) {
      let inner = await readFrame(frame, cdp, limit, []);
      if (inner?.left !== undefined) {
        inner = await within(frame.evaluate(...readAllUnclicked), 20000);
        if (inner) inner.partial = true;
      }
      if (inner?.text?.trim()) parts.push(inner);
      else if (!inner && (await showsText(frame)))
        parts.push({ visible: '', text: '', partial: true });
    }
    return {
      status,
      finalUrl,
      visible: parts.map((p) => p.visible).join('\n\n'),
      text: parts.map((p) => p.text).join('\n\n'),
      partial: parts.some((p) => p.partial),
      unopened: parts.flatMap((p) => p.unopened ?? []),
    };
  } finally {
    if (context) await within(context.close(), 10000);
    if (!shared) await within(browser.close(), 10000);
  }
}

/** Every link on a page, as the same browser shows it. @param {string} url */
export async function linksWithChromium(url) {
  const browser = await openChromium();
  try {
    const page = await browser.newPage({
      userAgent: desktopUserAgent(browser.version()),
      locale: 'en-GB',
    });
    await page.goto(url, { waitUntil: 'commit', timeout: 30000 });
    await page
      .waitForLoadState('networkidle', { timeout: 10000 })
      .catch(() => {});
    return await page.evaluate(() =>
      [...document.querySelectorAll('a[href]')].map((a) => ({
        href: a.href,
        text: a.textContent ?? '',
      })),
    );
  } finally {
    await within(browser.close(), 10000);
  }
}
