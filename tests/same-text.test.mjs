// What an AI tool reads is what a visitor sees (Simon, 2 Jan 2027). First case: the "daily update is overdue" notice, which was in
// the HTML of all 230 pages, hidden by styling.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { openChromium } from '../scripts/chromium.mjs';
import { htmlWords, shownWords } from '../scripts/same-text-read.mjs';
import {
  ALLOWED,
  differences,
  figuresNotShown,
  missingFromTwin,
  statements,
  twinDifferences,
} from '../src/lib/same-text.mjs';

const NOTICE =
  "This site's daily update is overdue. Some answers and counts here may rest on checks more than 60 days old, so confirm them with the vendor.";
let browser;
before(async () => {
  browser = await openChromium();
});
after(() => browser.close());

/** What stops the publish for a page with this body. */
async function check(body, head = '') {
  const html = `<!doctype html><html><head>${head}</head><body><main><p>Nineteen vendors.</p>${body}</main></body></html>`;
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  const seen = await page.evaluate(shownWords);
  const read = await page.evaluate(htmlWords, html);
  await page.close();
  return differences('/x/', read.words, [seen]);
}

test('the overdue notice, as it was on every page, stops the publish', async () => {
  const [found, ...more] = await check(
    `<style>.late-bar[hidden]{display:none}</style><p class="late-bar" data-late-bar="2027-02-03" hidden>\n      ${NOTICE}</p>`,
  );
  assert.match(found, /in the HTML but not on the screen: "This site's daily/);
  assert.equal(more.length, 0);
});

test('however it is hidden', async () => {
  for (const style of [
    'display:none',
    'visibility:hidden',
    'opacity:0',
    'color:transparent',
    'position:absolute;left:-9999px',
    'position:absolute;width:1px;height:1px;overflow:hidden',
    'position:absolute;clip-path:inset(50%)',
    'font-size:0',
  ])
    assert.equal(
      (await check(`<p style="${style}">${NOTICE}</p>`)).length,
      1,
      style,
    );
  assert.equal((await check(`<noscript>${NOTICE}</noscript>`)).length, 1);
});

test('a script that changes an answer, or styling that adds a word, is caught too', async () => {
  const changed = await check(
    '<p id="a">SOC 2: yes</p><script>document.getElementById("a").textContent="SOC 2: no"</script>',
  );
  assert.equal(changed.length, 2, changed.join('\n'));
  const styled = await check(
    '<style>.n::before{content:"Not "}</style><p class="n">verified</p>',
  );
  assert.match(styled.join(), /on the screen but not in the HTML: "Not/);
});

test('what a visitor can open or see is no difference', async () => {
  assert.deepEqual(
    await check(
      `<p>${NOTICE}</p><details><summary>Sources</summary><p>Opened by a click.</p></details>
       <select><option>Any region</option><option>France</option></select>
       <p style="margin-top:3000px">Far down the page.</p><template>${NOTICE}</template>`,
    ),
    [],
  );
});

test('a table that turns into cards on a phone is one table', () => {
  const th = { text: 'GPU', where: '<th>' };
  const card = { text: 'GPU', where: '<span>' };
  assert.deepEqual(
    differences('/x/', [th, card, card], [[th], [card, card]]),
    [],
  );
  assert.equal(differences('/x/', [th, card, card], [[th]]).length, 1);
});

test('a figure only machines are given stops the publish; a date or an address does not', () => {
  const data = {
    '@type': 'Product',
    url: 'https://x.ai/99',
    dateModified: '2027-01-02',
    description: 'From $4.50 an hour',
    offers: [{ price: 7 }],
  };
  const found = figuresNotShown('/x/', statements(data), 'From $4.50 an hour');
  assert.deepEqual(found, [
    "/x/: structured data (price) says 7, which the page doesn't show",
  ]);
});

test('a text version may only say what its page says', () => {
  const seen =
    'Civo is a British company. Data stays in the region you choose.';
  const md =
    '- Last verified: 2027-01-01 (the oldest check date among its sources)\n**Civo** is a [British company](https://x).\n';
  assert.deepEqual(twinDifferences('/x.md', md, seen), []);
  assert.equal(
    twinDifferences(
      '/x.md',
      `${md}Data never leaves the United Kingdom at all.`,
      seen,
    ).length,
    1,
  );
});

test('every allowed difference has its reason, and none could let the notice through', () => {
  for (const a of ALLOWED) {
    assert.ok(a.why.length > 15);
    assert.ok(!a.text.test(NOTICE));
    assert.ok(a.text.source.startsWith('^') && a.text.source.endsWith('$'));
  }
});

test('it runs before every publish, after the build', () => {
  const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
  assert.ok(ci.indexOf('npm run same-text') > ci.indexOf('npm run build'));
});

test('a caveat on the page that its text version leaves out stops the publish', () => {
  const page = [
    'Two answers are "Not stated". Neither is an answer from the vendor.',
  ];
  assert.match(
    missingFromTwin('/x.md', 'Two answers are "Not stated".', page)[0],
    /Neither is an answer from the vendor/,
  );
  assert.deepEqual(
    missingFromTwin(
      '/x.md',
      'Two answers are "Not stated". **Neither** is an [answer](https://x.y/z) from the vendor.',
      page,
    ),
    [],
  );
  assert.deepEqual(
    missingFromTwin('/x.md', '', [
      'Build a shortlist: say what you need from a host.',
    ]),
    [],
  );
});
