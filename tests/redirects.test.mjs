// public/_redirects: every reverse-ordered compare pair reaches its canonical page, with or
// without the trailing slash (a slashless reverse pair 404'd on the live site, 12 Dec 2026).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareRedirects, pageRedirects } from '../src/lib/redirects.mjs';

const rules = compareRedirects(['zeta', 'acme', 'beta']);
const from = (path) => rules.find((r) => r.from === path);

test('a reverse pair redirects to the canonical page, with and without the slash', () => {
  for (const path of ['/compare/beta-vs-acme/', '/compare/beta-vs-acme']) {
    assert.deepEqual(from(path), {
      from: path,
      to: '/compare/acme-vs-beta/',
      status: 301,
    });
  }
});

test('canonical pages are never redirected (a rule would shadow the page)', () => {
  assert.equal(from('/compare/acme-vs-beta/'), undefined);
  assert.equal(from('/compare/acme-vs-zeta/'), undefined);
});

test('two rules per unordered pair', () => {
  assert.equal(rules.length, 2 * 3);
});

test('stays within Cloudflare static redirect limit (2000) at 40 vendors', () => {
  const slugs = Array.from(
    { length: 40 },
    (_, i) => `v${String(i).padStart(2, '0')}`,
  );
  assert.ok(compareRedirects(slugs).length < 2000);
});

// Retired or merged pages (retrofit desk, Simon 20 Dec 2026) redirect from data/redirects.yaml.

test('a retired page redirects to its replacement, with and without the slash', () => {
  const r = pageRedirects([
    {
      from: '/blog/old-piece/',
      to: '/guides/new-home/',
      date: '2026-12-20',
      reason: 'merged',
    },
  ]);
  assert.deepEqual(r, [
    { from: '/blog/old-piece/', to: '/guides/new-home/', status: 301 },
    { from: '/blog/old-piece', to: '/guides/new-home/', status: 301 },
  ]);
});

test('page redirects refuse a self-redirect, an outside target and a chain', () => {
  assert.throws(
    () => pageRedirects([{ from: '/blog/a/', to: '/blog/a/' }]),
    /itself/,
  );
  assert.throws(
    () => pageRedirects([{ from: '/blog/a/', to: 'https://evil.example/' }]),
    /site path/,
  );
  assert.throws(
    () =>
      pageRedirects([
        { from: '/blog/a/', to: '/blog/b/' },
        { from: '/blog/b/', to: '/guides/c/' },
      ]),
    /chain/,
  );
});
