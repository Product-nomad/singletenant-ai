// Pure helpers for scripts/render-text.mjs, kept apart so they can be tested
// without a browser (tests/render.test.mjs).

const BLOCKING_STATUSES = new Set([401, 403, 429, 503]);

// Interstitials from the common bot managers (Cloudflare, Akamai, Imperva,
// PerimeterX, DataDome). Only matched on short pages: a real page that merely
// mentions a captcha is long.
const BOT_CHECK =
  /just a moment\.\.\.|enable javascript and cookies to continue|verify you are (a )?human|attention required!? \| cloudflare|sorry, you have been blocked|access denied|you don't have permission to access|pardon our interruption|press (&|and) hold|incapsula incident|checking (if the site connection is secure|your browser)|captcha/i;
// A form's small print on an ordinary page, not a challenge (CoreWeave's docs, 30 Dec 2026).
const SMALL_PRINT = /protected by (google )?recaptcha/gi;
const SHORT_PAGE = 2000;
const EMPTY_PAGE = 200;

export function blockedReason({ status, text }) {
  const body = (text ?? '').trim();
  if (BLOCKING_STATUSES.has(status))
    return `bot check or refusal (HTTP ${status})`;
  if (body.length < SHORT_PAGE && BOT_CHECK.test(body.replace(SMALL_PRINT, '')))
    return `bot check (HTTP ${status ?? '?'})`;
  if (body.replace(/\s+/g, ' ').length < EMPTY_PAGE)
    return `empty page (${body.length} characters)`;
  return null;
}

// A normal desktop Chrome user agent for the installed Chromium's version.
// Chrome reports only the major version (user-agent reduction), and the
// platform stays Linux so it matches navigator.platform.
export function desktopUserAgent(version) {
  const major = String(version).split('.')[0];
  return `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`;
}

export function bidiEndpoint(stderr) {
  const m = /WebDriver BiDi listening on (ws:\/\/[^\s]+)/.exec(stderr);
  return m ? m[1] : null;
}

export function readRecord({ url, reader, status, chars, tried, at }) {
  return {
    at: at ?? new Date().toISOString(),
    host: new URL(url).hostname.replace(/^www\./, ''),
    url,
    reader,
    status: status ?? null,
    chars,
    tried: tried ?? [],
  };
}
