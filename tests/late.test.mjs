// One late answer never stops other corrections, and no buyer sees an old answer presented as current (Simon, 31 Dec 2026).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { buildDay } from '../src/lib/build-day.mjs';
import { certScopeCounts } from '../src/lib/cert-scope.mjs';
import { loadChanges, loadNoEvidence } from '../src/lib/change-log.mjs';
import { checkClaim } from '../src/lib/claims.mjs';
import { differencesSummary } from '../src/lib/compare.mjs';
import { dataGateIssues } from '../src/lib/data-gates.mjs';
import { datasetRecords } from '../src/lib/dataset.mjs';
import {
  addDays,
  answerDates,
  LATE_LIMIT,
  lateAnswers,
  lateState,
  recordWithoutLate,
  withoutLate,
} from '../src/lib/late.mjs';
import { vendorMarkdown } from '../src/lib/markdown.mjs';
import { openQuestions } from '../src/lib/open-questions.mjs';
import {
  buildShortlist,
  changedSince,
  readSnapshot,
  toHash,
  toSnapshot,
} from '../src/lib/shortlist.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const TODAY = '2027-01-15';
const OLD = addDays(TODAY, -60);
const real = readVendors();
const sheets = readdirSync('data/pricing')
  .filter((f) => f.endsWith('.yaml'))
  .map((f) => parse(readFileSync(`data/pricing/${f}`, 'utf8')));
/** The real data, all checked on one day, with the first `n` answers (or the ones named) last checked 60 days ago. */
function site(pick, checked = addDays(TODAY, -1)) {
  let left = typeof pick === 'number' ? pick : 0;
  const vendors = structuredClone(real);
  for (const v of vendors) {
    const late = new Set();
    for (const f of answerDates(v).keys())
      if (
        typeof pick === 'number' ? left-- > 0 : pick.includes(`${v.slug}/${f}`)
      )
        late.add(f);
    for (const s of v.sources) s.verified = late.has(s.field) ? OLD : checked;
    for (const c of v.compliance)
      c.verified = late.has(`compliance.${c.cert}`) ? OLD : checked;
  }
  const pricing = sheets.map((p) => ({ ...structuredClone(p), checked }));
  return { vendors, pricing, today: TODAY };
}
const records = (vendors) => datasetRecords(vendors.map((data) => ({ data })));
const dataset = (vendors) => ({ vendors: records(vendors) });
const lateIssues = (s, lateBefore) =>
  dataGateIssues({ ...s, lateBefore }).filter((i) => i.kind === 'late');
const certified = real.find((v) =>
  v.compliance.some((c) => c.cert === 'SOC2_TYPE2'),
);
const LATE_CERT = `${certified.slug}/compliance.SOC2_TYPE2`;

test('one late answer: a correction to another answer still goes out, and only the late one is hidden', () => {
  const s = site([LATE_CERT]);
  const other = s.vendors.find((v) => v.slug !== certified.slug);
  other.regions = ['GB']; // the correction
  assert.deepEqual(lateIssues(s), []);
  const shown = s.vendors.map((v) => withoutLate(v, TODAY));
  assert.deepEqual(shown.find((v) => v.slug === other.slug).regions, ['GB']);
  assert.deepEqual(
    shown.flatMap((v) => v.being_rechecked.map((l) => `${v.slug}/${l.field}`)),
    [LATE_CERT],
  );
});

test('many late answers: nothing goes out, except the change that brings the number down', () => {
  const total = lateState(site(0)).total;
  const limit = Math.floor(total * LATE_LIMIT);
  // "sovereign for" can't outlast what it rests on, so a few more answers than `n` may be late.
  const atLimit = [...Array(total).keys()]
    .map((n) => site(n))
    .findLast((s) => lateState(s).late.length <= limit);
  assert.deepEqual(lateIssues(atLimit), []);
  const over = site(total / 2);
  assert.equal(lateIssues(over).length, 1);
  assert.match(lateIssues(over)[0].detail, /daily check has stopped working/);
  const late = lateState(over).late.length;
  assert.equal(lateIssues(over, late).length, 1, 'an unrelated correction');
  assert.deepEqual(lateIssues(over, late + 1), [], 'a re-check gets through');
  assert.equal(lateIssues(over, late - 1).length, 1, 'more late is never help');
});

test('no single vendor or page can block the site by itself', () => {
  const { total } = lateState(site(0));
  const perVendor = Math.max(...real.map((v) => answerDates(v).size));
  const perPage = new Map();
  for (const v of real)
    for (const s of v.sources)
      perPage.set(
        s.url,
        (perPage.get(s.url) ?? new Set()).add(`${v.slug}/${s.field}`),
      );
  const most = Math.max(perVendor, ...[...perPage.values()].map((x) => x.size));
  assert.ok(most <= total * LATE_LIMIT, `${most} of ${total}`);
});

test('59 days is shown, 60 is not, and the input is never changed', () => {
  const v = structuredClone(site([LATE_CERT]).vendors).find(
    (x) => x.slug === certified.slug,
  );
  const before = structuredClone(v);
  assert.deepEqual(lateAnswers(v, addDays(TODAY, -1)), []);
  assert.equal(lateAnswers(v, TODAY).length, 1);
  withoutLate(v, TODAY);
  assert.deepEqual(v, before);
});

test('a late answer is out of the counts, and says so instead of "not verified"', () => {
  const s = site([LATE_CERT]);
  const shown = s.vendors.map((v) => withoutLate(v, TODAY));
  assert.equal(
    certScopeCounts(shown).total,
    certScopeCounts(s.vendors).total - 1,
  );
  const v = shown.find((x) => x.slug === certified.slug);
  const md = vendorMarkdown(v, { today: TODAY });
  assert.match(md, /SOC 2 Type II \| Being re-checked/);
  assert.match(md, /last checked 2026-11-16/);
  assert.ok(
    !openQuestions(records(shown), loadChanges(), loadNoEvidence()).some(
      (q) => q.vendor === v.slug && q.field === 'compliance.SOC2_TYPE2',
    ),
    'our late check isn’t an open question for the vendor',
  );
});

test('a comparison never says "only A" while B’s answer is being re-checked', () => {
  const s = site([LATE_CERT]);
  const shown = s.vendors.map((v) => withoutLate(v, TODAY));
  const b = shown.find((v) => v.slug === certified.slug);
  for (const a of shown.filter((v) => v.slug !== b.slug)) {
    const text = differencesSummary(a, b)
      .map((d) => d.text)
      .join(' ');
    assert.doesNotMatch(
      text,
      new RegExp(`Only ${a.name}[^.]*SOC 2 Type II`),
      a.slug,
    );
    assert.match(text, /Being re-checked for .*SOC 2 Type II/);
  }
});

test('the shortlist and the claim checker leave it out on the day, even from a file built earlier', () => {
  const s = site([LATE_CERT]);
  const file = dataset(s.vendors); // built with the answer still in it
  const r = { certifications: ['SOC2_TYPE2'] };
  const list = buildShortlist(file, r, TODAY);
  const f = list.vendors
    .find((v) => v.slug === certified.slug)
    .findings.find((x) => /SOC 2/.test(x.requirement));
  assert.equal(f.status, 'unconfirmed');
  assert.match(f.finding, /Being re-checked/);
  const claim = JSON.stringify(
    checkClaim(`${certified.name} is SOC 2 Type II certified`, {
      dataset: file,
      open: [],
      today: TODAY,
    }),
  );
  assert.match(claim, /re-checked/i);
  assert.doesNotMatch(claim, /not on record/i);
});

test('an answer going late, or coming back, is not reported as a change', () => {
  const r = { certifications: ['SOC2_TYPE2'] };
  const file = dataset(site([LATE_CERT]).vendors);
  const link = (day) => `#${toHash(r)}&${toSnapshot(file, r, day)}`;
  const changed = (hash, day) =>
    changedSince(file, [], r, readSnapshot(hash), day).changed;
  const before = addDays(TODAY, -1);
  assert.deepEqual(changed(link(before), TODAY), []);
  assert.deepEqual(changed(link(TODAY), before), []);
});

test('"sovereign for" goes with the answers it is worked out from', () => {
  const v = real.find((x) => x.sovereign_for.length);
  const s = site([`${v.slug}/sovereignty.parent_jurisdiction`]);
  const shown = withoutLate(
    s.vendors.find((x) => x.slug === v.slug),
    TODAY,
  );
  assert.deepEqual(shown.sovereign_for, []);
  assert.equal(shown.sovereignty.parent_jurisdiction, 'unknown');
});

test('a published record is cut the same way as a vendor file', () => {
  for (const pick of [3, 40, 400]) {
    const { vendors } = site(pick);
    const built = records(vendors.map((v) => withoutLate(v, TODAY)));
    const onTheDay = records(vendors).map((r) => recordWithoutLate(r, TODAY));
    for (const [i, r] of built.entries())
      for (const k of [
        'category',
        'compliance',
        'regions',
        'deployment_models',
        'sovereign_for',
        'parent_jurisdiction',
        'being_rechecked',
        'last_verified',
      ])
        assert.deepEqual(onTheDay[i][k] ?? [], r[k], `${r.slug} ${k}`);
  }
});

test('nothing reads the vendor collection except through getVendors', () => {
  const files = readdirSync('src', { recursive: true })
    .map(String)
    .filter((f) => /\.(astro|ts|mjs)$/.test(f) && f !== 'lib/vendors.ts')
    // Shows vendors' names only; a rule page, so any edit waits 48 hours.
    .filter((f) => f !== 'pages/corrections.astro');
  assert.ok(files.length > 50);
  for (const f of files)
    assert.doesNotMatch(
      readFileSync(`src/${f}`, 'utf8'),
      /getCollection\(\s*'vendors'|getEntry\(\s*'vendors'/,
      f,
    );
});

test('the corrections page uses nothing of a vendor but its name', () => {
  const page = readFileSync('src/pages/corrections.astro', 'utf8');
  const uses = [...page.matchAll(/v\.data\.(\w+)/g)].map((m) => m[1]);
  assert.deepEqual(new Set(uses), new Set(['slug', 'name']));
});

test('BUILD_DAY must be a date', () => {
  assert.equal(buildDay({ BUILD_DAY: '2027-02-04' }), '2027-02-04');
  assert.throws(() => buildDay({ BUILD_DAY: 'soon' }));
  assert.match(buildDay({}), /^\d{4}-\d{2}-\d{2}$/);
});
