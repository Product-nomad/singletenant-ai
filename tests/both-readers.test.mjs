// One reader's yes never moves a date (Simon, 1 Jan 2027). The real scripts, run in the order the box runs them, on a copy of the
// site's own data: after each day, every date in every vendor profile and price sheet is compared with the day before.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { parse } from 'yaml';
import { answerOf } from '../src/lib/answers.mjs';
import { collectUnits, judge, withSecond } from '../src/lib/verify-desk.mjs';

for (const k of Object.keys(process.env))
  if (k.startsWith('GIT_')) delete process.env[k];
const root = mkdtempSync(join(tmpdir(), 'both-'));
after(() => rmSync(root, { recursive: true, force: true }));
const TODAY = '2027-02-01';
const DATA = ['src/content/vendors', 'data/pricing'];
const CIVO = 'src/content/vendors/civo.yaml';

function site() {
  const d = mkdtempSync(join(root, 's-'));
  const dirs = ['src/lib', 'src/schemas', 'data', 'ops/prompts', 'docs'];
  for (const p of [...dirs, 'src/content/vendors', 'scripts'])
    cpSync(p, join(d, p), { recursive: true });
  symlinkSync(resolve('node_modules'), join(d, 'node_modules'));
  writeFileSync(join(d, '.gitignore'), 'node_modules\n.verify/\n');
  writeFileSync(join(d, 'package.json'), '{"type":"module"}');
  const opts = { cwd: d, encoding: 'utf8', stdio: 'pipe' };
  const git = (...a) =>
    execFileSync(
      'git',
      ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...a],
      opts,
    );
  git('init', '-q');
  git('add', '-A');
  git('commit', '-qm', 'base');
  const node = (script, ...a) =>
    execFileSync('node', [`scripts/${script}.mjs`, ...a], opts);
  const read = (f) => readFileSync(join(d, f), 'utf8');
  const write = (f, t) => {
    mkdirSync(dirname(join(d, f)), { recursive: true });
    writeFileSync(join(d, f), t);
  };
  const json = (f) => JSON.parse(read(f));
  const reply = (f, rows) =>
    write(
      f,
      JSON.stringify({ subtype: 'success', result: JSON.stringify(rows) }),
    );
  const data = () =>
    Object.fromEntries(
      DATA.flatMap((p) =>
        readdirSync(join(d, p))
          .filter((f) => f.endsWith('.yaml'))
          .map((f) => [`${p}/${f}`, read(`${p}/${f}`)]),
      ),
    );
  return { node, read, write, json, reply, data };
}

// Every page can back every answer, each in words found on no other page.
const quoteFor = (url) =>
  `On ${url} the data stays put, SOC 2 Type II, SOC 3, ISO 27001, ISO 27017, ISO 27018, ISO 42001, DPA, HIPAA business associate, C5, dedicated servers`;
const page = (url) => `HTTP 200 ${url}\n${quoteFor(url)}.`;
// Both seats are blind: the first reading answers the questions too, and is never told what we publish.
const yes = (c) => ({
  answer: answerOf(c.field, c.value) ?? 'yes',
  quotes: c.urls.map(quoteFor),
});
const no = () => ({ answer: 'unknown' });
const same = (i) => ({ answer: i.to, quotes: i.urls.map(quoteFor) });
/** A piece of our own words, as a reader copies it. */
const piece = (v) => String(v).replace(/\s+/g, ' ').slice(0, 12);
const own = (c) => typeof c.value === 'string' && !answerOf(c.field, c.value);
const partly = (c) => ({
  answer: 'no',
  quotes: c.urls.map(quoteFor),
  missing: [piece(c.value)],
});

/** One 06:20 run. first(claim) and second(item) give the readers' answers; second null: that reading never happened. */
function day(s, first, second) {
  s.node('verify-desk', 'plan', TODAY);
  const files = new Map();
  for (const u of s.json('.verify/plan.json').units)
    for (const pg of u.pages) files.set(pg.text_file, pg.url);
  for (const [f, url] of files) s.write(f, page(url));
  const asked = JSON.parse(s.node('verify-desk', 'ask', TODAY));
  assert.equal(asked.model, 'sonnet');
  assert.match(s.read('.verify/ask1.txt'), /^You answer questions about/);
  const claims = s.json('.verify/plan.json').units.flatMap((u) => u.claims);
  s.reply(
    '.verify/one.json',
    claims.map((c, n) => ({ id: n + 1, ...first(c) })),
  );
  s.node('verify-desk', 'ingest', '.verify/one.json');
  s.node('verify-desk', 'pending');
  const { items } = s.json('.verify/second-items.json');
  if (second) {
    s.node('second-reader', 'ask', TODAY);
    assert.equal(s.read('.verify/ask2.txt'), s.read('.verify/ask1.txt'));
    s.reply(
      '.verify/two.json',
      s.json('.verify/second-asked.json').items.flatMap((a, n) => {
        const i = items.find((x) => x.key === a.key);
        return i ? [{ id: n + 1, ...second(i) }] : [];
      }),
    );
    s.node('second-reader', 'ingest', '.verify/two.json');
  }
  s.node('verify-desk', 'apply', TODAY);
  return { claims, items, report: s.json('.verify/report.json') };
}
/** Every source dated today: "file field url". */
const dated = (data) =>
  Object.entries(data).flatMap(([f, t]) =>
    (parse(t).sources ?? [])
      .filter((r) => r.verified === TODAY)
      .map((r) => `${f} ${r.field} ${r.url}`),
  );

test("one reader's yes moves no date anywhere, whichever reader says it", () => {
  const unknown = () => ({ answer: 'unknown' });
  for (const [name, first, second] of [
    ['the first alone, no second reading', yes, null],
    ['the first yes, the second unsure', yes, unknown],
    ['the first yes, the second no', yes, () => ({ answer: 'no' })],
    [
      'the first yes, the second with a made-up quote',
      yes,
      (i) => ({ answer: i.to, quotes: ['these words are on no page'] }),
    ],
    ['the second alone', no, same],
    ['the first in part, no second reading', partly, null],
    ['the first in part, the second unsure', partly, unknown],
    ['the first in part, the second in full', partly, same],
    [
      'both in part, each with another part open',
      partly,
      (i) => ({
        answer: 'no',
        quotes: i.urls.map(quoteFor),
        missing: [String(i.value).replace(/\s+/g, ' ').slice(-12)],
      }),
    ],
  ]) {
    const s = site();
    const before = s.data();
    const { claims, report } = day(s, first, second);
    assert.ok(claims.length > 10, name);
    assert.deepEqual(s.data(), before, name);
    assert.deepEqual(report.confirmed, [], name);
  }
});

test('both readers: only the sources both of them quoted are dated, and a later free check keeps to that', () => {
  const s = site();
  day(s, yes, same);
  assert.ok(dated(s.data()).length > 10, 'two readers do move dates');

  const t = site();
  const { claims, report } = day(t, yes, (i) => ({
    answer: i.to,
    quotes: [quoteFor(i.urls[0])],
  }));
  const allowed = claims.flatMap((c) =>
    c.kind === 'pricing' ? [] : [`${c.file} ${c.field} ${c.urls?.[0]}`],
  );
  const got = dated(t.data());
  assert.ok(got.length > 5);
  assert.deepEqual(
    got.filter((x) => !allowed.includes(x)),
    [],
  );
  const many = claims.filter((c) => c.urls?.length > 1);
  assert.ok(many.length > 0);
  const seen = t.json('.verify/seen.json');
  for (const c of many) {
    const key = `${c.vendor}#${c.field}`;
    assert.ok(report.incomplete_units.includes(key), 'read again');
    assert.ok(!seen[key], 'never re-dated free on one reading');
  }
});

test('a part both leave open: the sources of the rest are dated, the part is flagged', () => {
  const s = site();
  const { claims, report } = day(
    s,
    (c) => (own(c) ? partly(c) : no()),
    (i) =>
      i.statement
        ? {
            answer: 'no',
            quotes: [quoteFor(i.urls[0])],
            missing: [piece(i.value)],
          }
        : { answer: 'unknown' },
  );
  const words = claims.filter(own);
  assert.ok(words.length > 0);
  assert.deepEqual(
    dated(s.data()).sort(),
    words.map((c) => `${c.file} ${c.field} ${c.urls[0]}`).sort(),
  );
  assert.deepEqual(report.confirmed, []);
  for (const c of words)
    assert.ok(
      s
        .read('docs/SOURCE_UPGRADES.md')
        .includes(`| ${c.vendor} | ${c.field} |`),
      `${c.field} is flagged`,
    );
});

test("another job's new date, without a changed answer, needs the second reader too", () => {
  const bump = (s) => {
    s.write(CIVO, s.read(CIVO).replace(/\d{4}-\d{2}-\d{2}/g, TODAY));
    const f = 'data/pricing/baseten.yaml';
    s.write(f, s.read(f).replace(/^checked: .*/m, `checked: "${TODAY}"`));
  };
  const reading = (s, answer) => {
    assert.ok(Number(s.node('second-reader', 'plan', 'HEAD')) > 5);
    const { items, pages } = s.json('.verify/second-items.json');
    for (const p of pages) s.write(p.text_file, page(p.url));
    s.node('second-reader', 'ask', TODAY);
    s.reply(
      '.verify/two.json',
      items.map((i, n) => ({ id: n + 1, ...answer(i) })),
    );
    s.node('second-reader', 'ingest', '.verify/two.json');
  };
  const rows = (s) =>
    parse(s.read(CIVO)).sources.map(
      (r) => `${r.field} ${r.url} ${r.verified === TODAY}`,
    );
  for (const answer of [null, () => ({ answer: 'unknown' })]) {
    const s = site();
    const before = s.data();
    bump(s);
    if (answer) reading(s, answer);
    const r = JSON.parse(s.node('second-reader', 'enforce', 'HEAD', TODAY));
    assert.ok(r.undated.length > 10);
    assert.deepEqual(dated(s.data()), [], 'every source has its old date back');
    assert.deepEqual(parse(s.read(CIVO)), parse(before[CIVO]));
    assert.equal(
      s.read('data/pricing/baseten.yaml'),
      before['data/pricing/baseten.yaml'],
    );
  }
  const s = site();
  bump(s);
  reading(s, (i) =>
    i.field === 'tagline'
      ? { answer: 'yes', quotes: [quoteFor(i.urls[0])] }
      : { answer: 'unknown' },
  );
  s.node('second-reader', 'enforce', 'HEAD', TODAY);
  assert.deepEqual(
    rows(s).filter((r) => r.endsWith('true')),
    ['tagline https://www.civo.com/ai/cloud-gpu true'],
  );
});

test('a source added beside the old ones goes unless the second reader quotes it', () => {
  const extra = 'https://www.civo.com/new-page';
  const s = site();
  const before = s.read(CIVO);
  s.write(
    CIVO,
    before.replace(
      '  - field: regions\n',
      `  - field: regions\n    url: ${extra}\n    verified: "${TODAY}"\n  - field: regions\n`,
    ),
  );
  s.node('second-reader', 'enforce', 'HEAD', TODAY);
  assert.equal(s.read(CIVO), before);
});

test('a price sheet has one date, so every page of it needs both readers', () => {
  const text = `vendor: acme\nchecked: "2026-12-01"\nsources:\n  - url: https://a.example/p\n  - url: https://a.example/q\noffers:\n  - { gpu: H100, price: 2.5, per: hour, source: "https://a.example/p" }\n`;
  const [u] = collectUnits([{ path: 'acme.yaml', kind: 'pricing', text }]);
  const unit = { ...u, pages: u.urls.map((url) => ({ url, text_file: url })) };
  const plan = { units: [unit] };
  const quote = 'H100 costs 2.5 an hour';
  const pageOf = () => ({ ok: true, whole: true, text: quote });
  const id = unit.claims[0].id;
  const first = judge(
    plan,
    [{ id, verdict: 'confirmed', quotes: [quote] }],
    pageOf,
  );
  const items = [{ key: id, to: '2.5', field: 'offers[0]', urls: u.urls }];
  const r = withSecond(plan, first, items, () => ({
    answer: '2.5',
    quotes: [{ url: 'https://a.example/p', quote }],
  }));
  assert.deepEqual(r.confirmed, [id]);
  assert.deepEqual(r.incomplete_units, [unit.key], 'the other page is open');
});
