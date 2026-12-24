import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { test } from 'node:test';
import {
  cleanText,
  FINDINGS,
  LIMITS,
  parseOutcome,
  parseReport,
  REF,
  reportNotice,
  reportRows,
  STATUSES,
} from '../src/lib/reports.mjs';
import { handleReports, signedByBox } from '../worker/reports.mjs';
import { Reports } from '../worker/reports-store.mjs';

const good = {
  page: '/vendors/modal/',
  what: 'The pricing model is out of date.',
  source: 'https://modal.com/pricing',
  vendor_side: 'no',
};
const form = (over = {}) => new URLSearchParams({ ...good, ...over });
const report = (over = {}) => parseReport(form(over)).report;

// A stand-in for Workers KV with expiry on a clock the test moves.
const db = (at = Date.parse('2027-01-02T10:00:00Z')) => {
  const clock = { t: at };
  const m = new Map();
  const live = (k) => {
    const e = m.get(k);
    if (e && e.until <= clock.t) m.delete(k);
    return m.get(k);
  };
  const kv = {
    get: async (k) => live(k)?.value ?? null,
    getWithMetadata: async (k) => ({
      value: live(k)?.value ?? null,
      metadata: live(k)?.metadata ?? null,
    }),
    put: async (k, value, o = {}) => {
      assert.ok(Buffer.byteLength(JSON.stringify(o.metadata ?? {})) <= 1024);
      m.set(k, {
        value,
        metadata: o.metadata,
        until: o.expirationTtl ? clock.t + o.expirationTtl * 1000 : Infinity,
      });
    },
    delete: async (k) => m.delete(k),
    list: async ({ prefix }) => ({
      keys: [...m.keys()]
        .filter((k) => k.startsWith(prefix) && live(k))
        .map((name) => ({ name, metadata: m.get(name).metadata })),
    }),
  };
  const all = () =>
    JSON.stringify([...m.keys()].filter(live).map((k) => [k, m.get(k)]));
  return { r: new Reports(kv, () => clock.t), clock, all };
};

test('a good report parses; a filled trap field, bad page, size or link does not', () => {
  assert.equal(report().target, '/vendors/modal/');
  assert.deepEqual(parseReport(form({ company_fax: 'x' })), { trap: true });
  for (const [over, error] of [
    [{ page: '/admin/' }, 'page'],
    [{ page: '/vendors/../x/' }, 'page'],
    [{ page: 'https://evil.test/' }, 'page'],
    [{ what: 'short' }, 'what'],
    [{ what: 'x'.repeat(LIMITS.what + 1) }, 'what'],
    [{ source: 'javascript:alert(1)' }, 'source'],
    [{ source: 'http://modal.com/' }, 'source'],
    [{ source: `https://modal.com/${'x'.repeat(500)}` }, 'source'],
    [{ vendor_side: '' }, 'vendor_side'],
  ])
    assert.deepEqual(parseReport(form(over)), { error }, JSON.stringify(over));
  assert.equal(report({ source: '' }).link, '');
});

test('hidden and text-direction characters are removed', () => {
  assert.equal(cleanText('a\u200Bb\u202Ec\u0000d\nline'), 'abcd\nline');
});

test('reports get references, repeats share one, and the public list has no raw text', async () => {
  const { r } = db();
  const { ref } = await r.submit(report(), '1.1.1.1');
  assert.match(ref, REF);
  assert.deepEqual(await r.submit(report(), '2.2.2.2'), { ref });
  const two = await r.submit(
    report({ what: 'Another mistake on this page.' }),
    '1.1.1.1',
  );
  assert.notEqual(two.ref, ref);
  const list = await r.list();
  assert.equal(list.length, 2);
  assert.doesNotMatch(
    JSON.stringify(list),
    /out of date|modal\.com|vendorSide|hash/,
  );
  assert.ok(
    (await r.open()).some(
      (o) => o.what === good.what && o.link === good.source,
    ),
  );
});

test('daily limits hold for one sender and for everyone', async () => {
  const { r, clock } = db();
  const send = (i, who) =>
    r.submit(report({ what: `A different mistake, number ${i}.` }), who);
  for (let i = 0; i < LIMITS.perSenderDay; i++)
    assert.ok((await send(i, 'a')).ref);
  assert.deepEqual(await send(99, 'a'), { error: 'limit' });
  let ok = LIMITS.perSenderDay;
  for (let i = 100; i < 200; i++) if ((await send(i, `s${i}`)).ref) ok++;
  assert.equal(ok, LIMITS.perDay);
  clock.t += 86_400_000;
  assert.ok((await send(500, 'a')).ref, 'a new day starts afresh');
});

test('the sender address is never stored, and its hash goes within two days', async () => {
  const { r, clock, all } = db();
  await r.submit(report(), '203.0.113.9');
  assert.doesNotMatch(all(), /203\.0\.113\.9/);
  assert.match(all(), /"n:|"salt:/);
  clock.t += 2 * 86_400_000;
  assert.doesNotMatch(all(), /"n:|"salt:/);
});

test('raw text goes after 90 days whatever the status; the public record stays', async () => {
  const { r, clock, all } = db();
  await r.submit(report(), 'a');
  clock.t += 89 * 86_400_000;
  assert.equal((await r.open())[0].what, good.what);
  clock.t += 86_400_000;
  const [o] = await r.open();
  assert.deepEqual([o.what, o.link, o.vendorSide], [null, null, null]);
  assert.doesNotMatch(all(), /out of date/);
  assert.equal((await r.list()).length, 1);
});

test('a closed report cannot be reopened or changed, and removal leaves nothing', async () => {
  const { r, clock, all } = db();
  const { ref } = await r.submit(report(), 'a');
  const o = (status, code, more) =>
    parseOutcome({ ref, status, code, ...more });
  assert.deepEqual(await r.set(o('checking')), { ok: true });
  const long = {
    quote: '\u20ac'.repeat(240),
    source: `https://modal.com/${'x'.repeat(380)}`,
  };
  assert.deepEqual(await r.set(o('not-upheld', 'source-agrees', long)), {
    ok: true,
  });
  assert.deepEqual(await r.set(o('corrected', 'corrected')), {
    error: 'closed',
  });
  assert.deepEqual(
    await r.set(parseOutcome({ ref: 'C-222222', status: 'checking' })),
    { error: 'unknown' },
  );
  await r.remove([ref]);
  clock.t += 2 * 86_400_000;
  assert.equal(all(), '[]');
});

test('only fixed outcomes can be published', () => {
  const ok = {
    ref: 'C-234567',
    status: 'not-upheld',
    code: 'source-agrees',
    field: 'pricing',
    quote: 'q',
    source: 'https://modal.com/pricing',
  };
  assert.ok(parseOutcome(ok));
  for (const over of [
    { ref: '1' },
    { status: 'corrected' },
    { code: 'anything' },
    { quote: 'x'.repeat(241) },
    { source: 'javascript:x' },
    { source: 'https://a.test/"><script>' },
  ])
    assert.equal(parseOutcome({ ...ok, ...over }), null, JSON.stringify(over));
  for (const [status] of Object.values(FINDINGS)) assert.ok(STATUSES[status]);
});

test('the page escapes everything it shows and echoes nothing from the address', () => {
  const row = {
    ref: 'C-234567',
    target: '/vendors/modal/',
    received: 0,
    status: 'not-upheld',
    code: 'source-agrees',
    field: '<b>x</b>',
    quote: '"<script>alert(1)</script>',
    source: 'https://modal.com/a&b',
  };
  const html = reportRows([row]);
  assert.doesNotMatch(html, /<script|<b>/);
  assert.match(html, /id="C-234567"/);
  assert.equal(reportNotice(new URLSearchParams({ new: '<img src=x>' })), '');
  assert.equal(
    reportNotice(new URLSearchParams({ problem: 'constructor' })),
    '',
  );
  assert.match(
    reportNotice(new URLSearchParams({ new: 'C-234567' })),
    /C-234567/,
  );
});

test('only the box key opens the private channel, for one path and body, for five minutes', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const pub = publicKey
    .export({ format: 'der', type: 'spki' })
    .subarray(-32)
    .toString('base64');
  const { createHash } = await import('node:crypto');
  const make = (path, body, time = Date.now(), signedPath = path) => {
    const hash = createHash('sha256').update(body).digest('hex');
    return new Request(`https://singletenant.ai${path}`, {
      method: 'POST',
      headers: {
        'x-st-time': String(time),
        'x-st-signature': sign(
          null,
          Buffer.from(`POST\n${signedPath}\n${time}\n${hash}`),
          privateKey,
        ).toString('base64'),
      },
    });
  };
  const b = (s) => new TextEncoder().encode(s);
  const path = '/api/reports/open';
  assert.equal(await signedByBox(make(path, '{}'), b('{}'), pub), true);
  assert.equal(await signedByBox(make(path, '{}'), b('{"a":1}'), pub), false);
  assert.equal(
    await signedByBox(
      make(path, '{}', Date.now(), '/api/reports/x'),
      b('{}'),
      pub,
    ),
    false,
  );
  assert.equal(
    await signedByBox(make(path, '{}', Date.now() - 400_000), b('{}'), pub),
    false,
  );
  assert.equal(
    await signedByBox(make(path, '{}'), b('{}')),
    false,
    'another key',
  );
  assert.equal(
    await signedByBox(
      new Request(`https://singletenant.ai${path}`, { method: 'POST' }),
      b(''),
      pub,
    ),
    false,
  );
});

test('without a signature the private channel does not exist', async () => {
  for (const op of ['open', 'status', 'remove']) {
    const res = await handleReports(
      new Request(`https://singletenant.ai/api/reports/${op}`, {
        method: 'POST',
        body: '{}',
      }),
      {},
    );
    assert.equal(res.status, 404, op);
  }
});
