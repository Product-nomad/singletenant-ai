// Label coverage (SPEC v2.2, O3): every enum-like token that can reach a
// rendered table cell or prose must have a human label in src/lib/labels.mjs.
// This walks the real vendor YAML and fails the build the moment a future
// vendor introduces a deployment model, category, cert, or region that has no
// mapping, so a raw hyphenated schema token can never leak into the UI.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import { question } from '../src/lib/answers.mjs';
import {
  alternateNames,
  CATEGORY_LABELS,
  CATEGORY_MEANINGS,
  CERT_LABELS,
  DEPLOYMENT_LABELS,
  displayName,
  EVIDENCE_LEVEL_LABELS,
  evidenceLevelLabel,
  renameLine,
  sourceFieldLabel,
} from '../src/lib/labels.mjs';
import { vendorTitle } from '../src/lib/titles.mjs';
import {
  CATEGORIES,
  CERTS,
  EVIDENCE_LEVELS,
  SOURCE_FIELDS,
} from '../src/schemas/vendor.mjs';

const vendorsDir = 'src/content/vendors';
const vendors = readdirSync(vendorsDir)
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => ({
    file: f,
    data: parse(readFileSync(join(vendorsDir, f), 'utf8')),
  }));

/**
 * Assert every value pulled from the data by `pick` exists as a key in `labels`.
 * @param {string} label
 * @param {Record<string, string>} labels
 * @param {(d: any) => string[]} pick
 */
const assertMapped = (label, labels, pick) => {
  test(`every ${label} value has a label mapping`, () => {
    const missing = new Set();
    for (const { data } of vendors) {
      for (const value of pick(data)) {
        if (!Object.hasOwn(labels, value)) missing.add(value);
      }
    }
    assert.deepEqual(
      [...missing],
      [],
      `unmapped ${label} token(s) in vendor YAML; add them to labels.mjs: ${[...missing].join(', ')}`,
    );
  });
};

assertMapped(
  'deployment model',
  DEPLOYMENT_LABELS,
  (d) => d.deployment_models ?? [],
);
assertMapped('category', CATEGORY_LABELS, (d) => [d.category]);
assertMapped('compliance cert', CERT_LABELS, (d) =>
  (d.compliance ?? []).map((c) => c.cert),
);

// Enum-to-label sync: every value in a closed schema enum must have a display
// label, even if no vendor currently uses it. This catches a new bucket added
// to the schema (e.g. the uk region) without a matching label, independently
// of whether the data exercises it yet.
const assertEnumLabelled = (label, values, labels) => {
  test(`every ${label} enum value has a label mapping`, () => {
    const missing = values.filter((v) => !Object.hasOwn(labels, v));
    assert.deepEqual(
      missing,
      [],
      `unlabelled ${label}(s): ${missing.join(', ')}`,
    );
  });
};

assertEnumLabelled('category', CATEGORIES, CATEGORY_LABELS);
assertEnumLabelled('compliance cert', CERTS, CERT_LABELS);

test('every sources[] field key has a display label', () => {
  const unlabelled = SOURCE_FIELDS.filter((f) => sourceFieldLabel(f) === f);
  assert.deepEqual(unlabelled, [], `unlabelled field(s): ${unlabelled}`);
});

assertEnumLabelled('evidence level', EVIDENCE_LEVELS, EVIDENCE_LEVEL_LABELS);

test("unknown evidence renders as 'Not verified'", () => {
  assert.equal(evidenceLevelLabel('unknown'), 'Not verified');
  assert.equal(evidenceLevelLabel('contractual'), 'Contractual');
});

test('a renamed product displays as "Old (now New)"; others keep their name', () => {
  assert.equal(
    displayName({ name: 'X', renamed: { from: 'Old X', to: 'New X' } }),
    'Old X (now New X)',
  );
  assert.equal(displayName({ name: 'Plain' }), 'Plain');
});

test('a name a product carried in between stays findable', () => {
  const renamed = { from: 'Old X', to: 'New X', between: 'Middle X' };
  assert.deepEqual(alternateNames({ name: 'Old X', renamed }), [
    'New X',
    'Middle X',
  ]);
  assert.equal(
    renameLine(renamed),
    'Old X is now New X. In between it was called Middle X',
  );
  assert.equal(
    renameLine({ from: 'Old X', to: 'New X' }),
    'Old X is now New X',
  );
});

// Simon, 2 Jan 2027: reserved capacity was called dedicated on pages whose sources never say so.
const SEPARATE = /dedicated|single-tenant|private|isolated/i;
const profiles = vendors.map((v) => v.data);

test('reserved throughput is never called dedicated, private or isolated', () => {
  assert.doesNotMatch(CATEGORY_LABELS['hyperscaler-dedicated'], SEPARATE);
  const reserved = profiles.filter((v) =>
    /-throughput$/.test(v.isolation?.level),
  );
  assert.ok(reserved.length > 2);
  for (const v of reserved) {
    assert.doesNotMatch(v.tagline, SEPARATE, v.slug);
    assert.notEqual(v.category, 'dedicated-gpu', v.slug);
  }
});

test('every group has one meaning, and both readers are asked with it', () => {
  assert.deepEqual(
    Object.keys(CATEGORY_MEANINGS).sort(),
    [...CATEGORIES].sort(),
  );
  for (const [slug, means] of Object.entries(CATEGORY_MEANINGS))
    assert.ok(question('category').includes(`${slug} = ${means}`), slug);
});

test('only software the customer runs is in the self-hosted group', () => {
  const nim = profiles.find((v) => v.slug === 'nvidia-nim');
  assert.equal(nim.category, 'self-hosted-software');
  assert.ok(!nim.deployment_models.includes('dedicated-endpoints'));
});

// Simon, 2 Jan 2027: the group is about the hardware, whatever the chip.
test('dedicated hardware includes Infercom, and its title does not promise GPUs', () => {
  assert.equal(CATEGORY_LABELS['dedicated-gpu'], 'Dedicated hardware');
  const infercom = profiles.find((v) => v.slug === 'infercom');
  assert.equal(infercom.category, 'dedicated-gpu');
  assert.match(vendorTitle(infercom), /dedicated hardware/);
  assert.doesNotMatch(vendorTitle(infercom), /GPU/);
});

test("Amazon's pages never say this capacity is reserved, so no page of ours does", () => {
  const aws = profiles.find((v) => v.slug === 'aws-bedrock-provisioned');
  assert.equal(aws.isolation.level, 'provisioned-throughput');
  assert.doesNotMatch(
    JSON.stringify([aws.tagline, aws.notes, aws.pricing]),
    /reserv/i,
  );
  const files = [
    'src/content/guides/bedrock-provisioned-throughput.md',
    'data/search-overrides.yaml',
    ...readdirSync('src/content/pairs')
      .filter((f) => f.includes('aws-bedrock-provisioned'))
      .map((f) => join('src/content/pairs', f)),
  ];
  assert.ok(files.length > 6);
  for (const f of files)
    for (const s of readFileSync(f, 'utf8').split(/(?<=\.)\s+|\n\n/))
      if (/bedrock|aws|amazon|^both\b/i.test(s))
        assert.doesNotMatch(
          s,
          /reserves? |reserved (capacity|bedrock|throughput)/i,
          `${f}: ${s}`,
        );
});
