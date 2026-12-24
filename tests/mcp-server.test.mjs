// The MCP server end to end through the Worker: both protocol eras, output schemas, annotations, errors, and the
// Server Card (SEP-2127) and AI Catalog that point to it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { z } from 'zod';
import { datasetRecords } from '../src/lib/dataset.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';
import { CERTS } from '../src/schemas/enums.mjs';
import worker from '../worker/index.mjs';
import { VERSION } from '../worker/mcp.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const vendors = datasetRecords(
  readVendors('src/content/vendors').map((data) => ({ data })),
);
const FILES = {
  '/data/vendors.json': { version: '2026-12-24', vendors },
  '/data/changes.json': { changes: parse(read('data/changes.yaml')) },
};
let limited = false;
const env = {
  ASSETS: {
    fetch: async (r) => {
      const f = FILES[new URL(r.url).pathname];
      return f ? Response.json(f) : new Response('nf', { status: 404 });
    },
  },
  MCP_RATE_LIMITER: { limit: async () => ({ success: !limited }) },
};
const ctx = { waitUntil() {}, passThroughOnException() {} };
const SITE = 'https://singletenant.ai';
const MODERN = '2026-07-28';
const LEGACY = '2025-06-18';

async function rpc(version, method, params = {}) {
  const modern = version === MODERN;
  const res = await worker.fetch(
    new Request(`${SITE}/mcp`, {
      method: 'POST',
      headers: {
        Host: 'singletenant.ai',
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': version,
        ...(modern && { 'Mcp-Method': method }),
        ...(modern && params.name && { 'Mcp-Name': params.name }),
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params: modern
          ? {
              ...params,
              _meta: {
                'io.modelcontextprotocol/protocolVersion': version,
                'io.modelcontextprotocol/clientInfo': {
                  name: 'test',
                  version: '1',
                },
                'io.modelcontextprotocol/clientCapabilities': {},
              },
            }
          : params,
      }),
    }),
    env,
    ctx,
  );
  const text = await res.text();
  const data = text.match(/^data: (\{.*)$/m)?.[1] ?? text;
  const out = JSON.parse(data);
  assert.ok(out.result, `${method}: ${data.slice(0, 300)}`);
  return out.result;
}
const call = (name, args, version = LEGACY) =>
  rpc(version, 'tools/call', { name, arguments: args });
const errorOf = async (name, args, version) => {
  const r = await call(name, args, version);
  assert.equal(r.isError, true, `${name} ${JSON.stringify(args)}`);
  assert.equal(r.structuredContent, undefined);
  return r.content[0].text;
};

const TOOLS = [
  'build_shortlist',
  'compare_vendors',
  'get_changes',
  'get_vendor',
  'search_vendors',
];

for (const version of [MODERN, LEGACY]) {
  test(`${version}: all five tools have an output schema and are marked read-only`, async () => {
    const { tools } = await rpc(version, 'tools/list');
    assert.deepEqual(tools.map((t) => t.name).sort(), TOOLS);
    for (const t of tools) {
      assert.equal(t.outputSchema?.type, 'object', t.name);
      assert.ok(t.outputSchema.required.length > 0, t.name);
      // Clients on SDK v1 fail on either of these; 1.22 loses every tool.
      assert.doesNotMatch(
        JSON.stringify(t.outputSchema),
        /"\$schema"|"additionalProperties":\{\}/,
        t.name,
      );
      assert.ok(t.title, t.name);
      assert.deepEqual(
        [
          t.annotations.readOnlyHint,
          t.annotations.destructiveHint,
          t.annotations.idempotentHint,
          t.annotations.openWorldHint,
        ],
        [true, false, true, false],
        t.name,
      );
    }
    // The valid options are in the input schema too, so an agent sees them before it calls.
    const search = tools.find((t) => t.name === 'search_vendors').inputSchema;
    assert.deepEqual(search.properties.certification.enum, CERTS);
    assert.ok(search.properties.region.enum.includes('GB'));
    assert.equal(search.additionalProperties, false);
  });

  test(`${version}: results are structured, match the published schema and keep the same text`, async () => {
    const { tools } = await rpc(version, 'tools/list');
    const schema = Object.fromEntries(
      tools.map((t) => [t.name, z.fromJSONSchema(t.outputSchema)]),
    );
    const calls = [
      ['search_vendors', {}],
      ...CERTS.map((certification) => ['search_vendors', { certification }]),
      ['search_vendors', { region: 'EU', evidence_level: 'stated' }],
      ...vendors.map((v) => ['get_vendor', { slug: v.slug }]),
      ['compare_vendors', { slugs: ['civo', 'ovhcloud', 'modal'] }],
      ['get_changes', { since: '2026-01-01', limit: 500 }],
      ['get_changes', { since: '2026-01-01', vendor: 'civo' }],
      [
        'build_shortlist',
        {
          data_region: 'GB',
          dedicated_hardware: true,
          certifications: ['HIPAA_BAA'],
        },
      ],
      [
        'build_shortlist',
        {
          certifications: CERTS,
          avoid_parent_jurisdiction: 'US',
          contract_evidence_only: true,
          published_prices: true,
        },
      ],
    ];
    for (const [name, args] of calls) {
      const r = await call(name, args, version);
      const label = `${name} ${JSON.stringify(args)}`;
      assert.ok(!r.isError, `${label}: ${r.content[0].text.slice(0, 300)}`);
      const parsed = schema[name].safeParse(r.structuredContent);
      assert.ok(parsed.success, `${label}: ${parsed.error}`);
      assert.equal(r.content.length, 1);
      assert.equal(
        r.content[0].text,
        JSON.stringify(r.structuredContent, null, 1),
      );
    }
  });

  test(`${version}: a bad filter is an error that lists the valid options`, async () => {
    const e = (args) => errorOf('search_vendors', args, version);
    assert.match(await e({ certification: 'ISO9001' }), /"ISO9001".*ISO27001/);
    assert.match(await e({ region: 'UK' }), /"UK".*GB \(United Kingdom\)/);
    assert.match(await e({ category: 'gpu' }), /"gpu".*managed-selfhost/);
    assert.match(await e({ isolation: 'vm' }), /"vm".*dedicated-nodes/);
    assert.match(await e({ evidence_level: 'any' }), /"any".*contractual/);
    // An area is not a jurisdiction.
    assert.match(await e({ parent_jurisdiction: 'APAC' }), /"APAC".*US/);
    // A misspelt filter used to be ignored, which returned every vendor.
    assert.match(await e({ cert: 'ISO27001' }), /"cert".*certification/);
    // Every problem at once.
    const both = await e({ region: 'UK', category: 'gpu' });
    assert.match(both, /"UK"/);
    assert.match(both, /"gpu"/);
  });

  test(`${version}: an unknown vendor is an error that lists every slug`, async () => {
    const all = vendors.map((v) => v.slug);
    for (const [name, args] of [
      ['get_vendor', { slug: 'nope' }],
      ['get_vendor', { slug: 'AWS Bedrock' }],
      ['compare_vendors', { slugs: ['civo', 'nope'] }],
      ['get_changes', { since: '2026-12-01', vendor: 'nope' }],
    ]) {
      const text = await errorOf(name, args, version);
      for (const slug of all) assert.ok(text.includes(slug), `${name} ${slug}`);
    }
    const two = await errorOf(
      'compare_vendors',
      { slugs: ['nope', 'nada'] },
      version,
    );
    assert.match(two, /"nope", "nada"/);
  });
}

test('missing or impossible arguments say what is wanted', async () => {
  assert.match(await errorOf('get_vendor', {}), /slug is required/);
  assert.match(
    await errorOf('get_changes', {}),
    /since is required.*YYYY-MM-DD/,
  );
  assert.match(
    await errorOf('get_changes', { since: '2026-13-99' }),
    /"2026-13-99".*YYYY-MM-DD/,
  );
  assert.match(await errorOf('compare_vendors', { slugs: ['civo'] }), /2 to 4/);
  assert.match(
    await errorOf('get_changes', { since: '2026-12-01', limit: 501 }),
    /1 to 500/,
  );
});

test('an error repeats at most a short piece of what was sent', async () => {
  const text = await errorOf('search_vendors', { region: 'x'.repeat(5000) });
  assert.ok(text.length < 600, String(text.length));
});

test('the log line never holds free text sent as a vendor name', async () => {
  const lines = [];
  const log = console.log;
  console.log = (l) => lines.push(l);
  try {
    await call('get_vendor', { slug: 'Jane Doe, 1 High St' });
    await call('get_vendor', { slug: 'civo' });
  } finally {
    console.log = log;
  }
  assert.equal(lines.length, 2);
  assert.ok(!lines.join().includes('Jane'));
  assert.match(lines[1], /"slug":"civo"/);
});

const get = (path, init) =>
  worker.fetch(new Request(`${SITE}${path}`, init), env, ctx);

test('the Server Card follows SEP-2127 and agrees with the live server and server.json', async () => {
  const res = await get('/mcp/server-card', {
    headers: { Accept: 'application/mcp-server-card+json' },
  });
  assert.equal(res.status, 200);
  assert.equal(
    res.headers.get('Content-Type'),
    'application/mcp-server-card+json',
  );
  const card = await res.json();
  assert.equal(
    card.$schema,
    'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  );
  assert.match(card.name, /^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
  assert.ok(card.description.length <= 100);
  // No tools: the spec leaves them to tools/list.
  assert.equal(card.tools, undefined);
  const registry = JSON.parse(read('server.json'));
  for (const k of ['name', 'version', 'title', 'description', 'websiteUrl'])
    assert.equal(card[k], registry[k], k);
  assert.equal(card.version, VERSION);
  assert.equal(card.remotes.length, 1);
  assert.equal(card.remotes[0].url, `${SITE}/mcp`);
  assert.equal(card.remotes[0].type, 'streamable-http');

  const versions = card.remotes[0].supportedProtocolVersions;
  assert.ok(versions.includes(MODERN) && versions.includes(LEGACY));
  const same = (info) => {
    for (const k of ['name', 'version', 'title', 'description', 'websiteUrl'])
      assert.equal(info[k], card[k], k);
  };
  const live = await rpc(MODERN, 'server/discover');
  same(live._meta['io.modelcontextprotocol/serverInfo']);
  for (const v of live.supportedVersions) assert.ok(versions.includes(v), v);
  // Every older version the card lists really connects.
  for (const v of versions.filter((x) => x < MODERN)) {
    const init = await rpc(v, 'initialize', {
      protocolVersion: v,
      capabilities: {},
      clientInfo: { name: 'test', version: '1' },
    });
    assert.equal(init.protocolVersion, v);
    same(init.serverInfo);
  }
});

test('the AI Catalog lists the card, in the format of the current spec', async () => {
  const res = await get('/.well-known/ai-catalog.json');
  assert.equal(res.headers.get('Content-Type'), 'application/ai-catalog+json');
  const catalog = await res.json();
  // The spec is a v0.9 release candidate; a producer must state the version it implements.
  assert.equal(catalog.specVersion, '0.9');
  assert.equal(catalog.host.displayName, 'singletenant.ai');
  assert.equal(catalog.entries.length, 1);
  const [entry] = catalog.entries;
  assert.equal(entry.identifier, 'urn:air:singletenant.ai:vendors:mcp');
  assert.equal(entry.type, 'application/mcp-server-card+json');
  assert.equal(entry.data, undefined);
  const card = await (await get(new URL(entry.url).pathname)).json();
  assert.equal(entry.version, card.version);
});

for (const path of ['/mcp/server-card', '/.well-known/ai-catalog.json']) {
  test(`${path}: CORS, caching, revalidation and methods`, async () => {
    const res = await get(path);
    const h = (n) => res.headers.get(n);
    assert.equal(h('Access-Control-Allow-Origin'), '*');
    assert.equal(h('Access-Control-Allow-Methods'), 'GET');
    assert.equal(
      h('Access-Control-Allow-Headers'),
      'Content-Type, If-None-Match',
    );
    assert.equal(h('Access-Control-Expose-Headers'), 'ETag');
    assert.equal(h('Cache-Control'), 'public, max-age=3600');
    assert.match(h('Strict-Transport-Security'), /max-age/);
    const etag = h('ETag');
    assert.match(etag, /^"[^"]+"$/);
    // Cloudflare weakens the tag when it compresses the body.
    for (const tag of [etag, `W/${etag}`, `"other", ${etag}`]) {
      const again = await get(path, { headers: { 'If-None-Match': tag } });
      assert.equal(again.status, 304, tag);
      assert.equal(await again.text(), '');
    }
    const changed = await get(path, { headers: { 'If-None-Match': '"old"' } });
    assert.equal(changed.status, 200);
    const head = await get(path, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), '');
    assert.equal((await get(path, { method: 'OPTIONS' })).status, 204);
    assert.equal((await get(path, { method: 'POST', body: '{}' })).status, 405);
  });
}

test('the card is rate limited, and the Worker is routed to both documents', async () => {
  limited = true;
  try {
    assert.equal((await get('/mcp/server-card')).status, 429);
  } finally {
    limited = false;
  }
  const routed = read('wrangler.jsonc').match(
    /"run_worker_first": (\[.*?\])/,
  )[1];
  for (const p of ['/mcp', '/mcp/server-card', '/.well-known/ai-catalog.json'])
    assert.ok(JSON.parse(routed).includes(p), p);
});

test('build_shortlist needs a requirement and names the valid options', async () => {
  assert.match(
    await errorOf('build_shortlist', {}),
    /at least one requirement/i,
  );
  assert.match(
    await errorOf('build_shortlist', { certifications: ['HIPPA'] }),
    /HIPAA_BAA/,
  );
  assert.match(await errorOf('build_shortlist', { data_region: 'Mars' }), /GB/);
});
