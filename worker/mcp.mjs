// Read-only MCP server at https://singletenant.ai/mcp (stateless Streamable HTTP, Cloudflare's createMcpHandler).
// No login, no writes, nothing about the caller is stored. Each call logs one line: tool name, its filters and the
// time. The caller's IP address is used only as the rate-limit key, held by Cloudflare's counter for at most 60
// seconds, and is never logged. Data: /data/vendors.json and /data/changes.json from the static assets, the same files
// the site publishes.
import { McpServer } from '@modelcontextprotocol/server';
import { createMcpHandler } from 'agents/mcp/server';
import { z } from 'zod';
import { isRegionCode } from '../src/schemas/jurisdictions.mjs';
import { CATEGORIES, CERTS, EVIDENCE_LEVELS, ISOLATION_LEVELS } from '../src/schemas/enums.mjs';
import { compareVendors, getChanges, getVendor, searchVendors } from './mcp-tools.mjs';

export const VERSION = '1.1.0';
const SLUG = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);
const CODE = z
  .string()
  .regex(/^[A-Z]{2,6}$/)
  .refine(isRegionCode, 'not a region code the dataset uses (ISO country such as GB, a bloc such as EU, or APAC/GLOBAL)');

const INSTRUCTIONS =
  'singletenant.ai: an independent, evidence-linked dataset of single-tenant and dedicated LLM hosting vendors. ' +
  'Every fact comes with its evidence level, primary source URL, check date and profile URL. ' +
  '"unknown" means the fact could not be confirmed from a primary source, never "no"; vendors with an unknown fact for a ' +
  'filter are returned separately from matches. Results are alphabetical; the site never ranks or recommends vendors. ' +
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

/** The one log line per call: tool, filters, time. Nothing about the caller. */
export const logCall = (tool, filters) =>
  console.log(JSON.stringify({ mcp_tool: tool, filters, at: new Date().toISOString() }));

const ok = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 1) }] });
const fail = (err) => ({ isError: true, content: [{ type: 'text', text: String(err?.message ?? err) }] });

/** @param {{ ASSETS: { fetch: (r: Request) => Promise<Response> } }} env */
export const createServer = (env) => {
  const server = new McpServer({ name: 'singletenant-ai', version: VERSION }, { instructions: INSTRUCTIONS });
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
      description:
        'Find single-tenant LLM hosting vendors by facts. All filters are optional and combine with AND. Returns matches, ' +
        'a separate list of vendors whose fact is unknown (unconfirmed) for a filter, and a count of non-matches. ' +
        'With a certification filter, matches are only vendors whose source names the product; vendors whose source names ' +
        'only the parent service or the whole company are in service_or_company_matches, and an unclear scope is unknown. ' +
        'evidence_level is the minimum level (contractual > stated) for the certification if one is given, otherwise for ' +
        'data residency. Alphabetical; never ranked.',
      inputSchema: {
        category: z.enum(CATEGORIES).optional().describe('How the service is delivered'),
        isolation: z.enum(ISOLATION_LEVELS).optional().describe('Most isolated option documented (exact level)'),
        region: CODE.optional().describe('Documented capacity in this region, e.g. GB, EU, US'),
        parent_jurisdiction: CODE.optional().describe('Where the parent company is incorporated, e.g. US, GB, EU'),
        certification: z.enum(CERTS).optional(),
        evidence_level: z.enum(EVIDENCE_LEVELS).optional(),
      },
    },
    async (args) => run('search_vendors', args, async () => searchVendors(await loadJson(env, '/data/vendors.json'), args))(),
  );

  server.registerTool(
    'get_vendor',
    {
      description: 'One vendor profile: every fact with its evidence level, source URL and check date, plus its unknowns.',
      inputSchema: { slug: SLUG.describe('Vendor slug, e.g. civo, azure-openai-ptu') },
    },
    async ({ slug }) => run('get_vendor', { slug }, async () => getVendor(await loadJson(env, '/data/vendors.json'), slug))(),
  );

  server.registerTool(
    'compare_vendors',
    {
      description: '2 to 4 vendors side by side, the same facts for each with evidence. No ranking, score or verdict.',
      inputSchema: { slugs: z.array(SLUG).min(2).max(4) },
    },
    async ({ slugs }) =>
      run('compare_vendors', { slugs }, async () => compareVendors(await loadJson(env, '/data/vendors.json'), slugs))(),
  );

  server.registerTool(
    'get_changes',
    {
      description:
        'Structured change log: one row per changed field (old value, new value, source, reason), on or after a date, newest first.',
      inputSchema: {
        since: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('YYYY-MM-DD'),
        vendor: SLUG.optional(),
        limit: z.number().int().min(1).max(500).optional(),
      },
    },
    async ({ since, vendor, limit }) =>
      run('get_changes', { since, vendor }, async () =>
        getChanges(await loadJson(env, '/data/changes.json'), { since, vendor, limit }),
      )(),
  );
  return server;
};

const HOSTS = ['singletenant.ai', 'www.singletenant.ai'];

/**
 * Handle a request to /mcp: rate limit per IP (60 a minute per Cloudflare location), then the stateless handler.
 * @param {Request} request
 * @param {any} env
 * @param {ExecutionContext} ctx
 */
export const handleMcp = async (request, env, ctx) => {
  // A browser opening /mcp gets the setup page.
  if (request.method === 'GET' && /text\/html/.test(request.headers.get('Accept') ?? '')) {
    return Response.redirect(new URL('/mcp/', request.url).toString(), 302);
  }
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
  const host = new URL(request.url).hostname;
  return createMcpHandler(() => createServer(env), {
    route: '/mcp',
    allowedHostnames: host.endsWith('.workers.dev') || host === 'localhost' || host === '127.0.0.1' ? [host] : HOSTS,
  })(request, env, ctx);
};
