// Substance gate (spec 5.1): fixture articles that fail on 4 sources, an
// aggregator counted as a source, an unsourced numeric claim and "we tested",
// and one that passes.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  checkArticle,
  claimSentences,
  isPrimary,
  registrable,
} from '../src/lib/substance-gate.mjs';

const vendors = [
  { name: 'CoreWeave', url: 'https://www.coreweave.com' },
  {
    name: 'Amazon Bedrock Provisioned Throughput',
    short_name: 'Bedrock Provisioned Throughput',
    url: 'https://aws.amazon.com/bedrock/',
  },
  { name: 'Together AI', url: 'https://www.together.ai' },
];
const fixture = (name) =>
  readFileSync(`tests/fixtures/substance/${name}.md`, 'utf8');
const check = (name) => checkArticle(fixture(name), vendors);

test('registrable domains, including UK second-level ones', () => {
  assert.equal(registrable('docs.coreweave.com'), 'coreweave.com');
  assert.equal(registrable('www.legislation.gov.uk'), 'legislation.gov.uk');
  assert.equal(registrable('digital.nhs.uk'), 'nhs.uk');
  assert.equal(registrable('www.bankofengland.co.uk'), 'bankofengland.co.uk');
});

test('primary sources: vendors, regulators and legislation, standards bodies; not press or aggregators', () => {
  for (const url of [
    'https://docs.coreweave.com/regions',
    'https://docs.aws.amazon.com/bedrock/latest/userguide/x.html',
    'https://www.gov.uk/guidance/x',
    'https://www.ncsc.gov.uk/collection/cloud',
    'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
    'https://www.iso.org/standard/27001',
  ])
    assert.ok(isPrimary(url, vendors), url);
  for (const url of [
    'https://www.techradar.com/pro/best-llm-hosting',
    'https://www.reuters.com/technology/x',
    'https://artificialanalysis.ai/providers',
    'https://example.gov.uk.evil.com/x',
  ])
    assert.equal(isPrimary(url, vendors), false, url);
});

test('a fixture with 6 primary sources, a linked mapping table and sourced claims passes', () => {
  const r = check('pass');
  assert.deepEqual(r.failures, []);
  assert.equal(r.primary.length, 6);
  assert.ok(r.ok);
});

test('4 primary sources fail', () => {
  const r = check('four-sources');
  assert.equal(r.ok, false);
  assert.ok(
    r.failures.some((f) => /4 distinct primary sources/.test(f)),
    r.failures.join('\n'),
  );
});

test('an aggregator is not counted as a primary source', () => {
  const r = check('aggregator');
  assert.equal(r.ok, false);
  assert.equal(r.primary.length, 4);
  assert.ok(r.failures.some((f) => /4 distinct primary sources/.test(f)));
});

test('a numeric claim in a sentence without a link fails', () => {
  const r = check('unsourced-number');
  assert.equal(r.ok, false);
  assert.ok(
    r.failures.some((f) => f.includes('CoreWeave lists 12 regions.')),
    r.failures.join('\n'),
  );
});

test('"we tested" fails without a published method', () => {
  const r = check('we-tested');
  assert.equal(r.ok, false);
  assert.ok(r.failures.some((f) => /first-person testing/.test(f)));
});

test('something new: a mapping table needs a link in every row, or a dataset component', () => {
  const noTable = fixture('pass').replace(/\n\| Requirement[\s\S]*$/, '\n');
  assert.ok(
    checkArticle(noTable, vendors).failures.some((f) => /nothing new/.test(f)),
  );
  const withComponent = `${noTable.replace('---\n\n', "---\nimport ResidencyTable from '../../components/ResidencyTable.astro';\n\n")}\n<ResidencyTable />\n`;
  assert.equal(
    checkArticle(withComponent, vendors).failures.some((f) =>
      /nothing new/.test(f),
    ),
    false,
  );
});

test('dates, years and standard names are not numeric claims; vendor names are claims', () => {
  const s = claimSentences(
    'This was read on 19 December 2026. ISO 27001 and SOC 2 Type 2 apply. In 2025 rules changed. ' +
      'Bedrock Provisioned Throughput is reserved. Prices rose 40% last year.',
    vendors,
  );
  assert.deepEqual(s, [
    'Bedrock Provisioned Throughput is reserved.',
    'Prices rose 40% last year.',
  ]);
});

test('"Together" as an ordinary word is not a vendor mention', () => {
  assert.deepEqual(
    claimSentences('Taken together, these rules apply.', vendors),
    [],
  );
});

test('real content can meet the bar: the published FCA guide passes', () => {
  const all = readdirSync('src/content/vendors').map((f) =>
    parse(readFileSync(`src/content/vendors/${f}`, 'utf8')),
  );
  const r = checkArticle(
    readFileSync('src/content/guides/fca-regulated-firms.md', 'utf8'),
    all,
  );
  assert.deepEqual(r.failures, []);
});
