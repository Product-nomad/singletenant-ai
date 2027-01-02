import assert from 'node:assert/strict';
import test from 'node:test';
import {
  blogNote,
  blogStatementsFor,
  blogStatementsSchema,
} from '../src/lib/blog-statements.mjs';
import { loadBlogStatements, loadNoEvidence } from '../src/lib/change-log.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const rows = loadBlogStatements();

test('every statement is a real vendor’s, and is not in its record as an answer', () => {
  const vendors = readVendors();
  for (const r of rows) {
    const v = vendors.find((x) => x.slug === r.vendor);
    assert.ok(v, r.vendor);
    assert.ok(
      !v.compliance.some((c) => c.cert === r.cert),
      `${r.vendor} ${r.cert}: the record has it now, so this row goes`,
    );
  }
});

test('only a blog or sales page belongs here, with its date and what it leaves out', () => {
  const ok = rows[0];
  for (const bad of [
    { ...ok, url: 'https://modal.com/legal/terms' },
    { ...ok, dated: undefined },
    { ...ok, leaves_out: [] },
    { ...ok, level: 'contractual' },
  ])
    assert.equal(blogStatementsSchema.safeParse([bad]).success, false);
});

test('a proven agreement replaces the blog’s words, and the open question says where it was seen', () => {
  const r = rows.find((x) => x.vendor === 'modal');
  assert.equal(blogStatementsFor(rows, 'modal', []).length, 1);
  assert.equal(
    blogStatementsFor(rows, 'modal', [{ cert: 'HIPAA_BAA' }]).length,
    0,
  );
  const open = loadNoEvidence().find(
    (l) => l.vendor === 'modal' && l.cert === 'HIPAA_BAA',
  );
  assert.equal(open.note, blogNote(r));
  assert.match(open.note, /4 September 2024/);
  assert.match(open.note, /Get it in writing/);
});
