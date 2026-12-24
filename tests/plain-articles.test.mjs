import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';

// The desks may only write plain Markdown, never .mdx (it runs code in the build). A page kept as .mdx could not be
// corrected or updated by any of them.
test('every article and guide is plain Markdown', () => {
  for (const dir of ['src/content/articles', 'src/content/guides'])
    assert.deepEqual(
      readdirSync(dir).filter((f) => !f.endsWith('.md')),
      [],
    );
});
