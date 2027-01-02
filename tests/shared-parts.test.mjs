// Pilot: what is dedicated and what is shared (data/shared-parts/<vendor>.yaml).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { joinLines } from '../scripts/shared-parts-pages.mjs';
import { vendorMarkdown } from '../src/lib/markdown.mjs';
import {
  answerLabel,
  CELL_KEY,
  evidenceCount,
  leftOut,
  loadSharedParts,
  overview,
  overviewMarkdown,
  partLists,
  partQuestionId,
  sharedPartQuestions,
  sharedPartsMarkdown,
  views,
} from '../src/lib/shared-parts.mjs';
import {
  answersToCheck,
  checkAnswer,
  fingerprint,
  pageText,
} from '../src/lib/shared-parts-check.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';
import { PARTS, sharedPartsSchema } from '../src/schemas/shared-parts.mjs';

const raw = (v = 'coreweave') =>
  parse(readFileSync(`data/shared-parts/${v}.yaml`, 'utf8'));
const files = readdirSync('data/shared-parts').map((f) =>
  f.replace('.yaml', ''),
);
const vendors = readVendors('src/content/vendors');
const ok = (d) => sharedPartsSchema.safeParse(d).success;
const refuses = (change, vendor) => {
  const d = raw(vendor);
  assert.ok(ok(d));
  change(d, (name) => d.parts.find((p) => p.part === name));
  assert.equal(ok(d), false);
};

test('every file is valid, names a real vendor and covers the eight parts in order', () => {
  assert.equal(PARTS.length, 8);
  for (const v of files) {
    const d = sharedPartsSchema.parse(raw(v));
    assert.ok(vendors.some((x) => x.slug === v));
    assert.deepEqual(
      d.parts.map((p) => p.part),
      [...PARTS],
    );
  }
});

test('an answer needs a quote; "no evidence" needs pages read, a first date and no quote', () => {
  refuses((_, part) => {
    part('gpu').sources[0].quote = undefined;
  });
  refuses((_, part) => {
    part('logs').sources[0].quote = 'x';
  });
  refuses((_, part) => {
    part('logs').sources = [];
  });
  refuses((_, part) => {
    part('logs').first_looked = undefined;
  });
  refuses((d, part) => {
    part('logs').first_looked = '2099-01-01';
    assert.ok(d.checked < '2099');
  });
});

test('shared says what keeps customers apart, an unstated default says what to ask for, limited access says the limit', () => {
  const cks = (d, name) => d.second_view.parts.find((p) => p.part === name);
  refuses((d) => {
    cks(d, 'network').kept_apart_by = undefined;
  });
  refuses((d) => {
    cks(d, 'storage').if_you_ask = undefined;
  });
  refuses((_, part) => {
    part('staff-access').limit = undefined;
  });
  refuses((_, part) => {
    part('gpu').answer = 'customer-choice';
  });
});

test('a missing part and a marketing page are refused', () => {
  refuses((d) => d.parts.pop());
  refuses((_, part) => {
    part('gpu').sources[0].url = 'https://www.coreweave.com/blog/isolation';
  });
});

test('evidence about another product is a note and never an answer', () => {
  for (const v of files)
    for (const view of views(sharedPartsSchema.parse(raw(v))))
      for (const p of view.parts)
        if (p.answer !== 'no-evidence')
          for (const s of p.sources) assert.doesNotMatch(s.url, /serverless/);
});

test('vendors are compared on managed dedicated inference; the Kubernetes findings are a labelled second view', () => {
  assert.equal(raw('coreweave').product, 'CoreWeave Dedicated Inference');
  assert.match(raw('coreweave').second_view.product, /Kubernetes/);
  assert.match(raw('nscale').product_note.text, /beta for private cloud/);
  const host = raw('nscale').parts.find((p) => p.part === 'host-server');
  // Its cluster can be virtual machines, so "No other customer shares it" doesn't cover the server underneath.
  assert.equal(answerLabel(host), 'Not stated');
  assert.equal(host.notes[0].quote, 'No other customer shares it.');
});

test('every gap is an open question for that vendor, dated from when we first looked', () => {
  const ids = [];
  for (const v of files) {
    const d = sharedPartsSchema.parse(raw(v));
    const qs = sharedPartQuestions(d, vendors.find((x) => x.slug === v).name);
    assert.equal(
      qs.length,
      views(d).reduce((n, x) => n + 8 - evidenceCount(x), 0),
    );
    for (const q of qs) {
      ids.push(q.id);
      assert.ok(q.question.endsWith('?'));
      assert.ok(views(d).some((x) => q.question.includes(x.product)));
      assert.doesNotMatch(q.question, /(\b\w+) \1\b/);
      assert.equal(q.vendor, v);
      assert.match(q.since, /^\d{4}-\d\d-\d\d$/);
    }
  }
  assert.equal(new Set(ids).size, ids.length);
});

test('the section leaves the page once its check is 60 days old', () => {
  const { checked } = raw();
  const plus = (n) =>
    new Date(Date.parse(checked) + n * 86_400_000).toISOString().slice(0, 10);
  assert.ok(loadSharedParts(plus(59), {}).has('coreweave'));
  assert.equal(loadSharedParts(plus(60), {}).has('coreweave'), false);
  assert.throws(() => loadSharedParts(plus(-1), {}), /future/);
});

// ---------- the monthly re-check ----------
const [gpu] = answersToCheck([sharedPartsSchema.parse(raw('fireworks-ai'))]);
const logs = answersToCheck([sharedPartsSchema.parse(raw('coreweave'))]).find(
  (a) => a.key === 'coreweave/main/logs',
);
const says = (html) => () => ({ state: 'ok', text: pageText(html) });
const GPU =
  '<p>Each cluster is private and dedicated deployments use <b>single-tenant</b> GPUs.</p>';
const first = checkAnswer(gpu, undefined, says(GPU), '2027-01-02');

test('an unchanged page confirms the answer and moves its date', () => {
  assert.equal(first.flag, undefined);
  const next = checkAnswer(
    gpu,
    first,
    says(`<h1>New design</h1>${GPU}<p>Other news.</p>`),
    '2027-02-02',
  );
  assert.equal(next.flag, undefined);
  assert.equal(next.read, '2027-02-02');
});

test('a source that stops saying it, qualifies it, or goes away flags the answer', () => {
  const flag = (page) => {
    const r = checkAnswer(gpu, first, page, '2027-02-02');
    assert.equal(r.read, '2027-01-02');
    return r.flag?.why;
  };
  assert.equal(flag(says('<p>Deployments use fast GPUs.</p>')), 'quote');
  assert.equal(
    flag(says(GPU.replace('GPUs.', 'GPUs on the Enterprise plan only.'))),
    'context',
  );
  assert.equal(
    flag(() => ({ state: 'missing' })),
    'missing',
  );
});

test('new wording on a page that did not say flags the open part, unrelated edits do not', () => {
  const was = checkAnswer(
    logs,
    undefined,
    says('<p>View logs.</p>'),
    '2027-01-02',
  );
  const now = (html) =>
    checkAnswer(logs, was, says(html), '2027-02-02').flag?.why;
  assert.equal(now('<p>View logs.</p><p>Billing is monthly.</p>'), undefined);
  assert.equal(
    now('<p>View logs.</p><p>Logs are stored apart for each customer.</p>'),
    'gap',
  );
});

test('a page that could not be read confirms nothing and clears nothing', () => {
  const unread = () => ({ state: 'unread' });
  const r = checkAnswer(gpu, first, unread, '2027-02-02');
  assert.deepEqual([r.read, r.unread, r.flag], ['2027-01-02', true, undefined]);
  const flagged = checkAnswer(gpu, first, says('<p>x</p>'), '2027-02-02');
  assert.equal(
    checkAnswer(gpu, flagged, unread, '2027-02-09').flag.since,
    '2027-02-02',
  );
  assert.equal(
    checkAnswer(gpu, flagged, says(GPU), '2027-03-02').flag,
    undefined,
  );
});

test('a flag shows on the page, takes the part off the answered list, and clears when the part is re-read', () => {
  const file = sharedPartsSchema.parse(raw('fireworks-ai'));
  const rec = checkAnswer(gpu, first, says('<p>x</p>'), '2027-01-20');
  const load = (f, day) =>
    loadSharedParts(day, { [gpu.key]: rec }, [f]).get('fireworks-ai');
  const d = load(file, '2027-01-20');
  assert.match(
    sharedPartsMarkdown(d),
    /\*\*Being re-checked:\*\* A source no longer says this/,
  );
  assert.deepEqual(partLists(d).at(-1), ['Being re-checked', 'GPU']);
  const reread = structuredClone(file);
  reread.parts[0].checked = '2027-01-21';
  assert.equal(load(reread, '2027-01-21').parts[0].flag, undefined);
  // Nobody re-reads it: past the 60-day line the answer itself goes.
  const kept = Object.fromEntries(
    answersToCheck([file])
      .slice(1)
      .map((a) => [a.key, { checked: a.checked, read: '2027-03-02' }]),
  );
  const late = loadSharedParts('2027-03-10', { ...kept, [gpu.key]: rec }, [
    file,
  ]).get('fireworks-ai');
  assert.equal(late.parts[0].answer, 'withdrawn');
  assert.equal(late.parts[0].summary, undefined);
  assert.equal(late.parts[7].answer, 'staff-limited');
});

test('the markdown twin carries every answer, note, source and date, and says pilot', () => {
  for (const v of files) {
    const d = loadSharedParts(raw(v).checked, {}).get(v);
    const vendor = vendors.find((x) => x.slug === v);
    const md = vendorMarkdown(vendor, { sharedParts: d });
    assert.ok(md.includes(sharedPartsMarkdown(d)));
    assert.match(md, /## What is dedicated and what is shared \(pilot\)/);
    for (const p of views(d).flatMap((x) => x.parts)) {
      for (const s of [...p.sources, ...p.notes]) assert.ok(md.includes(s.url));
      for (const x of [p.summary, p.limit, p.kept_apart_by, p.if_you_ask])
        if (x) assert.ok(md.includes(x));
    }
    assert.doesNotMatch(md, /\d of 8|\d of \d parts/);
    assert.doesNotMatch(vendorMarkdown(vendor), /\(pilot\)/i);
  }
});

test('the built pages show the eight answers and link each gap to its question', (t) => {
  const page = (p) => readFileSync(`dist/${p}/index.html`, 'utf8');
  if (!existsSync('dist/vendors/nscale/index.html')) return t.skip();
  if (!page('vendors/nscale').includes('data-view="main"'))
    return t.skip('dist is older');
  const questions = page('open-questions');
  for (const [v, d] of loadSharedParts()) {
    const html = page(`vendors/${v}`);
    assert.equal(html.match(/data-answer="/g).length, 8 * views(d).length);
    assert.doesNotMatch(html, /\d of 8|\d of \d parts/);
    for (const view of views(d))
      for (const p of view.parts.filter((x) => x.answer === 'no-evidence')) {
        const id = partQuestionId(view, p.part);
        if (!p.flag) assert.ok(html.includes(`/open-questions/#${id}"`), id);
        assert.ok(questions.includes(`id="${id}"`), id);
      }
  }
});

const names = new Map(vendors.map((v) => [v.slug, v.name]));
const day = '2026-12-31';
const all = () => [...loadSharedParts(day, {}).values()];

test('the overview lists every vendor once, A to Z, with eight parts and no score', () => {
  const o = overview(all(), names);
  assert.deepEqual(o.rows.map((r) => r.vendor).sort(), [...files].sort());
  const shown = o.rows.map((r) => r.name);
  assert.deepEqual(
    shown,
    [...shown].sort((a, b) => a.localeCompare(b, 'en')),
  );
  for (const r of o.rows)
    assert.deepEqual(
      r.cells.map((c) => c.part),
      [...PARTS],
    );
  const words = new Set(CELL_KEY.map(([w]) => w));
  for (const r of o.rows) for (const c of r.cells) assert.ok(words.has(c.word));
  assert.doesNotMatch(
    overviewMarkdown(o, names),
    /\d of (8|eight)|\bbest\b|\btop\b|score:/i,
  );
});

test('"Not stated" never reads as shared: only a quoted answer can say Shared', () => {
  const o = overview(all(), names);
  for (const d of all()) {
    const row = o.rows.find((r) => r.vendor === d.vendor);
    d.parts.forEach((p, i) => {
      const { word, more } = row.cells[i];
      if (p.answer === 'no-evidence')
        assert.deepEqual(
          [word, more],
          [p.uncovered ? 'Not verified' : 'Not stated', undefined],
        );
      if (word === 'Shared')
        assert.ok(
          p.answer.startsWith('shared') && p.sources.every((s) => s.quote),
        );
    });
  }
  assert.match(
    overviewMarkdown(o, names),
    /Not stated\*\*: .*doesn't mean shared/,
  );
});

test('every vendor is either in the table or left out with a reason, never both', () => {
  const o = overview(all(), names);
  const left = leftOut(o, names).flatMap((g) => g.vendors);
  assert.deepEqual(
    [...left, ...files].sort(),
    vendors.map((v) => v.slug).sort(),
  );
  // A vendor added by the desk needs nobody to put it on a list (Simon, 2 Jan 2027).
  const more = new Map([...names, ['new-host', 'New Host']]);
  assert.match(overviewMarkdown(o, more), /New Host: New to this site\./);
});

test('the headline follows the data: the count moves by itself, and one answer in doubt takes the claim away', () => {
  const data = all();
  const o = overview(data, names);
  const around = ['network', 'storage', 'control-plane'];
  const promise = data.filter((d) =>
    d.parts.some((p) => around.includes(p.part) && p.answer === 'dedicated'),
  );
  assert.equal(o.counts.around, promise.length);
  assert.equal(o.counts.vendors, data.length);
  const none = data.map((d) => ({
    ...d,
    parts: d.parts.map((p) =>
      around.includes(p.part) ? { ...p, answer: 'no-evidence' } : p,
    ),
  }));
  const tail =
    ', by default, that the network, storage or control plane is yours alone';
  assert.equal(
    overview(none, names).headline,
    `None of the ${data.length} AI hosts we checked publicly promises${tail}`,
  );
  const set = (rows, howMany, change) =>
    rows.map((d, i) => ({
      ...d,
      parts: d.parts.map((p) =>
        i < howMany && p.part === 'storage' ? { ...p, ...change } : p,
      ),
    }));
  const own = { answer: 'dedicated' };
  assert.equal(
    overview(set(none, 1, own), names).headline,
    `Only 1 of the ${data.length} AI hosts we checked publicly promises${tail}`,
  );
  assert.equal(
    overview(set(none, 2, own), names).headline,
    `Only 2 of the ${data.length} AI hosts we checked publicly promise${tail}`,
  );
  const neutral = 'What AI hosts publicly promise is yours alone';
  assert.equal(overview(set(none, data.length, own), names).headline, neutral);
  for (const change of [
    { flag: { why: 'gap', since: day } },
    { answer: 'withdrawn' },
  ])
    assert.equal(overview(set(none, 1, change), names).headline, neutral);
});

test('code in a page is not its words: a rebuild is no change, a new sentence is', () => {
  const page = (build, extra = '') =>
    `Customers can use virtual networks to isolate traffic.${extra}\n{"buildId":"${build}","nav":[{"title":"Network"},{"title":"Shared storage"}]}\n_jsx(p,{children:\`Our network is shared by customers ${build}\`})`;
  const print = (text) => fingerprint(text, 'network');
  assert.equal(print(page('a1')).length, 1);
  assert.deepEqual(print(page('a1')), print(page('b2')));
  assert.notDeepEqual(
    print(page('a1')),
    print(page('a1', ' Every customer shares one network.')),
  );
  const quote = 'virtual networks to isolate traffic';
  assert.deepEqual(
    fingerprint(page('a1'), 'network', quote),
    fingerprint(page('b2'), 'network', quote),
  );
  assert.ok(
    fingerprint('{"text":"only in code here"}', 'network', 'only in code here'),
  );
});

test('a PDF contract is read as sentences, not lines', () => {
  const t = joinLines(
    '   • Remote access: limited to account identifiers and technical\n       metadata and only under safeguards.\n\n2. Next <part>',
  );
  assert.ok(
    t.includes(
      'limited to account identifiers and technical metadata and only',
    ),
  );
  assert.ok(t.includes('\n2. Next <part>'));
});

test('the built overview shows the headline, every vendor and every answer', (t) => {
  if (!existsSync('dist/dedicated-or-shared/index.html')) return t.skip();
  const html = readFileSync('dist/dedicated-or-shared/index.html', 'utf8');
  const o = overview([...loadSharedParts().values()], names);
  assert.ok(html.includes(`>${o.headline}</h1>`));
  assert.equal(html.match(/<td role="cell"/g).length, o.counts.answers);
  for (const r of o.rows)
    assert.ok(html.includes(`/vendors/${r.vendor}/#shared-parts`));
});
