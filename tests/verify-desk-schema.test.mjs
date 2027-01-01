import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  applyConfirmations,
  collectUnits,
  dropSource,
} from '../src/lib/verify-desk.mjs';
import { vendorSchema } from '../src/schemas/vendor.mjs';

// The desk may confirm any one claim and not its neighbours. Whatever it writes must still pass the site's own check,
// or its pull request can never merge (found in the January 2027 rehearsal, 24 Dec 2026).
test('confirming any answer or any one of its sources, or taking one off, leaves a valid vendor file', () => {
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
    const before = text.get(c.file);
    const valid = (out, what) => {
      const r = vendorSchema.safeParse(parse(out));
      assert.ok(r.success, `${c.id}, ${what}: ${r.error?.issues[0]?.message}`);
      checked++;
    };
    valid(applyConfirmations(before, [c], '2099-01-01'), 'confirmed');
    for (const { index, url } of c.rows) {
      const dated = c.rows.map((r) => r.index).filter((i) => i !== index);
      const rest = applyConfirmations(
        before,
        [{ ...c, dated: dated.length ? dated : [index] }],
        '2099-01-01',
      );
      valid(rest, `all but ${url}`);
      const out = dropSource(rest, c.field, url, '2099-01-01');
      valid(out, `without ${url}`);
      const left = parse(out).sources;
      assert.equal(
        left.length,
        parse(before).sources.length - (dated.length ? 1 : 0),
      );
    }
  }
  assert.ok(checked > 300);
});
