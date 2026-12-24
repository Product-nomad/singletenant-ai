import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import {
  cleanText,
  FINDINGS,
  LIMITS,
  parseOutcome,
  parseReport,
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

const db = (at = Date.parse('2027-01-02T10:00:00Z')) => {
  const d = new DatabaseSync(':memory:');
  const clock = { t: at };
  const exec = (q, ...a) => d.prepare(q).all(...a);
  return { r: new Reports({ exec }, () => clock.t), clock, d };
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
  assert.deepEqual(await r.submit(report(), '1.1.1.1'), { ref: 'C-0001' });
  assert.deepEqual(await r.submit(report(), '2.2.2.2'), { ref: 'C-0001' });
  assert.deepEqual(
    await r.submit(
      report({ what: 'Another mistake on this page.' }),
      '1.1.1.1',
    ),
    { ref: 'C-0002' },
  );
  const list = r.list();
  assert.equal(list.length, 2);
  for (const k of ['what', 'link', 'vendor_side', 'hash'])
    assert.ok(!(k in list[0]), k);
  assert.equal(r.open()[0].what, good.what);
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

test('the sender address is never stored, and its hash goes the next day', async () => {
  const { r, clock, d } = db();
  await r.submit(report(), '203.0.113.9');
  const all = () =>
    JSON.stringify(
      ['reports', 'counts', 'meta'].map((t) =>
        d.prepare(`SELECT * FROM ${t}`).all(),
      ),
    );
  assert.ok(!all().includes('203.0.113.9'));
  clock.t += 86_400_000;
  r.purge();
  assert.equal(d.prepare('SELECT count(*) AS n FROM counts').all()[0].n, 0);
  assert.ok(!all().includes('salt-'));
});

test('raw text goes after 90 days whatever the status; the public record stays', async () => {
  const { r, clock } = db();
  await r.submit(report(), 'a');
  clock.t += 89 * 86_400_000;
  assert.equal(r.open()[0].what, good.what);
  clock.t += 2 * 86_400_000;
  const [o] = r.open();
  assert.deepEqual([o.what, o.link, o.vendor_side], [null, null, null]);
  assert.equal(r.list().length, 1);
});

test('a closed report cannot be reopened or changed', async () => {
  const { r } = db();
  await r.submit(report(), 'a');
  const o = (status, code) => parseOutcome({ ref: 'C-0001', status, code });
  assert.deepEqual(r.set(o('checking')), { ok: true });
  assert.deepEqual(r.set(o('not-upheld', 'source-agrees')), { ok: true });
  assert.deepEqual(r.set(o('corrected', 'corrected')), { error: 'closed' });
  assert.deepEqual(r.remove(['C-0001']), { left: 0 });
  assert.deepEqual(await r.submit(report(), 'a'), { ref: 'C-0001' });
});

test('only fixed outcomes can be published', () => {
  const ok = {
    ref: 'C-0001',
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
    n: 1,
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
  assert.match(html, /id="C-0001"/);
  assert.equal(reportNotice(new URLSearchParams({ new: '<img src=x>' })), '');
  assert.equal(
    reportNotice(new URLSearchParams({ problem: 'constructor' })),
    '',
  );
  assert.match(reportNotice(new URLSearchParams({ new: 'C-0001' })), /C-0001/);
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
