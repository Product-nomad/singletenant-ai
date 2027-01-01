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
  datedFacts,
  existingPages,
  isPrimary,
  registrable,
} from '../src/lib/substance-gate.mjs';

const vendors = [
  { slug: 'coreweave', name: 'CoreWeave', url: 'https://www.coreweave.com' },
  {
    slug: 'aws-bedrock-provisioned',
    name: 'Amazon Bedrock Provisioned Throughput',
    short_name: 'Bedrock Provisioned Throughput',
    url: 'https://aws.amazon.com/bedrock/',
  },
  { slug: 'together-ai', name: 'Together AI', url: 'https://www.together.ai' },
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

test('real content: the published FCA guide passes every rule but the 20 Dec link-once and dated-fact rules', () => {
  // Published pages are gated when they next change; until then they keep the rules they were written under.
  const all = readdirSync('src/content/vendors').map((f) =>
    parse(readFileSync(`src/content/vendors/${f}`, 'utf8')),
  );
  const r = checkArticle(
    readFileSync('src/content/guides/fca-regulated-firms.md', 'utf8'),
    all,
  );
  assert.deepEqual(
    r.failures.filter((f) => !/linked \d+ times|^dated fact/.test(f)),
    [],
  );
});

// Decisions of 20 Dec 2026 (docs/DECISIONS.md): identifiers are names; link once; "our reading"; dated facts.

test('standard and legal identifiers are names, not numeric claims', () => {
  const r = check('identifiers');
  assert.deepEqual(r.failures, []);
  assert.deepEqual(
    claimSentences(
      'Compliance with DCB0129 and DCB0160 is mandatory. DCB0129/0160 both apply. ' +
        'ISO 27001, ISO/IEC 27001:2022, SOC 2 Type 2 and Article 9 apply. ' +
        'NIS2, DSPT v8, NIST SP 800-53, 45 CFR 164.504 and Regulation (EU) 2016/679 are instruments. ' +
        'SYSC 8.1.8R, SYSC 8.1.6-AR, SUP 15.3.8G, SYSC 15A.2.1R, PS26/2, SS2/21 and FG16/5 are Handbook and PRA references.',
      vendors,
    ),
    [],
  );
});

test('an identifier does not hide a real number in the same sentence', () => {
  const r = check('identifiers-with-number');
  assert.equal(r.ok, false);
  assert.ok(
    r.failures.some((f) =>
      f.includes('DCB0129 applies to 40% of NHS suppliers.'),
    ),
    r.failures.join('\n'),
  );
});

test('house style passes: one link per source per section, refer-backs, a vendor linked once, two readings, a marked dated fact', () => {
  const r = check('house-style');
  assert.deepEqual(r.failures, []);
  assert.equal(r.readings, 2);
  assert.deepEqual(r.datedFacts, ['2026-12-31']);
});

test('the same source linked twice in one section fails', () => {
  const r = check('repeat-link');
  assert.equal(r.ok, false);
  assert.ok(
    r.failures.some((f) =>
      /government-cloud-first-policy linked 2 times in section "Hosting"/.test(
        f,
      ),
    ),
    r.failures.join('\n'),
  );
});

test('a vendor profile linked twice in one article fails', () => {
  const r = check('repeat-vendor');
  assert.equal(r.ok, false);
  assert.ok(
    r.failures.some((f) => /\/vendors\/coreweave\/ linked 2 times/.test(f)),
    r.failures.join('\n'),
  );
});

test('an unlinked number that does not refer back, or a vendor never linked, still fails', () => {
  const body = fixture('house-style')
    .replace('The same page names 3 of them', 'There are 3 of them')
    .replace(
      '[CoreWeave](/vendors/coreweave/) lists 12 regions on [its regions page](https://docs.coreweave.com/regions).',
      'CoreWeave lists 12 regions. Its [regions page](https://docs.coreweave.com/regions) has the list.',
    );
  const f = checkArticle(body, vendors).failures.join('\n');
  assert.match(
    f,
    /names a vendor not linked earlier.*CoreWeave lists 12 regions\./,
  );
  assert.match(f, /There are 3 of them/);
});

test('more than two "our reading" judgements fail, and the count is reported', () => {
  const r = check('three-readings');
  assert.equal(r.ok, false);
  assert.equal(r.readings, 3);
  assert.ok(
    r.failures.some((f) => /3 "our reading" judgements \(at most 2\)/.test(f)),
  );
});

test('a deadline without "as of" and a dated_facts entry fails', () => {
  const r = check('dated-fact-unmarked');
  assert.equal(r.ok, false);
  const f = r.failures.join('\n');
  assert.match(f, /dated fact without "as of <date>"/);
  assert.match(f, /dated fact 2026-12-31 not listed in dated_facts/);
});

test('"read on <date>" is not a dated fact', () => {
  const r = check('pass');
  assert.deepEqual(r.datedFacts, []);
});

test('a version name ("the November 2024 update") is not a dated fact; its effective date is', () => {
  const d = datedFacts(
    'The version in force is the November 2024 update. A March 2026 edition takes effect on 18 March 2027.',
  );
  assert.deepEqual(
    d.map((x) => x.dates),
    [['2027-03-18']],
  );
});

test('retrofit mode: an existing page is held to every rule but the new-piece bars (5 sources, a mapping table)', () => {
  const old = fixture('four-sources').replace(/\n\| Requirement[\s\S]*$/, '\n');
  assert.equal(checkArticle(old, vendors).ok, false);
  assert.deepEqual(checkArticle(old, vendors, { retrofit: true }).failures, []);
  const stillChecked = `${old}\nCoreWeave lists 12 regions.\n`;
  assert.ok(
    checkArticle(stillChecked, vendors, { retrofit: true }).failures.some((f) =>
      f.includes('CoreWeave lists 12 regions.'),
    ),
  );
});

test('retrofit mode still needs 2 primary sources: the homepage promises every fact links to one (Simon, 20 Dec 2026)', () => {
  const one = `---
title: "Old explainer"
pub_date: 2026-07-19
---

The [Cloud First policy](https://www.gov.uk/guidance/government-cloud-first-policy) sets a default.
See also [a trade roundup](https://www.techradar.com/pro/best-llm-hosting).
`;
  const r = checkArticle(one, vendors, { retrofit: true });
  assert.equal(r.ok, false);
  assert.ok(
    r.failures.some((f) =>
      /only 1 distinct primary sources \(need 2 for an existing page/.test(f),
    ),
    r.failures.join('\n'),
  );
  const two = one.replace(
    'See also',
    'The [ICO](https://ico.org.uk/for-organisations/international-transfers/) covers transfers. See also',
  );
  assert.deepEqual(checkArticle(two, vendors, { retrofit: true }).failures, []);
});

test('only a page that was already published is held to the bar for existing pages', () => {
  const d = 'src/content/guides';
  const base = {
    [`${d}/old.md`]: '---\nstatus: published\n---\nx',
    [`${d}/moved.mdx`]: '---\ntitle: x\n---\nx',
    [`${d}/stub.md`]: '---\nstatus: stub\n---\nx',
    [`${d}/draft.md`]: '---\ndraft: true\n---\nx',
  };
  const files = ['old', 'moved', 'stub', 'draft', 'new'].map(
    (n) => `${d}/${n}.md`,
  );
  const got = existingPages(files, new Set(Object.keys(base)), (p) => base[p]);
  assert.deepEqual([...got], [`${d}/old.md`, `${d}/moved.md`]);
});

const priced = (front, body) => `---
title: "T"
status: published
${front}---

${body}
`;
const PRICE = `prices:
  - as_of: "2027-01-01"
    source: https://azure.microsoft.com/en-us/pricing/details/azure-openai/
    quote: "GPT-5.5 Global 15 $1 $260 $2,652"
    gives: ["$3,900"]
`;
const priceProblems = (text) =>
  checkArticle(text, vendors, { retrofit: true }).failures.filter((f) =>
    /price/.test(f),
  );

test('a price must be listed with its source and the words it was read in (Simon, 1 Jan 2027)', () => {
  const body =
    'Read on 1 January 2027: $260 a unit a month, $2,652 a year, so $3,900 for 15.';
  assert.deepEqual(priceProblems(priced(PRICE, body)), []);
  assert.equal(priceProblems(priced('', body)).length, 3);
  assert.match(
    priceProblems(priced(PRICE, body.replace('$260', '$270')))[0],
    /price \$270 not listed/,
  );
});

test('the day a price was read must be in the text; a comparison page prints it itself', () => {
  const body = 'It costs $260 a unit a month.';
  assert.match(
    priceProblems(priced(PRICE, body))[0],
    /read on 1 January 2027, but the text doesn't show/,
  );
  const pair = (front) =>
    checkArticle(priced(front, body), vendors, { pair: true }).failures.filter(
      (f) => /price/.test(f),
    );
  assert.deepEqual(pair(PRICE), []);
  assert.match(pair('')[0], /price \$260 not listed/);
});

test('amounts between ptu markers are taken from the sums only where the sums were checked', () => {
  const body =
    'Read on 1 January 2027.\n\n<!-- ptu:x -->\n\nIt costs $999.\n\n<!-- /ptu -->\n\nAnd $777.';
  const found = (opts) =>
    checkArticle(priced(PRICE, body), vendors, opts).failures.filter((f) =>
      /^price/.test(f),
    );
  assert.equal(found({}).length, 2);
  assert.match(found({ computed: true })[0], /\$777/);
  assert.equal(found({ computed: true }).length, 1);
});
