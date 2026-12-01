// Guard for the 1 Dec 2026 layout-shift fix: the matrix filter bar ships
// hidden (no-JS readers never see dead controls) and must be revealed by an
// inline script right after it, during parsing, not by the deferred module
// script, which moved the whole table down after first paint (CLS 0.40).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('the filter bar is revealed inline, straight after the form', () => {
  const src = readFileSync('src/components/VendorMatrix.astro', 'utf8');
  assert.match(src, /<form[^>]*data-matrix-filters[^>]*hidden>/);
  assert.match(
    src,
    /<\/form>\s*\{\/\*[\s\S]*?\*\/\}\s*<script is:inline>document\.currentScript\.previousElementSibling\.hidden = false;<\/script>/,
  );
});
