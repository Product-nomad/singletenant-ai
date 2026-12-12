// /version.txt reports the commit the live site was built from, so the autopilot can tell a deploy is live before it
// smoke-tests it (ops/README.md, "After every merge").
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCommit } from '../src/lib/build-version.mjs';

const SHA = 'a'.repeat(40);
const OTHER = 'b'.repeat(40);

test('uses the commit Cloudflare Workers Builds is building', () => {
  assert.equal(
    buildCommit({ WORKERS_CI_COMMIT_SHA: SHA }, () => OTHER),
    SHA,
  );
});

test('falls back to git HEAD outside Cloudflare (CI, local builds)', () => {
  assert.equal(
    buildCommit({}, () => `${OTHER}\n`),
    OTHER,
  );
});

test('never prints something that is not a full commit SHA', () => {
  assert.equal(
    buildCommit({ WORKERS_CI_COMMIT_SHA: 'main' }, () => 'not-a-sha'),
    'unknown',
  );
  assert.equal(
    buildCommit({}, () => {
      throw new Error('no git');
    }),
    'unknown',
  );
});
