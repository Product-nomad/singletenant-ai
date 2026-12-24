// The form, the Worker and the privacy page must agree on fields, limits and promises.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FEATURES } from '../src/config/features.mjs';
import { LIMITS } from '../src/lib/reports.mjs';

const read = (p) => readFileSync(p, 'utf8').replace(/\s+/g, ' ');
const form = read('src/components/ReportForm.astro');
const page = read('src/pages/corrections.astro');
const status = read('src/pages/corrections/reports.astro');
const privacy = read('src/pages/privacy.astro');

test('the form sends exactly the fields the Worker reads, and asks for no name or email', () => {
  const names = [...form.matchAll(/ name="([a-z_]+)"/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(names)].sort(), [
    'company_fax',
    'page',
    'source',
    'vendor_side',
    'what',
  ]);
  assert.doesNotMatch(form, /type="email"|<script/);
  assert.match(form, /action="\/corrections\/report"/);
});

test('the page says when checks start, how long they take, and keeps the email address', () => {
  assert.ok(FEATURES.reports);
  for (const p of [page, status]) assert.match(p, /1 January 2027/);
  assert.match(page, /within 7 days/);
  assert.match(page, /mailto:simon@singletenant\.ai/);
});

test('the privacy page matches what is stored', () => {
  assert.equal(LIMITS.rawDays, 90);
  assert.match(privacy, /deleted after 90 days/);
  assert.match(privacy, /up to two days/);
  assert.match(privacy, /Anthropic/);
});

test('the status page has the two places the Worker fills in', () => {
  for (const mark of ['<!--notice-->', '<!--rows-->'])
    assert.equal(status.split(mark).length, 2, mark);
});
