// Correction reports: the public form's target, the public status page and the signed channel the box reads through.
//   POST /corrections/report     the form (plain form post, no script)
//   GET  /corrections/reports/   the status page: a static template with the rows filled in here
//   /api/reports/{open,status,remove}   only with a signature from the box's private key (this file has the public half)
import { FEATURES } from '../src/config/features.mjs';
import { LIMITS, LIST_DOWN, parseOutcome, parseReport, REF, reportNotice, reportRows } from '../src/lib/reports.mjs';
import { Reports } from './reports-store.mjs';

const BOX_KEY = '3iv7wDmXwzqJXP4SP7/4cuaB4ahxrf7cEg2sjGqB1Jg=';
const SKEW_MS = 300_000;
const STATUS_PAGE = '/corrections/reports/';

const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/** @param {Request} request @param {ArrayBuffer} body @param {string} [key] */
export async function signedByBox(request, body, key = BOX_KEY, now = Date.now()) {
  try {
    const time = request.headers.get('x-st-time') ?? '';
    if (!/^\d{13}$/.test(time) || Math.abs(now - Number(time)) > SKEW_MS) return false;
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', body))]
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    const message = `${request.method}\n${new URL(request.url).pathname}\n${time}\n${hash}`;
    const pub = await crypto.subtle.importKey('raw', bytes(key), { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify('Ed25519', pub, bytes(request.headers.get('x-st-signature') ?? ''), new TextEncoder().encode(message));
  } catch {
    return false;
  }
}

/** The body, or null once it passes the limit: a false or missing Content-Length can't get more in. */
async function readBody(request, limit) {
  if (Number(request.headers.get('content-length') ?? 0) > limit) return null;
  const parts = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > limit) return null;
    parts.push(chunk);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return out;
}

const store = (env) => new Reports(env.REPORTS);

const notFound = () => new Response('Not found\n', { status: 404 });
const back = (query) =>
  new Response(null, { status: 303, headers: { Location: `${STATUS_PAGE}?${query}`, 'Cache-Control': 'no-store' } });

// One IPv6 household or server has a whole /64, so it counts as one sender.
const sender = (request) => {
  const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
  return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
};

async function submit(request, env, signed, body) {
  const site = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  if ((site && site !== 'same-origin') || (origin && origin !== new URL(request.url).origin))
    return new Response('Use the form on /corrections/\n', { status: 403 });
  const who = sender(request);
  if (!signed && env.REPORT_RATE_LIMITER && !(await env.REPORT_RATE_LIMITER.limit({ key: who })).success)
    return back('problem=limit');
  if (!/^application\/x-www-form-urlencoded\b/i.test(request.headers.get('content-type') ?? ''))
    return new Response('Use the form on /corrections/\n', { status: 415 });
  const parsed = parseReport(new URLSearchParams(new TextDecoder().decode(body)));
  if ('trap' in parsed) return back('problem=not_recorded');
  if ('error' in parsed) return back(`problem=${parsed.error}`);
  const page = await env.ASSETS.fetch(new Request(new URL(parsed.report.target, request.url)));
  if (page.status !== 200) return back('problem=page');
  try {
    const saved = await store(env).submit(parsed.report, who);
    return back(saved.ref ? `new=${saved.ref}` : 'problem=limit');
  } catch {
    return back('problem=limit'); // the free plan's daily writes are used up, or the store is down
  }
}

// The free plan allows 1,000 list calls a day, so visitors share one a minute per Cloudflare location.
async function publicRows(env) {
  const cache = globalThis.caches?.default;
  const key = 'https://singletenant.ai/corrections/reports/rows';
  const hit = await cache?.match(key);
  if (hit) return hit.text();
  try {
    const rows = reportRows(await store(env).list());
    await cache?.put(key, new Response(rows, { headers: { 'Cache-Control': 'max-age=60' } }));
    return rows;
  } catch {
    return LIST_DOWN;
  }
}

async function statusPage(request, env) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new Request(new URL(STATUS_PAGE, url), { headers: { Accept: 'text/html' } }));
  if (page.status !== 200) return notFound();
  const rows = await publicRows(env);
  const html = (await page.text())
    .replace('<!--notice-->', () => reportNotice(url.searchParams))
    .replace('<!--rows-->', () => rows);
  const out = new Response(request.method === 'HEAD' ? null : html, page);
  out.headers.set('Cache-Control', 'no-store');
  for (const h of ['ETag', 'Content-Length']) out.headers.delete(h);
  return out;
}

async function box(op, body, env) {
  const json = (v, status = 200) => Response.json(v, { status, headers: { 'Cache-Control': 'no-store' } });
  if (op === 'open') return json(await store(env).open());
  let sent;
  try {
    sent = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return json({ error: 'json' }, 400);
  }
  if (op === 'status') {
    const o = parseOutcome(sent);
    return o ? json(await store(env).set(o)) : json({ error: 'outcome' }, 400);
  }
  if (op === 'remove' && Array.isArray(sent?.refs) && sent.refs.length <= 50 && sent.refs.every((r) => REF.test(r)))
    return json(await store(env).remove(sent.refs));
  return json({ error: 'request' }, 400);
}

export const isReportsPath = (path) =>
  path === '/corrections/report' || path === STATUS_PAGE || path.startsWith('/api/reports/');

/** @param {Request} request @param {any} env */
export async function handleReports(request, env) {
  const path = new URL(request.url).pathname;
  if (path === STATUS_PAGE)
    return FEATURES.reports && ['GET', 'HEAD'].includes(request.method) ? statusPage(request, env) : notFound();
  if (request.method !== 'POST') return notFound();
  const body = await readBody(request, LIMITS.body);
  if (!body) return path === '/corrections/report' && FEATURES.reports ? back('problem=size') : notFound();
  const signed = await signedByBox(request, body);
  // Before the form is switched on, only the box can send one, to test the real thing.
  if (path === '/corrections/report') return FEATURES.reports || signed ? submit(request, env, signed, body) : notFound();
  return signed ? box(path.slice('/api/reports/'.length), body, env) : notFound();
}
