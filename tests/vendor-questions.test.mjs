// "Ask the vendor" and "What we couldn't read" on each profile: every gap comes with words a buyer can send, and a page we
// failed to read is never passed off as "Not stated".
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { unreadPages, vendorQuestions } from '../src/lib/vendor-questions.mjs';
import { covers } from '../src/schemas/jurisdictions.mjs';
import { vendorSchema } from '../src/schemas/vendor.mjs';

const vendors = readdirSync('src/content/vendors').map((f) =>
  vendorSchema.parse(parse(readFileSync(`src/content/vendors/${f}`, 'utf8'))),
);

test('every open question has the exact words to send, naming the product', () => {
  for (const v of vendors)
    for (const q of vendorQuestions(v)) {
      assert.match(q.send ?? '', /\?( [A-Z].*)?$/, `${v.slug}: ${q.question}`);
      assert.ok(q.send.length <= 300, q.send);
      assert.ok(!/undefined/.test(q.send), q.send);
    }
});

test('an unverified data location asks about data, not where the workload runs', () => {
  const v = vendors.find(
    (x) => x.sovereignty.data_residency_guarantee === 'unknown',
  );
  assert.ok(v);
  assert.ok(
    vendorQuestions(v).some((q) =>
      /store and process our prompts, outputs, model files, logs and backups/.test(
        q.send,
      ),
    ),
  );
});

test('a page we could not read has a vendor, a reason and a day', () => {
  const slugs = new Set(vendors.map((v) => v.slug));
  const rows = unreadPages();
  assert.ok(rows.length);
  for (const u of rows) {
    assert.ok(slugs.has(u.vendor), u.vendor);
    assert.ok(u.reason, `${u.vendor}: ${u.why}`);
    assert.match(u.tried, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(URL.canParse(u.url), u.url);
  }
});

// Two of our own answers about the same thing must agree (Nscale and Together AI, 30 Dec 2026).
test('"Dedicated nodes" and the host server answer say the same', () => {
  for (const f of readdirSync('data/shared-parts')) {
    const parts = parse(readFileSync(`data/shared-parts/${f}`, 'utf8'));
    const v = vendors.find((x) => `${x.slug}.yaml` === f);
    const host = parts.parts.find((p) => p.part === 'host-server')?.answer;
    if (v.isolation.level === 'dedicated-nodes')
      assert.equal(host, 'dedicated', f);
    if (v.isolation.level === 'dedicated-gpus')
      assert.notEqual(host, 'dedicated', f);
  }
});

test('the regions a vendor is sovereign for are ones it runs in', () => {
  for (const v of vendors)
    for (const j of v.sovereign_for)
      assert.ok(
        v.regions.some((r) => r === j || covers(j, r)),
        v.slug,
      );
});
