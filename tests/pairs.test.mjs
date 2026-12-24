// Written pair analysis and the index override list move together: a
// low-scoring compare page is only indexed once it has sourced, pair-specific
// content (AUDIT.md 2.3), and every analysis file belongs to an indexed pair.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  comparePath,
  INDEX_OVERRIDES,
  pairIsIndexable,
} from '../src/lib/compare.mjs';
import { pairFacts, staleFacts } from '../src/lib/pair-facts.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';
import { pairSchema } from '../src/schemas/pair.mjs';

const dir = 'src/content/pairs';
const pairs = readdirSync(dir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const text = readFileSync(join(dir, f), 'utf8');
    const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    return { file: f, data: m ? parse(m[1]) : {}, body: m ? m[2] : '' };
  });
const vendorSlugs = new Set(
  readdirSync('src/content/vendors').map((f) => f.replace(/\.yaml$/, '')),
);

const vendors = readVendors();
const vendor = (slug) => vendors.find((v) => v.slug === slug);

test('every index override has written analysis', () => {
  const written = new Set(pairs.map((p) => p.data.pair));
  for (const p of INDEX_OVERRIDES.index) assert.ok(written.has(p), p);
});

// Written analysis never brings a page into search by itself: it goes on pages that qualify already.
test('written analysis only sits on pages that are indexed', () => {
  for (const { data } of pairs) {
    const [a, b] = data.pair.split('-vs-').map(vendor);
    assert.ok(pairIsIndexable(a, b), data.pair);
  }
});

test('every comparison records the facts it was written from', () => {
  for (const { file, data } of pairs)
    assert.deepEqual(
      Object.keys(data.facts ?? {}).sort(),
      data.pair.split('-vs-').sort(),
      file,
    );
});

test('a change in the data is caught, and named', () => {
  const a = vendor('modal');
  const b = vendor('runpod');
  const pair = {
    pair: 'modal-vs-runpod',
    facts: { modal: pairFacts(a), runpod: pairFacts(b) },
  };
  assert.deepEqual(staleFacts(pair, [a, b]), []);
  const moved = {
    ...a,
    sovereignty: { ...a.sovereignty, data_residency_guarantee: 'stated' },
  };
  assert.deepEqual(staleFacts(pair, [moved, b]), [
    'modal data_residency was "contractual", now "stated"',
  ]);
  const lost = { ...b, compliance: b.compliance.slice(1) };
  assert.match(staleFacts(pair, [a, lost])[0], /^runpod certifications was/);
  assert.deepEqual(staleFacts({ pair: 'modal-vs-runpod' }, [a, b]), [
    'modal has no recorded facts',
    'runpod has no recorded facts',
  ]);
});

test('pair files validate, are canonical and name real vendors', () => {
  for (const { file, data } of pairs) {
    const res = pairSchema.safeParse(data);
    assert.ok(res.success, `${file}: ${JSON.stringify(res.error?.issues)}`);
    assert.equal(file, `${data.pair}.md`);
    const [a, b] = data.pair.split('-vs-');
    assert.ok(vendorSlugs.has(a) && vendorSlugs.has(b), data.pair);
    assert.equal(
      comparePath(a, b),
      `/compare/${data.pair}/`,
      'canonical order',
    );
  }
});

test('analysis links both vendor profiles and cites every listed source', () => {
  for (const { file, data, body } of pairs) {
    const [a, b] = data.pair.split('-vs-');
    assert.ok(body.includes(`/vendors/${a}/`), `${file} links ${a}`);
    assert.ok(body.includes(`/vendors/${b}/`), `${file} links ${b}`);
    for (const s of data.sources) {
      assert.ok(body.includes(s.url), `${file} cites ${s.url} in the text`);
    }
  }
});

test('pair schema rejects a stale last_verified', () => {
  const res = pairSchema.safeParse({
    pair: 'a-vs-b',
    last_verified: '2026-10-22',
    sources: [{ url: 'https://example.com', verified: '2026-10-01' }],
  });
  assert.equal(res.success, false);
});

// Simon, 19 Dec 2026: a pair is indexed only with a short sourced verdict on who
// each option suits. Analyses checked from that date on must carry one.
const sentences = (t) =>
  t.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).length;

test('analyses checked from 19 Dec 2026 carry a verdict of two or three sentences', () => {
  for (const { file, data } of pairs) {
    if (data.last_verified < '2026-12-19') continue;
    assert.ok(data.verdict, `${file} needs a verdict`);
    const n = sentences(data.verdict);
    assert.ok(n >= 2 && n <= 3, `${file}: verdict has ${n} sentences`);
  }
});

test('the searched pairs from the keyword map are indexed', () => {
  for (const pair of [
    'baseten-vs-modal',
    'databricks-model-serving-vs-together-ai',
    'modal-vs-runpod',
  ]) {
    assert.ok(INDEX_OVERRIDES.index.includes(pair), pair);
  }
});
