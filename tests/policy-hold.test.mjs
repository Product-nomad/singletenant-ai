import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { promisify } from 'node:util';
import {
  heldFiles,
  holdState,
  movedOnMain,
  shownSince,
  wording,
} from '../src/lib/policy-hold.mjs';

const T0 = '2026-12-24T12:00:00Z';
const at = (h) => new Date(Date.parse(T0) + h * 3_600_000).toISOString();
const state = (names, over = {}) =>
  holdState({
    files: names.map((filename) => ({ filename })),
    openedAt: T0,
    seenAt: T0,
    now: at(1),
    ...over,
  });
const RULES =
  'editorial-policy methodology disclosure corrections privacy terms'
    .split(' ')
    .map((p) => `src/pages/${p}.astro`);
const SELF = [
  'src/lib/policy-hold.mjs',
  'scripts/policy-hold.mjs',
  '.github/workflows/policy-hold.yml',
];

test('every rule page, and the hold itself, is held', () => {
  for (const f of [...RULES, ...SELF]) {
    assert.ok(existsSync(f), `${f} exists`);
    assert.equal(state([f, 'data/changelog.yaml']).pass, false, f);
  }
});

test('other changes are not held', () => {
  const files = [
    'src/content/vendors/modal.yaml',
    'src/pages/about.astro',
    'docs/methodology.md',
    'src/content/articles/privacy.md',
  ];
  assert.equal(state(files).pass, true);
});

test('the hold ends by itself at 48 hours, not before', () => {
  assert.equal(state(RULES, { now: at(47.99) }).pass, false);
  assert.equal(state(RULES, { now: at(48) }).pass, true);
});

test('a new commit restarts the clock', () => {
  const s = state(RULES, { seenAt: at(47), now: at(49) });
  assert.equal(s.pass, false);
  assert.equal(s.until, at(95));
});

test('a commit seen before the pull request opened gains no time', () => {
  assert.equal(state(RULES, { seenAt: at(-100), now: at(1) }).pass, false);
});

test('a rule page renamed away is still held', () => {
  const files = [{ filename: 'docs/x.md', previous_filename: RULES[0] }];
  assert.deepEqual(heldFiles(files), [RULES[0]]);
});

test('a file list that may be cut short, or a bad date, holds', () => {
  assert.equal(
    state(Array.from({ length: 300 }, (_, i) => `a${i}`)).pass,
    false,
  );
  assert.equal(state(RULES, { seenAt: 'x', now: at(999) }).pass, false);
});

// The clock survives a commit only when not a word of the rule page moved (Simon, 1 Jan 2027).
const PAGE = 'src/pages/privacy.astro';
const FEAT = 'src/config/features.mjs';
const TEXT = {
  p1: "---\nimport { FEATURES } from '../config/features.mjs';\nimport BaseLayout from '../layouts/BaseLayout.astro';\n---\nWe keep nothing.",
  p2: "---\nimport { FEATURES } from '../config/features.mjs';\n---\nWe keep little.",
  f1: 'export const FEATURES = 1;',
  f2: 'export const FEATURES = 2;',
};
const words = (over = {}) =>
  wording(
    new Map(
      Object.entries({ [PAGE]: 'p1', [FEAT]: 'f1', ...over }).filter(
        ([, v]) => v,
      ),
    ),
    [PAGE],
    async (sha) => TEXT[sha] ?? '',
  );

test('bringing in main with the words unchanged keeps the clock', async () => {
  const before = await words();
  const after = await words({ 'data/changelog.yaml': 'new' });
  const seenAt = shownSince([
    { words: after, seenAt: at(49) },
    { words: before, seenAt: at(0) },
  ]);
  assert.equal(seenAt, at(0));
  assert.equal(state([PAGE], { seenAt, now: at(49) }).pass, true);
  assert.equal(state([PAGE], { seenAt, now: at(47) }).pass, false);
});

test('one different word restarts the clock, wherever it comes from', async () => {
  const before = await words();
  for (const change of [
    { [PAGE]: 'p2' },
    { [FEAT]: 'f2' }, // a file the page prints from
    { 'data/search-overrides.yaml': 'new' }, // the title and description Google shows
    { [PAGE]: undefined },
  ]) {
    const seenAt = shownSince([
      { words: await words(change), seenAt: at(49) },
      { words: before, seenAt: at(0) },
    ]);
    assert.equal(seenAt, at(49), JSON.stringify(change));
    assert.equal(state([PAGE], { seenAt, now: at(50) }).pass, false);
  }
});

test('words that were changed and changed back were not on show throughout', () => {
  const since = (middle) =>
    shownSince([
      { words: 'a', seenAt: at(40) },
      middle,
      { words: 'a', seenAt: at(0) },
    ]);
  assert.equal(since({ words: 'b', seenAt: at(20) }), at(40));
  assert.equal(since({ words: 'b', seenAt: null }), at(40)); // nobody saw it, but it breaks the run
  assert.equal(since({ words: null, seenAt: at(20) }), at(40)); // couldn't be read: no time gained
  assert.equal(since({ words: 'a', seenAt: null }), at(0));
});

test('words that cannot be read gain no time', () => {
  const chain = [
    { words: null, seenAt: at(49) },
    { words: null, seenAt: at(0) },
  ];
  assert.equal(shownSince(chain), at(49));
});

test('a rule page that changed on the live site since holds until it is combined', () => {
  const tree = (sha) => new Map([[PAGE, sha]]);
  assert.deepEqual(movedOnMain([PAGE], tree('a'), tree('a'), tree('b')), []);
  assert.deepEqual(movedOnMain([PAGE], tree('a'), tree('c'), tree('b')), [
    PAGE,
  ]);
  assert.deepEqual(movedOnMain([PAGE], tree('a'), tree('b'), tree('b')), []);
  const s = state([PAGE], { now: at(99), moved: [PAGE] });
  assert.equal(s.pass, false);
  assert.match(s.title, /changed on the live site/);
});

// The script itself, against a small made-up GitHub.
const run = async ({ headPage = 'p1', mainPage = 'p1', middle }) => {
  const now = Date.now();
  const ago = (h) => new Date(now - h * 3_600_000).toISOString();
  const commits = [
    { sha: 'one', parents: [{ sha: 'base' }] },
    ...(middle ? [{ sha: 'mid', parents: [{ sha: 'one' }] }] : []),
    { sha: 'two', parents: [{ sha: middle ? 'mid' : 'one' }, { sha: 'main' }] },
  ];
  const trees = {
    base: 'p0',
    main: mainPage,
    one: 'p1',
    mid: middle,
    two: headPage,
  };
  const seen = { one: ago(50) };
  const stub = `
    const d = ${JSON.stringify({ commits, trees, seen, page: PAGE, opened: ago(51) })};
    const reply = (p) => {
      if (p.startsWith('pulls')) return [{ number: 1, created_at: d.opened, head: { sha: 'two' } }];
      if (p.startsWith('compare')) return { files: [{ filename: d.page }], commits: d.commits, merge_base_commit: { sha: 'base' }, base_commit: { sha: 'main' } };
      if (p.startsWith('git/trees')) return { tree: [{ path: d.page, sha: d.trees[p.split('/')[2].split('?')[0]] }] };
      if (p.startsWith('git/blobs')) return { content: '' };
      const at = d.seen[p.split('/')[1]];
      return { check_runs: at ? [{ id: 1, app: { slug: 'github-actions' }, started_at: at, output: {} }] : [] };
    };
    globalThis.fetch = async (u, { method }) => {
      if (method !== 'GET') throw new Error('a dry run wrote');
      return { ok: true, json: async () => reply(u.split('/repos/a/b/')[1]) };
    };`;
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [
      '--import',
      `data:text/javascript,${encodeURIComponent(stub)}`,
      'scripts/policy-hold.mjs',
      '--dry',
    ],
    { env: { ...process.env, GITHUB_REPOSITORY: 'a/b' } },
  );
  return stdout;
};

test('the check, end to end: combined with main after 48 hours', async () => {
  const main = 'p0'; // main's own copy never moved
  assert.match(await run({ mainPage: main }), /success: 48-hour hold ended/);
  assert.match(
    await run({ mainPage: main, headPage: 'p2' }),
    /action_required: Held until/,
  );
  assert.match(
    await run({ mainPage: main, middle: 'p3' }),
    /action_required: Held until/,
  );
  assert.match(
    await run({ mainPage: 'p9' }),
    /action_required: Held: .* changed on the live site/,
  );
});
