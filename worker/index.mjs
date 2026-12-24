// singletenant.ai edge Worker. Runs only on the paths wrangler.jsonc lists in assets.run_worker_first (pages with a
// markdown twin); everything else is served as static assets without it. It does two things:
// 1. A request whose Accept header ranks text/markdown above text/html gets the page's markdown twin. Every response
//    on these paths carries Vary: Accept, so no cache can hand one representation to a client that asked for the other.
// 2. .md files get Content-Type text/markdown and X-Robots-Tag: noindex (public/_headers may not apply to responses
//    a Worker returns).
// 3. /mcp is the read-only MCP server (worker/mcp.mjs).
//    /mcp/server-card and /.well-known/ai-catalog.json tell agents it exists (worker/mcp-discovery.mjs).
// 4. Correction reports (worker/reports.mjs) and mail (worker/mail.mjs), the only things here that store anything.
// The MCP server logs only tool name, filters and time; reports and mail are never logged.
import { markdownPath, prefersMarkdown } from '../src/lib/markdown-path.mjs';
import { handleMcp, rateLimited } from './mcp.mjs';
import { handleDiscovery, isDiscoveryPath } from './mcp-discovery.mjs';
import { handleMail, handleMailApi, isMailPath } from './mail.mjs';
import { handleReports, isReportsPath } from './reports.mjs';

const MD_HEADERS = { 'Content-Type': 'text/markdown; charset=utf-8', 'X-Robots-Tag': 'noindex' };

// Asset responses get their security headers from public/_headers; /mcp is generated here, so it needs its own.
const HSTS = { 'Strict-Transport-Security': 'max-age=31536000' };

/** @param {Response} res @param {Record<string, string>} set @param {boolean} vary */
export const withHeaders = (res, set, vary) => {
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(set)) out.headers.set(k, v);
  if (vary) {
    const existing = out.headers.get('Vary');
    if (!existing || !/(^|,)\s*accept\s*(,|$)/i.test(existing)) out.headers.set('Vary', existing ? `${existing}, Accept` : 'Accept');
  }
  return out;
};

export default {
  /** @param {Request} request @param {any} env @param {any} ctx */
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/mcp') return withHeaders(await handleMcp(request, env, ctx), HSTS, false);
    if (isDiscoveryPath(url.pathname)) return withHeaders((await rateLimited(request, env)) ?? (await handleDiscovery(request)), HSTS, false);
    if (isReportsPath(url.pathname)) return withHeaders(await handleReports(request, env), HSTS, false);
    if (isMailPath(url.pathname)) return withHeaders(await handleMailApi(request, env), HSTS, false);
    if (url.pathname.endsWith('.md')) {
      const res = await env.ASSETS.fetch(request);
      return res.ok ? withHeaders(res, MD_HEADERS, false) : res;
    }
    const twin = markdownPath(url.pathname);
    if (!twin || (request.method !== 'GET' && request.method !== 'HEAD')) return env.ASSETS.fetch(request);
    if (prefersMarkdown(request.headers.get('Accept'))) {
      const md = await env.ASSETS.fetch(new Request(new URL(twin, url), request));
      if (md.ok) return withHeaders(md, { ...MD_HEADERS, 'Content-Location': twin }, true);
    }
    return withHeaders(await env.ASSETS.fetch(request), {}, true);
  },
  /** @param {any} message @param {any} env */
  async email(message, env) {
    await handleMail(message, env);
  },
};
