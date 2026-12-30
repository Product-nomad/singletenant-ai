import assert from 'node:assert/strict';
import { test } from 'node:test';
import { datasetRecords } from '../src/lib/dataset.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';
import {
  compareVendors,
  getChanges,
  getVendor,
  searchVendors,
  vendorFacts,
} from '../worker/mcp-tools.mjs';

// The same records /data/vendors.json publishes.
const dataset = {
  vendors: datasetRecords(
    readVendors('src/content/vendors').map((data) => ({ data })),
  ),
};
const names = (list) => list.map((v) => v.name);

test('every fact carries an evidence level, a source URL, a check date and the profile URL', () => {
  for (const v of dataset.vendors) {
    for (const f of vendorFacts(v)) {
      assert.ok(f.evidence_level, `${v.slug} ${f.field}`);
      assert.equal(f.profile_url, `https://singletenant.ai/vendors/${v.slug}/`);
      if (f.known && f.field !== 'sovereign_for') {
        assert.match(f.source_url ?? '', /^https:\/\//, `${v.slug} ${f.field}`);
        assert.match(
          f.checked ?? '',
          /^\d{4}-\d{2}-\d{2}$/,
          `${v.slug} ${f.field}`,
        );
      }
    }
  }
});

test('search keeps unknowns apart from matches and non-matches, and accounts for every vendor', () => {
  const r = searchVendors(dataset, { region: 'GB', certification: 'ISO27001' });
  assert.equal(
    r.matches.length +
      r.service_or_company_matches.length +
      r.unknown.length +
      r.non_matches,
    dataset.vendors.length,
  );
  for (const v of r.unknown) assert.ok(v.unknown_for.length > 0);
  // A certification the profile doesn't list is unconfirmed, never "does not hold".
  const noIso = dataset.vendors.filter(
    (v) => !v.compliance.some((c) => c.cert === 'ISO27001'),
  );
  const all = searchVendors(dataset, { certification: 'ISO27001' });
  const unclearIso = dataset.vendors.filter((v) =>
    v.compliance.some((c) => c.cert === 'ISO27001' && c.scope === 'unclear'),
  );
  assert.deepEqual(
    names(all.unknown).sort(),
    names([...noIso, ...unclearIso]).sort(),
  );
  assert.equal(all.non_matches, 0);
});

test('unknown data residency is unknown for an evidence filter, not a non-match', () => {
  const r = searchVendors(dataset, { evidence_level: 'stated' });
  const unknownResidency = dataset.vendors.filter(
    (v) => v.data_residency.level === 'unknown',
  );
  assert.deepEqual(names(r.unknown).sort(), names(unknownResidency).sort());
  const contractual = searchVendors(dataset, { evidence_level: 'contractual' });
  for (const v of contractual.matches)
    assert.equal(
      dataset.vendors.find((x) => x.slug === v.slug).data_residency.level,
      'contractual',
    );
});

test('evidence_level with a certification sets the minimum level for that certification', () => {
  const r = searchVendors(dataset, {
    certification: 'ISO27001',
    evidence_level: 'contractual',
  });
  for (const m of r.matches)
    assert.equal(
      m.facts.find((f) => f.field === 'compliance.ISO27001').evidence_level,
      'contractual',
    );
});

test('results are alphabetical, never ranked', () => {
  const r = searchVendors(dataset, {});
  assert.deepEqual(
    names(r.matches),
    names(r.matches)
      .slice()
      .sort((a, b) => a.localeCompare(b)),
  );
  assert.match(r.order, /never ranks or recommends/);
});

test('a vendor documenting only GLOBAL capacity is unknown for a country, not a match', () => {
  const v = structuredClone(dataset.vendors[0]);
  v.regions = ['GLOBAL'];
  const r = searchVendors({ vendors: [v] }, { region: 'GB' });
  assert.equal(r.unknown.length, 1);
  assert.throws(() => searchVendors(dataset, { region: 'XX' }), /region XX/);
});

test('get_vendor lists unknown facts; an unknown slug is an error naming the known ones', () => {
  assert.ok(
    getVendor(dataset, 'fireworks-ai').unknown_facts.includes('data_residency'),
  );
  const t = getVendor(dataset, 'together-ai');
  assert.equal(
    t.markdown_url,
    'https://singletenant.ai/vendors/together-ai.md',
  );
  assert.throws(() => getVendor(dataset, 'nope'), /Valid vendor slugs: .*civo/);
});

test('compare_vendors takes 2 to 4 vendors and fills gaps with unknown', () => {
  assert.throws(() => compareVendors(dataset, ['civo']), /2 to 4/);
  assert.throws(() => compareVendors(dataset, ['civo', 'civo']), /2 to 4/);
  assert.throws(
    () =>
      compareVendors(dataset, ['civo', 'modal', 'nebius', 'runpod', 'baseten']),
    /2 to 4/,
  );
  const c = compareVendors(dataset, ['civo', 'ovhcloud']);
  for (const row of c.facts)
    assert.deepEqual(Object.keys(row.by_vendor), ['civo', 'ovhcloud']);
  const c5 = c.facts.find((f) => f.field === 'compliance.C5');
  if (c5) assert.equal(c5.by_vendor.civo.value, 'unknown');
});

test('get_changes filters by date and vendor, newest first', () => {
  const changes = {
    changes: [
      { id: 'b', date: '2026-12-20', vendor: 'civo' },
      { id: 'a', date: '2026-12-01', vendor: 'modal' },
    ],
  };
  assert.deepEqual(
    getChanges(changes, { since: '2026-12-10' }).changes.map((c) => c.id),
    ['b'],
  );
  assert.equal(
    getChanges(changes, { since: '2026-01-01', vendor: 'modal' }).count,
    1,
  );
  assert.equal(
    getChanges(changes, { since: '2026-01-01', limit: 1 }).returned,
    1,
  );
});

test('a certification search lists product-scope matches apart from service and company ones, and unclear scope as unknown', () => {
  for (const cert of ['SOC2_TYPE2', 'ISO27001', 'FEDRAMP', 'GDPR_DPA']) {
    const r = searchVendors(dataset, { certification: cert });
    const scopeOf = (slug) =>
      dataset.vendors
        .find((v) => v.slug === slug)
        .compliance.find((c) => c.cert === cert)?.scope;
    for (const m of r.matches)
      assert.equal(scopeOf(m.slug), 'product', `${cert} ${m.slug}`);
    for (const m of r.service_or_company_matches)
      assert.ok(
        ['service', 'company'].includes(scopeOf(m.slug)),
        `${cert} ${m.slug}`,
      );
    for (const u of r.unknown.filter((x) => scopeOf(x.slug) === 'unclear'))
      assert.deepEqual(u.unknown_for, ['certification'], `${cert} ${u.slug}`);
    const listed = dataset.vendors.filter((v) => scopeOf(v.slug));
    assert.equal(
      r.matches.length +
        r.service_or_company_matches.length +
        r.unknown.filter((x) => scopeOf(x.slug) === 'unclear').length,
      listed.length,
      cert,
    );
    assert.match(r.scope_note, /product/);
  }
  // Each certification fact says what it covers.
  for (const v of dataset.vendors)
    for (const f of vendorFacts(v).filter((x) =>
      x.field.startsWith('compliance.'),
    ))
      assert.ok(
        ['product', 'service', 'company', 'unclear'].includes(f.scope),
        `${v.slug} ${f.field}`,
      );
});
