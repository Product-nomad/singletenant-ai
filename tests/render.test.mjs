// Page reading (scripts/render-text.mjs): which reads count as blocked, the
// desktop user agent, the Firefox BiDi endpoint, and the per-read log record.
// Pure functions only: CI has no browsers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HIDDEN } from '../scripts/open-page.mjs';
import {
  bidiEndpoint,
  blockedReason,
  desktopUserAgent,
  readRecord,
  usefulLinks,
  withoutSiteMenu,
} from '../scripts/render-lib.mjs';

const article = `${'Dedicated GPU endpoints run on capacity reserved for one customer. '.repeat(20)}`;

test('a normal page with content is not blocked', () => {
  assert.equal(blockedReason({ status: 200, text: article }), null);
});

test('blocking HTTP statuses are caught', () => {
  for (const status of [401, 403, 429, 503]) {
    assert.match(
      blockedReason({ status, text: article }) ?? '',
      new RegExp(`HTTP ${status}`),
    );
  }
});

test('bot-check interstitials are caught even with HTTP 200', () => {
  const pages = [
    'Just a moment...\nEnable JavaScript and cookies to continue',
    'Verify you are human by completing the action below.',
    'Attention Required! | Cloudflare\nSorry, you have been blocked',
    "Access Denied\nYou don't have permission to access this server.",
    'Pardon Our Interruption\nAs you were browsing something about your browser made us think you were a bot.',
    'Press & Hold to confirm you are a human (and not a bot).',
    'Request unsuccessful. Incapsula incident ID: 123',
  ];
  for (const text of pages) {
    assert.match(
      blockedReason({ status: 200, text }) ?? '',
      /bot check/,
      `not caught: ${text.slice(0, 40)}`,
    );
  }
});

test("a short real page with a form's reCAPTCHA notice is not a bot check", () => {
  const text = `Run inference on CKS. ${'Deploy a runtime. '.repeat(20)}\nAsk AI\nprotected by reCAPTCHA`;
  assert.equal(blockedReason({ status: 200, text }), null);
  assert.match(
    blockedReason({ status: 200, text: `${text}\nSolve the captcha` }) ?? '',
    /bot check/,
  );
});

test('an empty or near-empty page is caught', () => {
  assert.match(blockedReason({ status: 200, text: '' }) ?? '', /empty/);
  assert.match(
    blockedReason({ status: 200, text: '  \n Loading… \n' }) ?? '',
    /empty/,
  );
});

test('a long real page that mentions a captcha is not a bot check', () => {
  const text = `${article}\nOur login form uses a CAPTCHA. ${article}`;
  assert.equal(blockedReason({ status: 200, text }), null);
});

test('the desktop user agent names the real Chrome version and not headless', () => {
  const ua = desktopUserAgent('149.0.7827.55');
  assert.match(ua, /Chrome\/149\.0\.0\.0/);
  assert.doesNotMatch(ua, /Headless/i);
  assert.match(ua, /^Mozilla\/5\.0 \(X11; Linux x86_64\)/);
});

test('the Firefox BiDi endpoint is read from its startup line', () => {
  assert.equal(
    bidiEndpoint('1797 WebDriver BiDi listening on ws://127.0.0.1:33319\n'),
    'ws://127.0.0.1:33319',
  );
  assert.equal(bidiEndpoint('some other stderr'), null);
});

test('each read is logged with the browser that read it', () => {
  const r = readRecord({
    url: 'https://www.example.com/trust/',
    reader: 'firefox',
    status: 200,
    chars: 5120,
    tried: [{ reader: 'chromium', blocked: 'bot check (HTTP 403)' }],
    at: '2026-12-14T16:00:00.000Z',
  });
  assert.deepEqual(r, {
    at: '2026-12-14T16:00:00.000Z',
    host: 'example.com',
    url: 'https://www.example.com/trust/',
    reader: 'firefox',
    status: 200,
    chars: 5120,
    tried: [{ reader: 'chromium', blocked: 'bot check (HTTP 403)' }],
  });
});

test('the hidden site menu is left out once the home page has it, and nothing else is', () => {
  const menu = ['Products', 'GPU Cloud', 'Storage', 'Pricing', 'Contact us'];
  const page = (hidden) =>
    ['We hold ISO 27001.', 'Products', '', HIDDEN, ...hidden].join('\n');
  const home = ['Welcome', ...menu, 'Yes'].join('\n');
  const out = withoutSiteMenu(
    page([...menu, 'Data stays in France', 'Yes', 'No']),
    home,
  );
  assert.match(
    out,
    /^We hold ISO 27001\.\nProducts\n/,
    'what a visitor sees stays, menu words too',
  );
  assert.match(out, /5 lines of the site's menu/);
  assert.match(
    out,
    /Data stays in France\nYes\nNo$/,
    'a table cell that also happens to be on the home page stays',
  );
  assert.doesNotMatch(out, /GPU Cloud/);
  assert.equal(
    withoutSiteMenu(page(menu), ''),
    page(menu),
    'no home page: everything stays',
  );
});

test('the links view keeps where a contract, price or certificate could be, once each, and no news', () => {
  const at = (href, text = '') => ({ href, text });
  const got = usefulLinks([
    at('https://a.example/terms-of-service', ''),
    at('https://a.example/terms-of-service#s2', 'Terms'),
    at('https://trust.a.example/', 'Certificates'),
    at('https://a.example/x9', ' Data\n  processing agreement '),
    at('https://a.example/blog/our-pricing', 'Pricing news'),
    at('https://a.example/team', 'Team'),
    at('mailto:legal@a.example', 'Legal'),
  ]);
  assert.deepEqual(got, [
    at('https://a.example/terms-of-service', 'Terms'),
    at('https://trust.a.example/', 'Certificates'),
    at('https://a.example/x9', 'Data processing agreement'),
  ]);
});
