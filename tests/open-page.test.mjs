// The page reader reads everything a visitor could see: closed panels, tabs, late text, frames, and the page a redirect
// leads to. Real browser, local test page (tests/fixtures/hidden). In CI a missing browser is a failure, not a skip: this is
// the check that keeps "Not stated" honest.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { openChromium, readWithChromium } from '../scripts/chromium.mjs';
import { HIDDEN, OPENED } from '../scripts/open-page.mjs';

const file = (f) =>
  readFileSync(new URL(`fixtures/hidden/${f}`, import.meta.url));
let base;
let server;
let browser;
let read;
const PAGES = [
  'page.html',
  'cookies',
  'leaves',
  'menu',
  'slow',
  'shut',
  'shut-known',
  'endless',
  'http',
  'meta',
  'script',
];
const reads = new Map();
before(async () => {
  server = createServer((req, res) => {
    const html = (s, code = 200) =>
      res.writeHead(code, { 'content-type': 'text/html' }).end(s);
    if (req.url === '/page.html') html(file('page.html'));
    else if (req.url === '/frame.html') html(file('frame.html'));
    else if (req.url === '/cookies')
      html(
        '<p>MARK-PAGE</p><div id="onetrust-consent-sdk"><button aria-expanded="false" onclick="this.nextSibling.hidden=false">More</button><p hidden>MARK-COOKIES</p></div><div class="cky-modal"><button aria-expanded="false">Necessary</button><p hidden>MARK-COOKIES</p></div>',
      );
    else if (req.url === '/leaves')
      html(
        '<p>MARK-PAGE</p><button aria-expanded="false" onclick="location.href=\'/frame.html\'">Plans</button><button aria-expanded="false" onclick="history.pushState({},\'\',\'/other\')">Tour</button><button aria-expanded="false" onclick="this.nextSibling.textContent=\'MARK-\'+\'PANEL\'">Terms</button><p></p>',
      );
    else if (req.url === '/menu')
      html(
        `<nav>${Array.from({ length: 12 }, (_, i) => `<button aria-expanded="false" onclick="history.pushState({},'','/other${i}')">Topic ${i}</button>`).join('')}</nav><p>MARK-PAGE</p><button aria-expanded="false" onclick="this.nextSibling.textContent='MARK-'+'PANEL'">Terms</button><p></p>`,
      );
    else if (req.url === '/slow')
      // Everything answers late: two buttons that leave, a panel on a timer, one that fetches, and tabs that hide each other.
      html(`<p>MARK-PAGE</p>
<button aria-expanded="false" onclick="location.href='/late/frame'">Plans</button>
<button aria-expanded="false" onclick="setTimeout(()=>{location.href='/late/frame'},400)">Tour</button>
<button aria-expanded="false" onclick="this.nextSibling.textContent='MARK-'+'PANEL'">Terms</button><p></p>
<button aria-expanded="false" onclick="setTimeout(()=>{this.setAttribute('aria-expanded','true');this.nextSibling.textContent='MARK-'+'TIMER'},1400)">Security</button><p></p>
<button aria-expanded="false" aria-controls="f" onclick="this.setAttribute('aria-expanded','true');f.textContent='Loading';fetch('/late/MARK-FETCHED').then(r=>r.text()).then(t=>{f.textContent=t})">Privacy</button><p id="f"></p>
<button role="tab" aria-selected="false" onclick="tab(this,'/late/MARK-TAB-ONE')">One</button><button role="tab" aria-selected="false" onclick="tab(this,'/late/MARK-TAB-TWO')">Two</button><p id="t"></p>
<script>let at;function tab(el,u){at=el;for(const b of document.querySelectorAll('[role=tab]'))b.setAttribute('aria-selected',String(b===el));t.textContent='';fetch(u).then(r=>r.text()).then(x=>{if(at===el)t.textContent=x})}</script>`);
    else if (req.url.startsWith('/late/'))
      setTimeout(() => html(`<p>${req.url.slice(6)}</p>`), 900);
    else if (req.url === '/shut')
      html(
        '<p>MARK-PAGE</p><button aria-expanded="false">Certificates</button><p>After</p>',
      );
    else if (req.url === '/shut-known')
      html(
        '<p>MARK-PAGE</p><button aria-expanded="false" aria-controls="k">Certificates</button><p id="k" hidden>MARK-KNOWN</p>',
      );
    else if (req.url === '/endless')
      html(
        "<p>MARK-PAGE</p><button aria-expanded=\"false\" onclick=\"this.setAttribute('aria-expanded','true');fetch('/never')\">Certificates</button><p>After</p>",
      );
    else if (req.url === '/never') return;
    else if (req.url === '/hang')
      html(
        '<p>MARK-BEFORE</p><button aria-expanded="false" onclick="for(;;);">Open</button><p hidden>MARK-AFTER</p>',
      );
    else if (req.url === '/http')
      res.writeHead(301, { location: '/page.html' }).end();
    else if (req.url === '/meta')
      html('<meta http-equiv="refresh" content="1;url=/page.html">Moved');
    else if (req.url === '/script')
      html('<script>setTimeout(()=>location.replace("/http"),300)</script>');
    else html('Not found', 404);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  try {
    browser = await openChromium();
  } catch (e) {
    if (process.env.CI) throw e;
    return;
  }
  // Side by side: quicker, and as busy as a working box.
  for (const p of PAGES)
    reads.set(p, readWithChromium(`${base}/${p}`, browser));
  reads.set('hang', readWithChromium(`${base}/hang`, browser, 3000));
  await Promise.allSettled(reads.values());
  read = await reads.get('page.html');
});
after(async () => {
  await browser?.close();
  server.closeAllConnections();
  server.close();
});
const marks = (s) =>
  new Set([...s.matchAll(/MARK-[A-Z-]+[A-Z]/g)].map((m) => m[0]));

test('all the text on the test page is read', (t) => {
  if (!browser) return t.skip('no browser here');
  const all = marks(
    `${file('page.html')}${file('frame.html')} MARK-SHADOW MARK-SCROLL`,
  );
  all.delete('MARK-FORM-CLICKED'); // only there if the reader pressed a button in a form
  assert.ok(all.size >= 16);
  assert.deepEqual([...marks(read.text)].sort(), [...all].sort());
});

test('most of it does not show when the page opens, so the old reader missed it', (t) => {
  if (!browser) return t.skip('no browser here');
  const shown = marks(read.visible);
  for (const m of ['ACCORDION', 'DETAILS', 'NESTED', 'TAB-TWO', 'LATE', 'MORE'])
    assert.ok(!shown.has(`MARK-${m}`), m);
});

test('text a click opens says which; text nothing opens is marked', (t) => {
  if (!browser) return t.skip('no browser here');
  const [open, shut = ''] = read.text.split(HIDDEN);
  assert.ok(open.includes(`${OPENED}HIPAA with a BAA]\nMARK-ACCORDION`));
  assert.ok(open.includes(`${OPENED}Storage]\nMARK-TAB-TWO`));
  assert.ok(shut.includes('MARK-NO-CONTROL'));
  assert.ok(!open.includes('MARK-NO-CONTROL'));
});

test('the reader stays on the page', (t) => {
  if (!browser) return t.skip('no browser here');
  assert.equal(read.finalUrl, `${base}/page.html`);
  assert.ok(!read.text.includes('Not found'));
});

test('hidden cookie settings are not read as the page', async (t) => {
  if (!browser) return t.skip('no browser here');
  const r = await reads.get('cookies');
  assert.deepEqual([...marks(r.text)], ['MARK-PAGE']);
});

test('buttons that leave the page are skipped, and the rest is still opened', async (t) => {
  if (!browser) return t.skip('no browser here');
  const r = await reads.get('leaves');
  assert.deepEqual([...marks(r.text)], ['MARK-PAGE', 'MARK-PANEL']);
  assert.equal(r.finalUrl, `${base}/leaves`);
  assert.equal(r.partial, false);
});

test('a side menu that leads elsewhere is left alone as a whole, however long it is', async (t) => {
  if (!browser) return t.skip('no browser here');
  const r = await reads.get('menu');
  assert.deepEqual([...marks(r.text)], ['MARK-PAGE', 'MARK-PANEL']);
  assert.equal(r.partial, false);
});

test('a slow page is read to the end: every panel has opened, whatever else its buttons do', async (t) => {
  if (!browser) return t.skip('no browser here');
  const r = await reads.get('slow');
  assert.deepEqual([...marks(r.text)].sort(), [
    'MARK-FETCHED',
    'MARK-PAGE',
    'MARK-PANEL',
    'MARK-TAB-ONE',
    'MARK-TAB-TWO',
    'MARK-TIMER',
  ]);
  assert.equal(r.finalUrl, `${base}/slow`);
  assert.deepEqual([r.partial, r.unopened], [false, []]);
});

test('a panel that never opens, or never finishes loading, means "not read in full"', async (t) => {
  if (!browser) return t.skip('no browser here');
  const [shut, endless, known] = await Promise.all(
    ['shut', 'endless', 'shut-known'].map((p) => reads.get(p)),
  );
  for (const r of [shut, endless])
    assert.deepEqual([r.partial, r.unopened], [true, ['Certificates']]);
  assert.ok(marks(known.text).has('MARK-KNOWN'));
  assert.equal(known.partial, false, 'its text is in the page, so we have it');
});

test('a page that hangs when clicked is still read, and said to be partly read', async (t) => {
  if (!browser) return t.skip('no browser here');
  const r = await reads.get('hang');
  assert.deepEqual([...marks(r.text)], ['MARK-BEFORE', 'MARK-AFTER']);
  assert.equal(r.partial, true);
  assert.ok(browser.isConnected());
});

test('redirects are followed: by the server, by the page and by a script', async (t) => {
  if (!browser) return t.skip('no browser here');
  const got = await Promise.all(
    ['http', 'meta', 'script'].map((p) => reads.get(p)),
  );
  for (const r of got) {
    assert.equal(r.finalUrl, `${base}/page.html`);
    assert.equal(r.status, 200);
    assert.ok(marks(r.text).has('MARK-ACCORDION'));
  }
});
