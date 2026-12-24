import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acceptQuality, prefersMarkdown } from '../src/lib/markdown-path.mjs';
import worker from '../worker/index.mjs';

// What real browsers send (Chrome/Edge, Firefox, Safari) and what agents send.
const BROWSERS = [
  'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
  'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  '*/*',
  '',
  undefined,
];

test('browsers always get HTML', () => {
  for (const a of BROWSERS) assert.equal(prefersMarkdown(a), false, String(a));
});

test('agents that rank markdown first get markdown; ties and wildcards get HTML', () => {
  assert.equal(prefersMarkdown('text/markdown'), true);
  assert.equal(prefersMarkdown('text/markdown, text/html;q=0.9'), true);
  assert.equal(
    prefersMarkdown('text/markdown;q=0.9, text/plain;q=0.8, */*;q=0.1'),
    true,
  );
  assert.equal(prefersMarkdown('text/html, text/markdown'), false);
  assert.equal(prefersMarkdown('text/markdown;q=0.5, text/html;q=0.5'), false);
  assert.equal(prefersMarkdown('text/markdown;q=0, */*'), false);
  assert.equal(prefersMarkdown('text/*, text/markdown;q=0.4'), false);
  assert.equal(prefersMarkdown('text/markdown;q=2'), false);
});

test('acceptQuality uses the most specific range', () => {
  assert.equal(
    acceptQuality('text/*;q=0.3, text/html;q=0.7, */*;q=0.1', 'text/html'),
    0.7,
  );
  assert.equal(acceptQuality('text/*;q=0.3, */*;q=0.1', 'text/markdown'), 0.3);
  assert.equal(acceptQuality('application/json', 'text/html'), 0);
});

test('a 10k adversarial Accept header is handled quickly', () => {
  const t = performance.now();
  prefersMarkdown(`${'text/markdown;q=0.1;'.repeat(500)}${','.repeat(5000)}`);
  assert.ok(performance.now() - t < 50);
});

// A fake ASSETS binding: two files.
const FILES = {
  '/vendors/modal/': {
    body: '<html>modal</html>',
    type: 'text/html; charset=utf-8',
  },
  '/vendors/modal.md': { body: '# Modal', type: 'application/octet-stream' },
};
const env = {
  ASSETS: {
    fetch: async (req) => {
      const f = FILES[new URL(req.url).pathname];
      return f
        ? new Response(f.body, { headers: { 'Content-Type': f.type } })
        : new Response('nf', { status: 404 });
    },
  },
};
const get = (path, accept) =>
  worker.fetch(
    new Request(`https://singletenant.ai${path}`, {
      headers: accept ? { Accept: accept } : {},
    }),
    env,
  );

test('the Worker negotiates, and marks both representations Vary: Accept', async () => {
  const html = await get('/vendors/modal/', BROWSERS[0]);
  assert.equal(await html.text(), '<html>modal</html>');
  assert.equal(html.headers.get('Vary'), 'Accept');
  const md = await get('/vendors/modal/', 'text/markdown');
  assert.equal(await md.text(), '# Modal');
  assert.equal(md.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.equal(md.headers.get('X-Robots-Tag'), 'noindex');
  assert.equal(md.headers.get('Vary'), 'Accept');
  assert.equal(md.headers.get('Content-Location'), '/vendors/modal.md');
});

test('.md files are typed and noindex; pages without a twin pass through untouched', async () => {
  const md = await get('/vendors/modal.md');
  assert.equal(md.headers.get('Content-Type'), 'text/markdown; charset=utf-8');
  assert.equal(md.headers.get('X-Robots-Tag'), 'noindex');
  const index = await get('/vendors/', 'text/markdown');
  assert.equal(index.status, 404);
  assert.equal(index.headers.get('Vary'), null);
  const missing = await get('/vendors/nope/', 'text/markdown');
  assert.equal(missing.status, 404);
});
