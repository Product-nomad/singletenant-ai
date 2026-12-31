// Read-only MCP server at https://singletenant.ai/mcp (stateless Streamable HTTP, Cloudflare's createMcpHandler).
// No login, no writes, nothing about the caller is stored. Each call logs one line: tool name, its filters and the
// time. The caller's IP address is used only as the rate-limit key, held by Cloudflare's counter for at most 60
// seconds, and is never logged. Data: /data/vendors.json and /data/changes.json from the static assets, the same files
// the site publishes.
import { McpServer } from '@modelcontextprotocol/server';
import { createMcpHandler } from 'agents/mcp/server';
import { datasetWithoutLate } from '../src/lib/late.mjs';
import { SERVER_INFO } from './mcp-discovery.mjs';
import {
  changesInput,
  changesOutput,
  compareInput,
  compareOutput,
  searchInput,
  searchOutput,
  shortlistInput,
  shortlistOutput,
  vendorInput,
  vendorOutput,
} from './mcp-schemas.mjs';
import { compareVendors, getChanges, getVendor, searchVendors, shortlist } from './mcp-tools.mjs';

export const VERSION = SERVER_INFO.version;

// Every tool only reads the published dataset.
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const INSTRUCTIONS =
  'singletenant.ai: an independent, evidence-linked dataset of single-tenant and dedicated LLM hosting vendors. ' +
  'Every fact comes with its evidence level, primary source URL, check date and profile URL. ' +
  '"unknown" means the fact could not be confirmed from a primary source, never "no"; vendors with an unknown fact for a ' +
  'filter are returned separately from matches. A fact marked being_rechecked is unknown only because our own last check is 60 days old or more. Results are alphabetical; the site never ranks or recommends vendors. ' +
  'Data is CC BY 4.0: cite the profile_url.';

/** Fetch a published JSON file from the static assets, once per isolate (a deploy starts new isolates). */
const cache = new Map();
export const loadJson = (env, path) => {
  if (!cache.has(path)) {
    cache.set(
      path,
      env.ASSETS.fetch(new Request(`https://singletenant.ai${path}`)).then((r) => {
        if (!r.ok) {
          cache.delete(path);
          throw new Error(`${path}: ${r.status}`);
        }
        return r.json();
      }),
    );
  }
  return cache.get(path);
};

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
/** The dataset without answers that are late today, whenever the file was built (src/lib/late.mjs). */
export const loadVendors = async (env, on = today()) => datasetWithoutLate(await loadJson(env, '/data/vendors.json'), on);

/** The one log line per call: tool, filters, time. Nothing about the caller. */
export const logCall = (tool, filters) =>
  console.log(JSON.stringify({ mcp_tool: tool, filters, at: new Date().toISOString() }));

// Only slug-shaped text is logged as a vendor name, so nothing personal sent by mistake is kept.
const loggable = (slug) => (/^[a-z0-9-]{1,80}$/.test(slug) ? slug : '(not a slug)');

// The structured result, and the same data as text for clients that only read text.
const ok = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 1) }], structuredContent: data });
const fail = (err) => ({ isError: true, content: [{ type: 'text', text: String(err?.message ?? err) }] });

/** @param {{ ASSETS: { fetch: (r: Request) => Promise<Response> } }} env */
export const createServer = (env) => {
  const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });
  const run = (tool, filters, fn) => async () => {
    logCall(tool, filters);
    try {
      return ok(await fn());
    } catch (e) {
      return fail(e);
    }
  };

  server.registerTool(
    'search_vendors',
    {
      title: 'Search vendors',
      description:
        'Find single-tenant LLM hosting vendors by facts. All filters are optional and combine with AND. Returns matches, ' +
        'a separate list of vendors whose fact is unknown (unconfirmed) for a filter, and a count of non-matches. ' +
        'With a certification filter, matches are only vendors whose source names the product; vendors whose source names ' +
        'only the parent service or the whole company are in service_or_company_matches, and an unclear scope is unknown. ' +
        'evidence_level is the minimum level (contractual > stated) for the certification if one is given, otherwise for ' +
        'data residency. Alphabetical; never ranked.',
      inputSchema: searchInput,
      outputSchema: searchOutput,
      annotations: READ_ONLY,
    },
    async (args) => run('search_vendors', args, async () => searchVendors(await loadVendors(env), args))(),
  );

  server.registerTool(
    'get_vendor',
    {
      title: 'Get one vendor',
      description: 'One vendor profile: every fact with its evidence level, source URL and check date, plus its unknowns.',
      inputSchema: vendorInput,
      outputSchema: vendorOutput,
      annotations: READ_ONLY,
    },
    async ({ slug }) => run('get_vendor', { slug: loggable(slug) }, async () => getVendor(await loadVendors(env), slug))(),
  );

  server.registerTool(
    'compare_vendors',
    {
      title: 'Compare vendors',
      description: '2 to 4 vendors side by side, the same facts for each with evidence. No ranking, score or verdict.',
      inputSchema: compareInput,
      outputSchema: compareOutput,
      annotations: READ_ONLY,
    },
    async ({ slugs }) =>
      run('compare_vendors', { slugs: slugs.map(loggable) }, async () => compareVendors(await loadVendors(env), slugs))(),
  );

  server.registerTool(
    'get_changes',
    {
      title: 'Get data changes',
      description:
        'Structured change log: one row per changed field (old value, new value, source, reason), on or after a date, newest first.',
      inputSchema: changesInput,
      outputSchema: changesOutput,
      annotations: READ_ONLY,
    },
    async ({ since, vendor, limit }) =>
      run('get_changes', { since, vendor: vendor && loggable(vendor) }, async () =>
        getChanges(await loadJson(env, '/data/changes.json'), { since, vendor, limit }, await loadVendors(env)),
      )(),
  );

  server.registerTool(
    'build_shortlist',
    {
      title: 'Build a buyer shortlist',
      description:
        'Requirements in (data region, dedicated hardware, certifications, parent company, published prices), and a dated ' +
        'shortlist out: for each vendor what the evidence shows, what is unconfirmed, the source of each fact and the ' +
        'questions to ask. Vendors are grouped by what the evidence covers and alphabetical in each group; never ranked. ' +
        'Pass on the unconfirmed vendors and the questions too: unconfirmed is not a no.',
      inputSchema: shortlistInput,
      outputSchema: shortlistOutput,
      annotations: READ_ONLY,
    },
    async (args) =>
      run('build_shortlist', args, async () =>
        shortlist(await loadVendors(env), args, today()),
      )(),
  );
  return server;
};

/** The 429 answer when this caller is over the limit (60 a minute per Cloudflare location), else null. */
export const rateLimited = async (request, env) => {
  if (env.MCP_RATE_LIMITER) {
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
    const { success } = await env.MCP_RATE_LIMITER.limit({ key: ip });
    if (!success) {
      return new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32000, message: 'Rate limit: 60 requests a minute. Try again shortly.' }, id: null }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
      });
    }
  }
  return null;
};

const HOSTS = ['singletenant.ai', 'www.singletenant.ai'];

/**
 * Handle a request to /mcp: rate limit per IP, then the stateless handler.
 * @param {Request} request
 * @param {any} env
 * @param {ExecutionContext} ctx
 */
export const handleMcp = async (request, env, ctx) => {
  // A browser opening /mcp gets the setup page.
  if (request.method === 'GET' && /text\/html/.test(request.headers.get('Accept') ?? '')) {
    return Response.redirect(new URL('/mcp/', request.url).toString(), 302);
  }
  const refused = await rateLimited(request, env);
  if (refused) return refused;
  const host = new URL(request.url).hostname;
  return createMcpHandler(() => createServer(env), {
    route: '/mcp',
    allowedHostnames: host.endsWith('.workers.dev') || host === 'localhost' || host === '127.0.0.1' ? [host] : HOSTS,
  })(request, env, ctx);
};
