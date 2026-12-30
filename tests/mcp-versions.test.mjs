// The tool definitions can't change without a new version number. On 28 Dec 2026 get_changes gained a field while the
// server still said 1.3.0, so clients and registries that go by the version couldn't tell.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fingerprints, versionProblems } from '../src/lib/mcp-versions.mjs';
import worker from '../worker/index.mjs';

const json = (p) =>
  JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'));
const { version } = json('server.json');
const history = json('data/mcp-versions.json');

/** What a client gets from tools/list. */
async function liveTools() {
  const res = await worker.fetch(
    new Request('https://singletenant.ai/mcp', {
      method: 'POST',
      headers: {
        Host: 'singletenant.ai',
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': '2025-06-18',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    }),
    {},
    { waitUntil() {}, passThroughOnException() {} },
  );
  const text = await res.text();
  return JSON.parse(text.match(/^data: (\{.*)$/m)?.[1] ?? text).result.tools;
}
const tools = await liveTools();
const live = fingerprints(tools);

const git = (...args) =>
  execFileSync('git', args, {
    cwd: new URL('..', import.meta.url),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });

test('the version and history match the live tool definitions', () => {
  assert.deepEqual(
    versionProblems({ version, live, history, released: null }),
    [],
  );
});

test('versions already on main keep the definitions they had', (t) => {
  try {
    git('rev-parse', '--verify', 'origin/main');
  } catch {
    // GitHub fetches main; without it the check would pass on nothing.
    assert.ok(!process.env.GITHUB_ACTIONS, 'origin/main is needed');
    return t.skip('no origin/main here');
  }
  const path = 'data/mcp-versions.json';
  const released = git('ls-tree', '--name-only', 'origin/main', path).trim()
    ? JSON.parse(git('show', `origin/main:${path}`))
    : null;
  assert.deepEqual(versionProblems({ version, live, history, released }), []);
});

const edit = (name, change) =>
  fingerprints(tools.map((t) => (t.name === name ? change(t) : t)));
const check = (over) =>
  versionProblems({ version, live, history, released: history, ...over }).join(
    '\n',
  );

test('any change to a definition without a new version is caught', () => {
  const extra = (t) => {
    const copy = structuredClone(t);
    copy.outputSchema.properties.changes.items.properties.extra = {
      type: 'string',
    };
    return copy;
  };
  const changes = {
    'an output field, as on 28 December': edit('get_changes', extra),
    'the wording': edit('get_changes', (t) => ({ ...t, description: 'x' })),
    'an annotation': edit('get_changes', (t) => ({ ...t, annotations: {} })),
    'a tool removed': fingerprints(
      tools.filter((t) => t.name !== 'get_changes'),
    ),
  };
  for (const [what, now] of Object.entries(changes))
    assert.match(
      check({ live: now }),
      /without a new version: get_changes\./,
      what,
    );
  assert.match(
    check({ live: fingerprints([...tools, { name: 'new_tool' }]) }),
    /without a new version: new_tool\./,
  );
});

test('rewriting the fingerprint of a released version is caught', () => {
  const now = edit('get_changes', (t) => ({ ...t, description: 'x' }));
  const rewritten = [{ ...history[0], tools: now }, ...history.slice(1)];
  assert.match(
    check({ live: now, history: rewritten }),
    /already on main with other definitions \(get_changes\): use a new version/,
  );
  assert.match(check({ history: history.slice(0, -1) }), /was removed/);
});

test('a change with its own newer version passes, and an older number does not', () => {
  const now = edit('get_changes', (t) => ({ ...t, description: 'x' }));
  const as = (v) => ({
    live: now,
    version: v,
    history: [{ ...history[0], version: v, tools: now }, ...history],
  });
  assert.equal(check(as('99.0.0')), '');
  assert.match(check(as('0.9.0')), /isn't newer/);
  assert.match(check({ ...as('99.0.0'), version }), /server\.json says/);
});

test('key order is not a change', () => {
  const flip = (t) => Object.fromEntries(Object.entries(t).reverse());
  assert.deepEqual(fingerprints(tools.map(flip)), live);
});

test('every version says when and what, for the page', () => {
  for (const h of history) {
    assert.match(h.version, /^\d+\.\d+\.\d+$/);
    assert.match(h.date, /^\d{4}-\d\d-\d\d$/);
    assert.ok(h.summary.length > 20, h.version);
  }
});
