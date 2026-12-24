// GPU pricing sheets (data/pricing/<vendor>.yaml): the first slice of the
// pricing tracker. Prices are stored as published; per-GPU-hour is derived.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { loadPricingSheets, perGpuHour } from '../src/lib/pricing.mjs';
import { pricingSheetSchema } from '../src/schemas/pricing.mjs';

const source = 'https://example.com/pricing';
const sheet = (offer = {}) => ({
  vendor: 'alpha',
  checked: '2026-12-19',
  currency: 'USD',
  sources: [{ url: source, covers: 'GPU rates' }],
  offers: [
    {
      gpu: 'H100 SXM',
      vram: '80 GB',
      deployment: 'dedicated',
      price: 4.39,
      per: 'hour',
      source,
      ...offer,
    },
  ],
});

test('a well-formed sheet validates and defaults to one GPU per unit', () => {
  const res = pricingSheetSchema.safeParse(sheet());
  assert.ok(res.success, JSON.stringify(res.error?.issues));
  assert.equal(res.data.offers[0].gpus, 1);
});

test('an offer must cite one of the sheet sources', () => {
  const res = pricingSheetSchema.safeParse(
    sheet({ source: 'https://example.com/other' }),
  );
  assert.equal(res.success, false);
});

test('unknown deployment types and units are rejected', () => {
  assert.equal(
    pricingSheetSchema.safeParse(sheet({ deployment: 'x' })).success,
    false,
  );
  assert.equal(
    pricingSheetSchema.safeParse(sheet({ per: 'day' })).success,
    false,
  );
});

test('perGpuHour normalises seconds, minutes and multi-GPU instances', () => {
  assert.equal(perGpuHour({ price: 0.001192, per: 'second', gpus: 1 }), 4.29);
  assert.equal(perGpuHour({ price: 0.10833, per: 'minute', gpus: 1 }), 6.5);
  assert.equal(perGpuHour({ price: 64.56, per: 'hour', gpus: 8 }), 8.07);
});

test('every sheet in data/pricing validates, names a real vendor and its file', () => {
  const vendors = new Set(
    readdirSync('src/content/vendors').map((f) => f.replace(/\.yaml$/, '')),
  );
  const sheets = loadPricingSheets();
  assert.ok(sheets.size >= 4, `expected at least 4 sheets, got ${sheets.size}`);
  for (const [slug, s] of sheets) {
    assert.equal(s.vendor, slug);
    assert.ok(vendors.has(slug), `${slug} is not a vendor`);
  }
});
