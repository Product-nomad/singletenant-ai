import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { applyConfirmations, collectUnits } from '../src/lib/verify-desk.mjs';
import { vendorSchema } from '../src/schemas/vendor.mjs';

// The desk may confirm any one claim and not its neighbours. Whatever it writes must still pass the site's own check,
// or its pull request can never merge (found in the January 2027 rehearsal, 24 Dec 2026).
test('confirming any single claim leaves a valid vendor file', () => {
  const dir = 'src/content/vendors';
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => ({
      path: `${dir}/${f}`,
      kind: 'vendor',
      text: readFileSync(`${dir}/${f}`, 'utf8'),
    }));
  const text = new Map(files.map((f) => [f.path, f.text]));
  let checked = 0;
  for (const c of collectUnits(files).flatMap((u) => u.claims)) {
    const out = applyConfirmations(text.get(c.file), [c], '2099-01-01');
    const r = vendorSchema.safeParse(parse(out));
    assert.ok(r.success, `${c.id}: ${r.error?.issues[0]?.message}`);
    checked++;
  }
  assert.ok(checked > 300);
});
