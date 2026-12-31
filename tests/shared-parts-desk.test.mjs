// A flagged answer in the dedicated-or-shared pilot is settled without a person, or left alone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { answersToCheck, checkAnswer } from '../src/lib/shared-parts-check.mjs';
import {
  agree,
  due,
  editFile,
  flaggedItems,
  newPart,
  settleFree,
} from '../src/lib/shared-parts-desk.mjs';
import { sharedPartsSchema } from '../src/schemas/shared-parts.mjs';

const today = '2027-01-10';
const FILE = 'data/shared-parts/fireworks-ai.yaml';
const text = readFileSync(FILE, 'utf8');
const file = () => sharedPartsSchema.parse(parse(text));
const said = (d) => {
  const pages = new Map();
  for (const a of answersToCheck([d]))
    for (const s of a.sources)
      pages.set(s.url, `${pages.get(s.url) ?? 'A page.'}\n${s.quote ?? ''}`);
  return pages;
};
/** The item for one part after the pages went from `before` to `after`. */
function flagged(part, after) {
  const d = file();
  const before = said(d);
  const a = answersToCheck([d]).find(
    (x) => x.key === `fireworks-ai/main/${part}`,
  );
  const at = (m) => (u) =>
    m.get(u) === null
      ? { state: 'missing' }
      : m.get(u) === undefined
        ? { state: 'unread' }
        : { state: 'ok', text: m.get(u) };
  const base = checkAnswer(a, undefined, at(before), d.checked);
  const now = new Map(before);
  after(now, a);
  const check = checkAnswer(a, base, at(now), today);
  const [item] = flaggedItems([d], { [a.key]: check });
  return { item, page: at(now), base };
}
const SEC = 'https://fireworks.ai/security';
const without =
  (q, plus = '') =>
  (m) =>
    m.set(SEC, `${m.get(SEC).replace(q, '')}\n${plus}`);
const GPU_Q = 'dedicated deployments use single-tenant GPUs';

test('a page that says the same again is confirmed by script, with no reading', () => {
  const { item, page } = flagged('gpu', without(GPU_Q));
  assert.equal(item.check.flag.why, 'quote');
  const back = (u) =>
    u === SEC ? { state: 'ok', text: `A page.\n${GPU_Q}` } : page(u);
  assert.deepEqual(settleFree(item, back, today), { how: 'same' });
  const part = newPart(item, { answer: 'dedicated' }, back, today);
  assert.equal(part.checked, today);
  assert.equal(part.summary, item.current.summary);
});

test('when no page says anything about the part any more, two readers must say so before the answer goes', () => {
  const { item, page } = flagged('staff-access', (m) => {
    for (const u of m.keys()) m.set(u, 'We host models.');
  });
  assert.equal(settleFree(item, page, today).how, 'read');
  const silent = { verdict: 'not_stated' };
  assert.equal(agree(item, silent, { verdict: 'unsure' }, page), null);
  const part = newPart(item, agree(item, silent, silent, page), page, today);
  assert.equal(part.answer, 'no-evidence');
  assert.equal(part.first_looked, today);
  assert.ok(!/shared/i.test(part.summary));
  assert.ok(part.sources.every((s) => !s.quote));
  const out = parse(editFile(text, item, part, page));
  assert.equal(
    out.parts.find((p) => p.part === 'staff-access').answer,
    'no-evidence',
  );
});

test('a page that could not be opened settles nothing', () => {
  const { item, page } = flagged('gpu', without(GPU_Q));
  const blocked = (u) => (u === SEC ? { state: 'unread' } : page(u));
  assert.equal(settleFree(item, blocked, today).how, 'unread');
});

const NEW =
  'On dedicated deployments, GPUs may be shared between customers in the same region.';
const changed = (over = {}) => ({
  id: 1,
  verdict: 'changed',
  answer: 'shared',
  summary: 'Other customers can use the same GPUs.',
  sources: [{ url: SEC, quote: NEW }],
  ...over,
});
test('two readings that agree, with quotes on the page, change the answer', () => {
  const { item, page } = flagged('gpu', without(GPU_Q, NEW));
  assert.equal(settleFree(item, page, today).how, 'read');
  const d = agree(
    item,
    changed(),
    changed({ verdict: 'answer', summary: 'Shared GPUs.' }),
    page,
  );
  const out = sharedPartsSchema.parse(
    parse(editFile(text, item, newPart(item, d, page, today), page)),
  );
  const gpu = out.parts.find((p) => p.part === 'gpu');
  assert.equal(gpu.answer, 'shared');
  assert.equal(gpu.checked, today);
  assert.deepEqual(
    out.parts.slice(1),
    file().parts.slice(1),
    'nothing else moves',
  );
});

test('anything less than agreement and a real quote leaves the answer alone', () => {
  const { item, page } = flagged('gpu', without(GPU_Q, NEW));
  const no = (a, b = changed()) => assert.equal(agree(item, a, b, page), null);
  no({ id: 1, verdict: 'not_stated' });
  no({ id: 1, verdict: 'unsure' });
  no(undefined);
  no(changed({ answer: 'dedicated' }));
  no(changed({ sources: [] }));
  no(changed({ sources: [{ url: SEC, quote: 'GPUs are always shared' }] }));
  no(changed({ sources: [{ url: 'https://example.com/', quote: NEW }] }));
  // An answer the schema refuses never reaches the file.
  const odd = changed({ answer: 'prompts-not-kept' });
  const d = agree(item, odd, odd, page);
  assert.throws(() =>
    editFile(text, item, newPart(item, d, page, today), page),
  );
});

test('a second reader who gives our own answer without knowing it confirms it, in our wording', () => {
  const words = 'dedicated deployments come with single-tenant GPUs';
  const { item, page } = flagged('gpu', without(GPU_Q, words));
  const row = (verdict) => ({
    verdict,
    answer: 'dedicated',
    summary: 'Other wording.',
    sources: [{ url: SEC, quote: words }],
  });
  for (const first of ['same', 'changed']) {
    const d = agree(item, row(first), row('answer'), page);
    const part = newPart(item, d, page, today);
    assert.equal(part.answer, 'dedicated');
    assert.equal(part.summary, item.current.summary);
    assert.equal(part.sources[0].quote, words);
  }
});

test('new wording on a silent page can open an answer; "still doesn\'t say" keeps the first date', () => {
  const words =
    'Every dedicated deployment runs on servers no other customer uses.';
  const { item, page } = flagged('host-server', (m) =>
    m.set(SEC, `${m.get(SEC)}\n${words}`),
  );
  assert.equal(item.check.flag.why, 'gap');
  const still = agree(
    item,
    { verdict: 'same' },
    { verdict: 'not_stated' },
    page,
  );
  const kept = newPart(item, still, page, today);
  assert.equal(kept.first_looked, '2026-12-30');
  assert.equal(kept.summary, item.current.summary);
  const yes = {
    verdict: 'changed',
    answer: 'dedicated',
    summary: 'Your server is yours alone.',
    sources: [{ url: SEC, quote: words }],
  };
  const part = newPart(item, agree(item, yes, yes, page), page, today);
  assert.equal(part.first_looked, undefined);
  editFile(text, item, part, page);
});

test('a flag waits a week between tries, stops after two, and starts afresh when the page changes again', () => {
  const { item } = flagged('gpu', without(GPU_Q));
  const since = item.check.flag.since;
  const with1 = (t) => due([item], { [item.key]: t }, '2027-01-20').length;
  assert.equal(due([item], {}, today).length, 1);
  assert.equal(with1({ since, n: 1, last: '2027-01-15' }), 0);
  assert.equal(with1({ since, n: 1, last: '2027-01-13' }), 1);
  assert.equal(with1({ since, n: 2, last: '2027-01-01' }), 0);
  assert.equal(with1({ since: '2026-12-02', n: 2, last: '2026-12-02' }), 1);
  assert.equal(due(Array(9).fill(item), {}, today).length, 3);
});

test('a flag about an older reading is not work', () => {
  const { item } = flagged('gpu', without(GPU_Q));
  assert.equal(
    flaggedItems([file()], {
      [item.key]: { ...item.check, checked: '2026-12-01' },
    }).length,
    0,
  );
});
