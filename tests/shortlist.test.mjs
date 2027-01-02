// The buyer shortlist (src/lib/shortlist.mjs), used by /shortlist/ and the MCP tool build_shortlist.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { changesSchema } from '../src/lib/changes.mjs';
import { datasetRecords } from '../src/lib/dataset.mjs';
import {
  buildShortlist,
  changedSince,
  fromHash,
  readRequirements,
  readSnapshot,
  toHash,
  toSnapshot,
} from '../src/lib/shortlist.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const E = { evidence_url: 'https://a.example/x', verified: '2026-12-20' };
const vendor = (over) => ({
  slug: 'a',
  name: 'A',
  profile_url: 'https://singletenant.ai/vendors/a/',
  last_verified: '2026-12-20',
  isolation: { level: 'dedicated-gpus', ...E },
  regions: ['GB'],
  parent_jurisdiction: 'GB',
  data_residency: { level: 'contractual', ...E },
  compliance: [],
  pricing: { model: 'Per hour', public: true, ...E },
  sources: [],
  ...over,
});
const one = (over, r) =>
  buildShortlist(
    { version: '2026-12-24', vendors: [vendor(over)] },
    r,
    '2026-12-24',
  ).vendors[0];
const cert = (over) => ({
  cert: 'ISO27001',
  level: 'contractual',
  scope: 'product',
  ...E,
  ...over,
});
const ISO = { certifications: ['ISO27001'] };

test('capacity in a region is not enough: the data commitment decides', () => {
  const r = { data_region: 'GB' };
  assert.equal(one({}, r).group, 'met');
  const none = {
    data_residency: { level: 'unknown', evidence_url: null, verified: null },
  };
  assert.equal(one(none, r).group, 'unconfirmed');
  const stated = { data_residency: { level: 'stated', ...E } };
  assert.equal(one(stated, r).group, 'met');
  assert.equal(
    one(stated, { ...r, contract_evidence_only: true }).group,
    'unconfirmed',
  );
  assert.equal(one({ regions: ['US'] }, r).group, 'not_met');
  for (const regions of [[], ['GLOBAL', 'US']])
    assert.equal(one({ regions }, r).group, 'unconfirmed');
});

test('an EU listing leaves one member country unconfirmed, and a member country counts for the EU', () => {
  assert.equal(
    one({ regions: ['EU'] }, { data_region: 'FR' }).group,
    'unconfirmed',
  );
  assert.equal(one({ regions: ['FR'] }, { data_region: 'EU' }).group, 'met');
});

test('a missing certification is unconfirmed, never a no', () => {
  const v = one({}, ISO);
  assert.equal(v.group, 'unconfirmed');
  assert.match(v.findings[0].finding, /Not verified/);
  assert.equal(v.findings[0].evidence[0].source_url, null);
  assert.match(v.questions[0], /ISO 27001/);
});

test('a certificate that does not name the product counts, says so, and asks for its scope', () => {
  const v = one({ compliance: [cert({ scope: 'company' })] }, ISO);
  assert.equal(v.group, 'met');
  assert.match(v.findings[0].finding, /doesn't name this product/);
  assert.match(v.findings[0].question, /scope statement/);
  assert.equal(
    one({ compliance: [cert({ scope: 'unclear', scope_note: 'x' })] }, ISO)
      .group,
    'unconfirmed',
  );
});

test('a condition is always shown and asked about', () => {
  const v = one(
    {
      compliance: [
        cert({ cert: 'HIPAA_BAA', condition: 'on Enterprise plans' }),
      ],
    },
    { certifications: ['HIPAA_BAA'] },
  );
  assert.match(v.findings[0].finding, /on Enterprise plans/);
  assert.match(v.findings[0].question, /on Enterprise plans/);
});

test('reserved throughput is not dedicated hardware', () => {
  const r = { dedicated_hardware: true };
  assert.equal(one({}, r).group, 'met');
  assert.equal(
    one({ isolation: { level: 'provisioned-throughput', ...E } }, r).group,
    'not_met',
  );
  assert.equal(
    one({ isolation: { level: 'reserved-throughput', ...E } }, r).group,
    'not_met',
  );
  assert.equal(
    one(
      { isolation: { level: 'unknown', evidence_url: null, verified: null } },
      r,
    ).group,
    'unconfirmed',
  );
});

test('parent company: wanted, avoided and unknown', () => {
  assert.equal(one({}, { parent_jurisdiction: 'GB' }).group, 'met');
  assert.equal(one({}, { parent_jurisdiction: 'EU' }).group, 'not_met');
  assert.equal(one({}, { avoid_parent_jurisdiction: 'US' }).group, 'met');
  assert.equal(
    one({ parent_jurisdiction: 'US' }, { avoid_parent_jurisdiction: 'US' })
      .group,
    'not_met',
  );
  assert.equal(
    one({ parent_jurisdiction: 'unknown' }, { avoid_parent_jurisdiction: 'US' })
      .group,
    'unconfirmed',
  );
});

test('typed requirements: what is plain is read, the rest is handed back', () => {
  const read = (s) => readRequirements(s);
  assert.deepEqual(read('UK data, HIPAA, dedicated hardware'), {
    requirements: {
      data_region: 'GB',
      dedicated_hardware: true,
      certifications: ['HIPAA_BAA'],
    },
    unread: [],
  });
  assert.deepEqual(read('no US parent; ISO 27001 and SOC 2').requirements, {
    avoid_parent_jurisdiction: 'US',
    certifications: ['SOC2_TYPE2', 'ISO27001'],
  });
  assert.deepEqual(read('EU-owned company').requirements, {
    parent_jurisdiction: 'EU',
  });
  // Never the opposite of what was typed, and "us" is a word.
  for (const s of [
    'no HIPAA',
    'not in the US',
    'contact us',
    'data in UK or US',
    'cheap',
    '<b>x</b>',
  ])
    assert.deepEqual(read(s), { requirements: {}, unread: [s] }, s);
  assert.deepEqual(
    read('UK data, EU data').unread,
    ['EU data'],
    'a second region is not silently dropped',
  );
  const t = Date.now();
  read('a '.repeat(50_000));
  assert.ok(Date.now() - t < 200);
});

test('a link brings the same requirements back, and only known values', () => {
  const r = {
    data_region: 'GB',
    avoid_parent_jurisdiction: 'US',
    certifications: ['ISO27001', 'HIPAA_BAA'],
    dedicated_hardware: true,
    contract_evidence_only: true,
  };
  assert.deepEqual(fromHash(`#${toHash(r)}`), r);
  assert.deepEqual(
    fromHash('#data=<script>&certs=NOPE.ISO27001&dedicated=yes&parent=APAC'),
    {
      certifications: ['ISO27001'],
    },
  );
});

test('on the real data: alphabetical, dated, every vendor once, every known fact with a source and a date', () => {
  const vendors = datasetRecords(readVendors().map((data) => ({ data })));
  const r = {
    data_region: 'EU',
    dedicated_hardware: true,
    certifications: ['ISO27001', 'HIPAA_BAA'],
    avoid_parent_jurisdiction: 'US',
    published_prices: true,
  };
  const s = buildShortlist({ version: 'v', vendors }, r, '2026-12-24');
  assert.equal(s.vendors.length, vendors.length);
  const names = s.vendors.map((v) => v.name);
  assert.deepEqual(
    names,
    [...names].sort((a, b) => a.localeCompare(b, 'en')),
  );
  for (const v of s.vendors) {
    assert.equal(v.findings.length, s.requirements.length);
    for (const f of v.findings) {
      assert.ok(f.finding && f.question, v.slug);
      if (f.status !== 'unconfirmed')
        assert.ok(
          f.evidence.some((e) => e.source_url && e.checked),
          `${v.slug} ${f.requirement}`,
        );
    }
  }
  assert.doesNotMatch(
    JSON.stringify(s)
      .replaceAll(s.order, '')
      .replace(/https:[^"]+/g, ''), // our words, not a vendor's addresses
    /\b(best|recommend|score|rank)/i,
  );
  assert.throws(
    () => buildShortlist({ version: 'v', vendors }, {}, 'x'),
    /at least one/,
  );
});

// ---------- a link that shows what has changed since it was made ----------
const vendors = datasetRecords(
  readVendors('src/content/vendors').map((data) => ({ data })),
);
const LOG = changesSchema.parse(
  parse(readFileSync('data/changes.yaml', 'utf8')),
);
const NEED = {
  data_region: 'EU',
  dedicated_hardware: true,
  certifications: ['ISO27001', 'HIPAA_BAA'],
};
const NOW = { version: 'v', vendors };
const link = (r, day) => `#${toHash(r)}&${toSnapshot(NOW, r, day)}`;

test('a link made today shows no change, and still opens as the same requirements', () => {
  for (const r of [
    NEED,
    { published_prices: true },
    { parent_jurisdiction: 'GB', avoid_parent_jurisdiction: 'US' },
  ]) {
    const hash = link(r, '2026-12-28');
    assert.deepEqual(toHash(fromHash(hash)), toHash(r));
    const d = changedSince(NOW, LOG, r, readSnapshot(hash), '2026-12-28');
    assert.deepEqual([d.changed, d.added, d.removed], [[], [], []]);
    assert.ok(hash.length < 1500);
  }
});

test('a link dated 20 December shows our corrections apart from vendor changes', () => {
  const then = readSnapshot(`#${toHash(NEED)}&made=2026-12-20`);
  const d = changedSince(NOW, LOG, NEED, then, '2026-12-28');
  const of = (cause) => d.changed.filter((c) => c.cause === cause);
  assert.deepEqual(
    of('vendor').map((c) => [c.name, c.date]),
    [['Together AI', '2026-12-24']],
  );
  assert.ok(of('record').length > 20);
  assert.equal(of(null).length, 0);
  for (const c of d.changed) assert.ok(c.date > '2026-12-20', c.name);
});

test('a changed fact, a new vendor and a removed vendor show; a re-check does not', () => {
  const hash = link(NEED, '2026-12-20');
  const [first, ...rest] = vendors;
  const recheck = { version: 'v', vendors: structuredClone(vendors) };
  for (const v of recheck.vendors)
    for (const c of v.compliance) c.verified = '2026-12-27';
  assert.deepEqual(
    changedSince(recheck, [], NEED, readSnapshot(hash), '2026-12-28').changed,
    [],
  );
  const moved = structuredClone(rest);
  const v = moved.find((x) => x.compliance.some((c) => c.cert === 'ISO27001'));
  v.compliance = v.compliance.filter((c) => c.cert !== 'ISO27001');
  const row = (over) => ({
    date: '2026-12-26',
    type: 'updated',
    vendor: v.slug,
    field: 'compliance.ISO27001',
    old: 'stated',
    new: null,
    source_url: 'https://a.example/x',
    cause: 'vendor',
    ...over,
  });
  const d = changedSince(
    { version: 'v', vendors: [...moved, { ...first, slug: 'brand-new' }] },
    [row(), row({ type: 'removed', vendor: first.slug, field: null })],
    NEED,
    readSnapshot(hash),
    '2026-12-28',
  );
  assert.equal(d.changed.length, 1);
  assert.equal(d.changed[0].cause, 'vendor');
  assert.equal(d.changed[0].now, 'unconfirmed');
  assert.equal(d.added.length, 1);
  assert.deepEqual(d.removed, [{ slug: first.slug, date: '2026-12-26' }]);
});

test('a damaged or old link still opens', () => {
  assert.equal(readSnapshot(`#${toHash(NEED)}`), null);
  assert.equal(readSnapshot(`#${toHash(NEED)}&made=2026-99-99&was=x`), null);
  assert.equal(readSnapshot('#made=2026-12-20'), null);
  const cut = readSnapshot(link(NEED, '2026-12-20').slice(0, -2));
  assert.deepEqual(cut, { made: '2026-12-20', vendors: null });
});
