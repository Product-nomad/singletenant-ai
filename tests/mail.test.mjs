import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  COPY_TO,
  handleMail,
  handleMailApi,
  isMailPath,
  MAIL,
} from '../worker/mail.mjs';

const NOW = Date.parse('2027-01-05T09:00:00Z');
const setup = ({
  privacy = '<p id="mail">Mail is sorted.</p>',
  to = 'owner@example.com',
} = {}) => {
  const m = new Map(to ? [[COPY_TO, { value: to }]] : []);
  const env = {
    ASSETS: { fetch: async () => new Response(privacy) },
    REPORTS: {
      get: async (k) => m.get(k)?.value ?? null,
      put: async (k, value, o = {}) =>
        m.set(k, { value, ttl: o.expirationTtl }),
      delete: async (k) => m.delete(k),
      list: async ({ prefix }) => ({
        keys: [...m.keys()]
          .filter((k) => k.startsWith(prefix))
          .map((name) => ({ name })),
      }),
    },
  };
  const kept = () => [...m].filter(([k]) => k.startsWith('m:'));
  return { env, kept, m };
};
const mail = (text, log = []) => ({
  raw: new Response(text).body,
  forward: async (to) => log.push(to),
  reply: () => assert.fail('the Worker replied'),
  setReject: () => assert.fail('the Worker rejected a message'),
});

test('the owner gets a copy first, then the message is kept for 14 days', async () => {
  const { env, kept } = setup();
  const log = [];
  await handleMail(mail('Subject: hi\r\n\r\nhello', log), env, NOW);
  assert.deepEqual(log, ['owner@example.com']);
  assert.equal(kept().length, 1);
  assert.equal(kept()[0][1].ttl, 14 * 86400);
  assert.equal(
    new TextDecoder().decode(kept()[0][1].value),
    'Subject: hi\r\n\r\nhello',
  );
});

test('nothing is kept unless the live privacy page says mail is sorted', async () => {
  const { env, kept } = setup({ privacy: '<p>No mention.</p>' });
  const log = [];
  await handleMail(mail('x', log), env, NOW);
  assert.deepEqual([log.length, kept().length], [1, 0]);
});

test('a storage failure still leaves the copy sent; no copy address refuses the mail', async () => {
  const { env } = setup();
  env.REPORTS.put = async () => {
    throw new Error('full');
  };
  const log = [];
  await handleMail(mail('x', log), env, NOW);
  assert.equal(log.length, 1);
  await assert.rejects(handleMail(mail('x'), setup({ to: '' }).env, NOW));
});

test('size and daily count are limited, but every copy is still sent', async () => {
  const { env, kept } = setup();
  await handleMail(mail('y'.repeat(MAIL.bytes * 2)), env, NOW);
  assert.equal(kept()[0][1].value.byteLength, MAIL.bytes);
  const log = [];
  for (let i = 0; i < MAIL.perDay + 5; i++)
    await handleMail(mail('z', log), env, NOW + i);
  assert.equal(log.length, MAIL.perDay + 5);
  assert.equal(kept().length, MAIL.perDay);
});

test('without the box signature the mail channel does not exist', async () => {
  assert.ok(isMailPath('/api/mail/list'));
  const { env } = setup();
  for (const op of ['list', 'done', 'copy-to']) {
    const res = await handleMailApi(
      new Request(`https://singletenant.ai/api/mail/${op}`, {
        method: 'POST',
        body: '{}',
      }),
      env,
    );
    assert.equal(res.status, 404, op);
  }
});

test('a signed box can list, set the copy address and remove mail', async () => {
  const { generateKeyPairSync, sign, createHash } = await import('node:crypto');
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pub = publicKey.export({ format: 'jwk' }).x;
  const key = Buffer.from(pub, 'base64url').toString('base64');
  const { env, kept, m } = setup({ to: '' });
  const call = async (op, payload) => {
    const body = JSON.stringify(payload);
    const path = `/api/mail/${op}`;
    const time = String(Date.now());
    const hash = createHash('sha256').update(body).digest('hex');
    const res = await handleMailApi(
      new Request(`https://singletenant.ai${path}`, {
        method: 'POST',
        body,
        headers: {
          'x-st-time': time,
          'x-st-signature': sign(
            null,
            Buffer.from(`POST\n${path}\n${time}\n${hash}`),
            privateKey,
          ).toString('base64'),
        },
      }),
      env,
      key,
    );
    return [res.status, await res.json()];
  };
  assert.equal((await call('copy-to', { to: 'a@b.c, d@e.f' }))[0], 400);
  assert.equal((await call('copy-to', { to: 'owner@example.com' }))[0], 200);
  assert.equal(m.get(COPY_TO).value, 'owner@example.com');
  await handleMail(mail('héllo'), env, NOW);
  const [, got] = await call('list', {});
  assert.deepEqual([got.waiting, got.copy], [1, true]);
  assert.equal(Buffer.from(got.mail[0].raw, 'base64').toString(), 'héllo');
  assert.equal((await call('done', { ids: [COPY_TO] }))[0], 400);
  assert.equal((await call('done', { ids: [got.mail[0].id] }))[0], 200);
  assert.equal(kept().length, 0);
});

test('the Worker routes mail, and the repository holds no private address', () => {
  assert.match(readFileSync('wrangler.jsonc', 'utf8'), /"\/api\/mail\/\*"/);
  assert.match(readFileSync('worker/index.mjs', 'utf8'), /async email\(/);
  assert.doesNotMatch(readFileSync('worker/mail.mjs', 'utf8'), /@gmail/);
});
