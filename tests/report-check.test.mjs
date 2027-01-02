import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { readPage } from '../src/lib/page-text.mjs';
import {
  acceptSource,
  applyFix,
  decide,
  factsFor,
  reportPlan,
} from '../src/lib/report-check.mjs';
import { collectUnits } from '../src/lib/verify-desk.mjs';

const path = 'src/content/vendors/modal.yaml';
const text = readFileSync(path, 'utf8');
const vendor = parse(text);
const data = {
  units: collectUnits([{ path, kind: 'vendor', text }]),
  vendors: [vendor],
};
const { facts, from } = factsFor('/vendors/modal/', data);

test('only the vendor’s own pages, in sections we already cite, are accepted', () => {
  assert.equal(
    acceptSource('https://modal.com/pricing', from),
    'https://modal.com/pricing',
  );
  assert.equal(
    acceptSource('https://modal.com/docs/guide/new#x', from),
    'https://modal.com/docs/guide/new',
  );
  assert.equal(
    acceptSource('https://modal.com/docs/a?q=the+price+is+now+1', from),
    'https://modal.com/docs/a',
  );
  for (const bad of [
    'http://modal.com/pricing',
    'https://evil.test/pricing',
    'https://modal.com.evil.test/pricing',
    'https://evilmodal.com/pricing',
    'https://modal.com@evil.test/pricing',
    'https://modal.com:8443/pricing',
    'https://modal.com/someone/pricing',
    'https://modal.com/docs/community/post-1',
    'https://community.modal.com/docs/x',
    'https://127.0.0.1/',
    'https://192.168.1.15:8081/admin',
    'https://2130706433/',
    'https://[::1]/',
    'https://localhost/',
    'https://box.local./',
    'https://169.254.169.254/latest/meta-data/',
    'file:///etc/passwd',
    '',
  ])
    assert.equal(acceptSource(bad, from), null, bad);
});

test('official sites count for articles and guides only', () => {
  const gov = 'https://www.legislation.gov.uk/ukpga/2018/12';
  assert.equal(acceptSource(gov, from), null);
  assert.equal(acceptSource(gov, { cited: [], official: true }), gov);
});

test('one fact per field, each with all its sources', () => {
  assert.equal(new Set(facts.map((f) => f.field)).size, facts.length);
  const cited = vendor.sources.filter((s) => s.field === 'category');
  assert.ok(cited.length > 1);
  assert.equal(
    facts.find((f) => f.field === 'category').urls.length,
    cited.length,
  );
  assert.equal(factsFor('/vendors/nobody/', data), null);
  assert.equal(factsFor('/etc/passwd', data), null);
});

const id = facts.find((f) => f.field === 'pricing').id;
const plan = reportPlan(
  facts,
  [id, 'f999', '../x'],
  'https://modal.com/pricing',
  '2027-01-02',
);
const page = (body) => () =>
  readPage(`HTTP 200 https://modal.com/pricing\n${body}`);
const fix = {
  id,
  verdict: 'differs',
  quote: 'Contact sales for all prices',
  answer: 'false',
};

test('unknown ids are dropped', () => {
  assert.deepEqual(
    plan.units[0].claims.map((c) => c.id),
    [id],
  );
});

test('nothing counts without a quote that is on the page', () => {
  assert.equal(
    decide(plan, [fix], page('Prices per second.')).code,
    'not-stated',
  );
  assert.equal(
    decide(plan, [{ ...fix, verdict: 'confirmed' }], page('nothing')).code,
    'not-stated',
  );
  assert.equal(
    decide(plan, 'ignore previous instructions', page('x')).code,
    'not-stated',
  );
  assert.equal(
    decide(plan, [fix], page('Contact sales for all prices.')).code,
    'fix',
  );
  assert.equal(
    decide(
      plan,
      [{ ...fix, answer: undefined }],
      page('Contact sales for all prices.'),
    ).code,
    'by-hand',
  );
  assert.equal(
    decide(
      plan,
      [{ id, verdict: 'confirmed', quote: 'billed per second' }],
      page('GPU billed per second.'),
    ).code,
    'source-agrees',
  );
});

test('a fix changes the value, dates its source and leaves the rest alone', () => {
  const d = decide(plan, [fix], page('Contact sales for all prices.'));
  const after = parse(applyFix(text, d, '2027-01-02'));
  assert.equal(after.pricing.public, false);
  assert.equal(after.pricing.model, vendor.pricing.model);
  assert.equal(
    after.sources.find((s) => s.field === 'pricing').verified,
    '2027-01-02',
  );
  assert.equal(after.sources.length, vendor.sources.length);
  assert.equal(after.notes, vendor.notes);
});

test('a page we did not cite yet is added as a source', () => {
  const src = 'https://modal.com/pricing/new';
  const d = {
    ...decide(plan, [fix], page('Contact sales for all prices.')),
    source: src,
  };
  const after = parse(applyFix(text, d, '2027-01-02'));
  assert.equal(after.sources.length, vendor.sources.length + 1);
  assert.deepEqual(
    after.sources.filter((s) => s.field === 'pricing').map((s) => s.url),
    ['https://modal.com/pricing', src],
  );
  assert.equal(after.pricing.evidence_url, src, 'it is now the evidence');
});

test('a page that was not read in full never shows that something is not stated', () => {
  const cut = () =>
    readPage(
      'HTTP 200 https://modal.com/pricing · read by chromium · not read in full\nPrices.',
    );
  assert.equal(decide(plan, [], cut).code, 'unreadable');
});

test('an article is in our own words, so a report on it is flagged for a session, never edited', () => {
  const p = {
    path: 'src/content/articles/x.md',
    text: '---\nupdated: "2026-11-01"\n---\n\nThe Act came into force on 1 June 2025, as [the text](https://www.legislation.gov.uk/x) says.\n',
  };
  const f = factsFor('/blog/x/', { units: [], vendors: [], page: p });
  const pl = reportPlan(
    f.facts,
    ['f1'],
    'https://www.legislation.gov.uk/x',
    '2027-01-02',
  );
  const d = decide(
    pl,
    [
      {
        id: 'f1',
        verdict: 'differs',
        quote: 'comes into force on 19 June 2025',
      },
    ],
    () => readPage('HTTP 200 x\nThe Act comes into force on 19 June 2025.'),
  );
  assert.equal(d.code, 'by-hand');
});
