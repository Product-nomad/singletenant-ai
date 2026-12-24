// The Content Signal in robots.txt and the policy text that explains it must say the same thing.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const robots = readFileSync('public/robots.txt', 'utf8');
const policy = readFileSync('src/pages/editorial-policy.astro', 'utf8');
const signal = /^Content-Signal:\s*(.+)$/m.exec(robots)?.[1].trim();

test('robots.txt allows search, AI input and AI training', () => {
  assert.equal(signal, 'search=yes, ai-input=yes, ai-train=yes');
});

test('the editorial policy quotes the same signal as robots.txt', () => {
  assert.ok(
    policy.includes(`<code>${signal}</code>`),
    'policy must quote the live signal',
  );
  assert.doesNotMatch(
    policy,
    /ai-train=no|do not consent to the content being used to train/,
  );
});
