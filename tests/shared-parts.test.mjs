// Pilot: what is dedicated and what is shared (data/shared-parts/<vendor>.yaml).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { vendorMarkdown } from '../src/lib/markdown.mjs';
import {
  evidenceCount,
  loadSharedParts,
  partQuestionId,
  sharedPartQuestions,
  sharedPartsMarkdown,
} from '../src/lib/shared-parts.mjs';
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

test('shared says what keeps customers apart, and an unstated default says what can be asked for', () => {
  refuses((_, part) => {
    part('network').kept_apart_by = undefined;
  });
  refuses((_, part) => {
    part('storage').if_you_ask = undefined;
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

test('evidence about another product is a note and never counts', () => {
  const d = sharedPartsSchema.parse(raw());
  const caching = d.parts.find((p) => p.part === 'prompt-caching');
  assert.equal(caching.answer, 'no-evidence');
  assert.match(caching.notes[0].url, /serverless/);
  for (const v of files)
    for (const p of sharedPartsSchema.parse(raw(v)).parts)
      if (p.answer !== 'no-evidence')
        for (const s of p.sources) assert.doesNotMatch(s.url, /serverless/);
});

test('every gap is an open question for that vendor, dated from when we first looked', () => {
  for (const v of files) {
    const d = sharedPartsSchema.parse(raw(v));
    const name = vendors.find((x) => x.slug === v).name;
    const qs = sharedPartQuestions(d, name);
    assert.equal(qs.length, 8 - evidenceCount(d));
    for (const q of qs) {
      assert.ok(q.question.includes(d.product) && q.question.endsWith('?'));
      assert.doesNotMatch(q.question, /(\b\w+) \1\b/);
      assert.equal(q.vendor, v);
      assert.match(q.since, /^\d{4}-\d\d-\d\d$/);
    }
  }
});

test('the section leaves the page once its check is more than 60 days old', () => {
  const { checked } = raw();
  const plus = (n) =>
    new Date(Date.parse(checked) + n * 86_400_000).toISOString().slice(0, 10);
  assert.ok(loadSharedParts(plus(60)).has('coreweave'));
  assert.equal(loadSharedParts(plus(61)).has('coreweave'), false);
  assert.throws(() => loadSharedParts(plus(-1)), /future/);
});

test('the markdown twin carries every answer, note, source and date, and says pilot', () => {
  for (const v of files) {
    const d = sharedPartsSchema.parse(raw(v));
    const vendor = vendors.find((x) => x.slug === v);
    const md = vendorMarkdown(vendor, { sharedParts: d });
    assert.ok(md.includes(sharedPartsMarkdown(d)));
    assert.match(md, /## What is dedicated and what is shared \(pilot\)/);
    for (const p of d.parts) {
      for (const s of [...p.sources, ...p.notes]) assert.ok(md.includes(s.url));
      for (const x of [p.summary, p.kept_apart_by, p.if_you_ask])
        if (x) assert.ok(md.includes(x));
    }
    assert.doesNotMatch(vendorMarkdown(vendor), /pilot/i);
  }
});

test('the built pages show the eight answers and link each gap to its question', (t) => {
  const page = (p) => readFileSync(`dist/${p}/index.html`, 'utf8');
  if (!existsSync('dist/vendors/nscale/index.html')) return t.skip();
  if (!page('vendors/nscale').includes('id="shared-parts"'))
    return t.skip('dist is older');
  const questions = page('open-questions');
  for (const [v, d] of loadSharedParts()) {
    const html = page(`vendors/${v}`);
    assert.equal(html.match(/data-answer="/g).length, 8);
    for (const p of d.parts.filter((x) => x.answer === 'no-evidence')) {
      const id = partQuestionId(d, p.part);
      assert.ok(html.includes(`/open-questions/#${id}"`), id);
      assert.ok(questions.includes(`id="${id}"`), id);
    }
  }
});
