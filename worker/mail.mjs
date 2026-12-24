// Mail to simon@singletenant.ai (Email Routing sends it here). Two jobs, in this order:
//   1. A copy always goes to the owner's own inbox, before anything else, whatever happens next.
//   2. The message is kept privately for 14 days so the box's daily mail job can sort it (vpc-config mail_desk.py).
// Nothing here reads, answers or logs a message. The box works through /api/mail/{list,done,copy-to}, signed like
// /api/reports/. The owner's address is set through that channel, never written in this public repository.
import { signedByBox } from './reports.mjs';

const DAY_S = 86_400;
export const MAIL = { keepDays: 14, bytes: 131_072, perDay: 60, list: 20 };
export const COPY_TO = 'config:mail-copy-to';
const ID = /^m:\d{13}-[0-9a-f]{8}$/;

/** Mail is kept only while the live privacy page says so. */
async function disclosed(env) {
  const page = await env.ASSETS.fetch(new Request('https://singletenant.ai/privacy/'));
  return page.status === 200 && (await page.text()).includes('id="mail"');
}

async function firstBytes(stream, limit) {
  const out = new Uint8Array(limit);
  let at = 0;
  for await (const chunk of stream) {
    const part = chunk.subarray(0, limit - at);
    out.set(part, at);
    at += part.byteLength;
    if (at >= limit) break;
  }
  return out.subarray(0, at);
}

/** @param {any} message @param {any} env */
export async function handleMail(message, env, now = Date.now()) {
  const to = await env.REPORTS.get(COPY_TO);
  if (!to) throw new Error('no copy address set'); // Email Routing then tells the sender it wasn't delivered
  await message.forward(to);
  try {
    if (!(await disclosed(env))) return;
    const { keys } = await env.REPORTS.list({ prefix: 'm:' });
    if (keys.filter((k) => Number(k.name.slice(2, 15)) > now - DAY_S * 1000).length >= MAIL.perDay) return;
    const id = `m:${String(now).padStart(13, '0')}-${[...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
    await env.REPORTS.put(id, await firstBytes(message.raw, MAIL.bytes), { expirationTtl: MAIL.keepDays * DAY_S });
  } catch {
    console.log('mail: copy sent, but not kept for sorting');
  }
}

const base64 = (buf) => {
  let s = '';
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s);
};

export const isMailPath = (path) => path.startsWith('/api/mail/');

/** @param {Request} request @param {any} env @param {string} [key] */
export async function handleMailApi(request, env, key) {
  const no = () => new Response('Not found\n', { status: 404 });
  if (request.method !== 'POST' || Number(request.headers.get('content-length') ?? 0) > 8192) return no();
  const body = await request.arrayBuffer();
  if (body.byteLength > 8192 || !(await signedByBox(request, body, key))) return no();
  const json = (v, status = 200) => Response.json(v, { status, headers: { 'Cache-Control': 'no-store' } });
  const op = new URL(request.url).pathname.slice('/api/mail/'.length);
  let sent;
  try {
    sent = JSON.parse(new TextDecoder().decode(body));
  } catch {
    return json({ error: 'json' }, 400);
  }
  if (op === 'list') {
    const { keys } = await env.REPORTS.list({ prefix: 'm:' });
    const mail = [];
    for (const k of keys.slice(0, MAIL.list)) {
      const raw = await env.REPORTS.get(k.name, 'arrayBuffer');
      if (raw) mail.push({ id: k.name, raw: base64(raw) });
    }
    return json({ waiting: keys.length, copy: Boolean(await env.REPORTS.get(COPY_TO)), mail });
  }
  if (op === 'done' && Array.isArray(sent?.ids) && sent.ids.length <= MAIL.list && sent.ids.every((i) => ID.test(i))) {
    for (const id of sent.ids) await env.REPORTS.delete(id);
    return json({ removed: sent.ids.length });
  }
  if (op === 'copy-to' && /^[^\s@<>,;]{1,64}@[A-Za-z0-9.-]{1,200}\.[A-Za-z]{2,24}$/.test(sent?.to ?? '')) {
    await env.REPORTS.put(COPY_TO, sent.to);
    return json({ ok: true });
  }
  return json({ error: 'request' }, 400);
}
