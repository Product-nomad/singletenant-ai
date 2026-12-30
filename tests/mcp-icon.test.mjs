// The icon in server.json (the MCP registry entry) and on the Server Card is the site's own, and really is what it says.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import sharp from 'sharp';
import worker from '../worker/index.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url));
const { icons } = JSON.parse(read('server.json'));

test('server.json lists the site icon, as PNG (every client must show it) and SVG', async () => {
  assert.deepEqual(
    icons.map((i) => i.mimeType),
    ['image/png', 'image/svg+xml'],
  );
  for (const i of icons) {
    assert.ok(i.src.startsWith('https://singletenant.ai/'), i.src);
    const file = `public${new URL(i.src).pathname}`;
    const { format, width, height } = await sharp(read(file)).metadata();
    assert.equal(`image/${format}`, i.mimeType.replace('+xml', ''));
    assert.deepEqual(
      i.sizes,
      format === 'svg' ? ['any'] : [`${width}x${height}`],
    );
  }
  assert.match(
    read('src/layouts/BaseLayout.astro').toString(),
    /rel="icon" href="\/favicon\.svg"/,
  );
});

test('the Server Card shows the same icons', async () => {
  const res = await worker.fetch(
    new Request('https://singletenant.ai/mcp/server-card'),
    {},
    { waitUntil() {}, passThroughOnException() {} },
  );
  assert.deepEqual((await res.json()).icons, icons);
});
