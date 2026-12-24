import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FEATURES } from '../src/config/features.mjs';
import { cspProblems } from '../src/lib/csp.mjs';
import { securityTxt } from '../src/lib/security-txt.mjs';

test('what the policy allows passes', () => {
  assert.deepEqual(
    cspProblems(`<!-- <script src='https://x.test/a.js'></script> -->
      <link rel="canonical" href="https://other.test/"><link rel="stylesheet" href="/_astro/a.css">
      <script type="application/ld+json">{"a":1}</script><script type="module" src="/_astro/a.js"></script>
      <p style="color:red">a</p><a href="https://vendor.test/">v</a>`),
    [],
  );
});

test('what the policy blocks is caught', () => {
  for (const html of [
    '<script>alert(1)</script>',
    '<script type="module">x()</script>',
    '<script src="https://x.test/a.js"></script>',
    '<script src="//x.test/a.js"></script>',
    '<style>a{}</style>',
    '<button onclick="x()">a</button>',
    '<a href="javascript:x()">a</a>',
    '<iframe src="/a"></iframe>',
    '<img src="https://x.test/a.png">',
    '<form action="https://x.test/">',
    '<link rel="stylesheet" href="https://x.test/a.css">',
  ])
    assert.equal(cspProblems(html).length, 1, html);
});

test('the policy allows no inline or outside scripts', () => {
  const csp = /Content-Security-Policy: (.+)/.exec(
    readFileSync('public/_headers', 'utf8'),
  )[1];
  const d = Object.fromEntries(
    csp
      .split('; ')
      .map((x) => [x.split(' ')[0], x.split(' ').slice(1).join(' ')]),
  );
  assert.equal(d['default-src'], "'none'");
  assert.equal(d['script-src'], "'self'");
  assert.equal(d['base-uri'], "'none'");
  assert.equal(d['frame-ancestors'], "'none'");
});

test('the signup form carries an inline script, so it must move to a file before the form is turned on', () => {
  assert.equal(FEATURES.newsletter, false);
});

test('security.txt has the required fields and expires within a year', () => {
  const txt = securityTxt(new Date('2026-12-24T12:00:00.123Z'));
  assert.match(txt, /^Contact: mailto:.+@singletenant\.ai$/m);
  assert.match(txt, /^Expires: 2027-06-22T12:00:00Z$/m);
});
