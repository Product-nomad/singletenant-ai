#!/usr/bin/env node
// Scores the two readers on the test set (Simon, 2 Jan 2027), with the prompts and the grading the daily check uses.
// Logic and tests: src/lib/reader-score.mjs, tests/reader-score.test.mjs. The test set is in the private box repository.
//
//   node scripts/reader-score.mjs prepare <set> <version> <out>   -> ask1.txt and ask2.txt, and their caps
//   (several readings of each, saved as first-<n>.json and second-<n>.json in <out>)
//   node scripts/reader-score.mjs grade <set> <version> <out>     -> card.json (counts only) and detail.json (open cases only)
//   node scripts/reader-score.mjs record <out>/card.json [live card.json] -> data/reader-score.json; with a live card, may it go live?
//   node scripts/reader-score.mjs release <version>               -> data/readers.json, when its recorded score allows it
//   node scripts/reader-score.mjs fingerprint [version]
//   node scripts/reader-score.mjs status <set>             -> which version is live, and which one waits to be tried
//   node scripts/reader-score.mjs new-cases <set> <since>  -> corrections that went live since then, as new cases
//   node scripts/reader-score.mjs prepare-search <set> <version> <out> -> ask3.txt: the same questions, over every saved page of the vendor
//   (readings saved as search-<n>.json) grade-search <set> <version> <out> -> search.json, beside the two readers on the same questions
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isGap } from '../src/lib/answers.mjs';
import { loadChanges, loadNoEvidence } from '../src/lib/change-log.mjs';
import {
  fill,
  pagesBlock,
  readPage,
  replyRows,
} from '../src/lib/page-text.mjs';
import {
  causes,
  firstAnswers,
  grade,
  mayGoLive,
  newCases,
  planOf,
  scorecard,
  setId,
  tally,
} from '../src/lib/reader-score.mjs';
import { fingerprint, readers, readingRules } from '../src/lib/reading.mjs';
import {
  secondAnswer,
  secondCap,
  secondQuestions,
} from '../src/lib/second-reader.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';
import { firstAsk } from '../src/lib/verify-desk.mjs';

const json = (f) => JSON.parse(readFileSync(f, 'utf8'));
const save = (f, x) => writeFileSync(f, `${JSON.stringify(x, null, 1)}\n`);
const SCORES = 'data/reader-score.json';

function load(dir) {
  const set = json(join(dir, 'cases.json'));
  const cache = new Map();
  const pageAt = (url) => {
    if (!cache.has(url))
      cache.set(
        url,
        readPage(readFileSync(join(dir, 'pages', set.pages[url]), 'utf8')),
      );
    return cache.get(url);
  };
  const plan = planOf(set.cases, (url) => url);
  const n = new Map(plan.pages.map((p) => [p.url, p.n]));
  const items = set.cases.map((c) => ({
    ...c,
    value: c.published,
    pages: c.urls.map((url) => ({ n: n.get(url), url, page: pageAt(url) })),
  }));
  return { set, cases: set.cases, plan, items, pageAt };
}

/** The questions a searcher gets: those we had no right answer to, over every page of that vendor in the set, cited or not. */
function searchItems({ items, cases, plan, pageAt }) {
  const urls = (vendor) => [
    ...new Set(cases.filter((c) => c.vendor === vendor).flatMap((c) => c.urls)),
  ];
  const n = new Map(plan.pages.map((p) => [p.url, p.n]));
  return items
    .filter((i) => isGap(i.truth) || i.published === null)
    .map((i) => ({
      ...i,
      pages: urls(i.vendor).map((url) => ({
        n: n.get(url),
        url,
        page: pageAt(url),
      })),
    }));
}

const readings = (out, who) =>
  readdirSync(out)
    .filter((f) => new RegExp(`^${who}-\\d+\\.json$`).test(f))
    .sort()
    .map((f) => replyRows(json(join(out, f))));
const blindAnswers = (items) => (rows) =>
  new Map(
    items.map((i, n) => [
      i.id,
      secondAnswer(
        i,
        rows.find((r) => Number(r?.id) === n + 1),
      ).answer,
    ]),
  );

const commands = {
  'prepare-search'(dir, version, out) {
    const set = load(dir);
    const items = searchItems(set);
    const used = new Map(items.flatMap((i) => i.pages.map((p) => [p.n, p])));
    mkdirSync(out, { recursive: true });
    const PAGES = pagesBlock([...used.values()]);
    writeFileSync(
      join(out, 'ask3.txt'),
      fill(readFileSync('ops/prompts/search.md', 'utf8'), {
        TODAY: set.set.saved,
        READING: readingRules(
          items.map((i) => i.field),
          version,
        ),
        QUESTIONS: JSON.stringify(secondQuestions(items), null, 1),
        PAGES,
      }),
    );
    console.log(
      JSON.stringify({
        cases: items.length,
        chars: PAGES.length,
        cap: secondCap(PAGES.length, items.length),
      }),
    );
  },

  'grade-search'(dir, version, out) {
    const set = load(dir);
    const items = searchItems(set);
    const runs = readings(out, 'search').filter(Boolean);
    const answers = runs.map(blindAnswers(items));
    const second = readings(out, 'second')
      .filter(Boolean)
      .map(blindAnswers(set.items));
    const first = readings(out, 'first')
      .filter(Boolean)
      .map((rows) =>
        firstAnswers(set.cases, set.plan, rows, (pg) => set.pageAt(pg.url)),
      );
    const result = {
      version,
      runs: runs.length,
      searcher: tally(items, answers),
      first: tally(items, first),
      second: tally(items, second),
    };
    save(join(out, 'search.json'), result);
    save(
      join(out, 'search-detail.json'),
      items
        .filter((i) => !i.hidden)
        .map((i) => ({
          id: i.id,
          truth: i.truth,
          searcher: answers.map((a) => a.get(i.id) ?? '(none)'),
          second: second.map((a) => a.get(i.id) ?? '(none)'),
        })),
    );
    console.log(JSON.stringify(result));
  },

  prepare(dir, version, out) {
    const { plan, items, pageAt, set } = load(dir);
    mkdirSync(out, { recursive: true });
    const PAGES = pagesBlock(
      plan.pages.map((p) => ({ n: p.n, url: p.url, page: pageAt(p.url) })),
    );
    const TODAY = set.saved;
    const ask1 = firstAsk(plan.units, plan.gaps);
    writeFileSync(
      join(out, 'ask1.txt'),
      fill(readFileSync('ops/prompts/verify.md', 'utf8'), {
        TODAY,
        READING: readingRules(ask1.fields, version),
        CLAIMS: ask1.CLAIMS,
        GAPS: ask1.GAPS,
        PAGES,
      }),
    );
    writeFileSync(
      join(out, 'ask2.txt'),
      fill(readFileSync('ops/prompts/verify-second.md', 'utf8'), {
        TODAY,
        READING: readingRules(
          items.map((i) => i.field),
          version,
        ),
        QUESTIONS: JSON.stringify(secondQuestions(items), null, 1),
        PAGES,
      }),
    );
    console.log(
      JSON.stringify({
        fingerprint: fingerprint(version),
        chars: PAGES.length,
        cases: items.length,
        cap: secondCap(PAGES.length, items.length),
      }),
    );
  },

  grade(dir, version, out) {
    const { cases, plan, items, pageAt, set } = load(dir);
    const seconds = readings(out, 'second');
    const pairs = readings(out, 'first')
      .map((a, i) => [a, seconds[i]])
      .filter(([a, b]) => a && b);
    if (pairs.length < 2) {
      console.error('fewer than two whole runs: no score');
      process.exit(1);
    }
    const first = pairs.map(([a]) =>
      firstAnswers(cases, plan, a, (pg) => pageAt(pg.url)),
    );
    const second = pairs.map(([, rows]) => blindAnswers(items)(rows));
    const card = {
      version,
      fingerprint: fingerprint(version),
      set: createHash('sha256').update(setId(cases)).digest('hex').slice(0, 12),
      on: set.saved,
      ...scorecard(cases, first, second),
    };
    save(join(out, 'card.json'), card);
    save(join(out, 'detail.json'), {
      about: 'Open cases only. Hidden cases are counts in card.json.',
      causes: {
        first: causes(cases, first),
        second: causes(cases, second),
      },
      cases: cases
        .filter((c) => !c.hidden)
        .map((c) => ({
          id: c.id,
          truth: c.truth,
          first: first.map((a) => a.get(c.id)),
          second: second.map((a) => a.get(c.id) ?? '(none)'),
          wrong: [...first, ...second].filter(
            (a) =>
              grade(
                c.field,
                c.truth,
                a.get(c.id) ?? (isGap(c.truth) ? c.truth : 'unknown'),
                c.accept,
              ) !== 'right',
          ).length,
        })),
    });
    console.log(JSON.stringify(card));
  },

  record(file, liveFile) {
    const card = json(file);
    const all = json(SCORES);
    const live = liveFile ? json(liveFile) : null;
    const verdict = live ? mayGoLive(live, card) : null;
    const { fingerprint: id, ...rest } = card;
    all.scores[id] = {
      ...rest,
      ...(live && {
        against: live.fingerprint,
        passed: verdict.ok,
        why: verdict.why,
      }),
    };
    if (live) {
      const { fingerprint: was, ...card2 } = live;
      all.scores[was] = { ...all.scores[was], ...card2 };
    }
    save(SCORES, all);
    console.log(JSON.stringify(verdict ?? { ok: true, why: 'recorded' }));
  },

  release(version) {
    const r = readers();
    const score = json(SCORES).scores[fingerprint(version)];
    if (!score?.passed) {
      console.error(`${version} has no passing score`);
      process.exit(1);
    }
    r.live = version;
    writeFileSync('data/readers.json', `${JSON.stringify(r, null, 2)}\n`);
    console.log(`live: ${version}`);
  },

  // What the weekly run has to do: { live, next, scored }. next: the first version that has never been tried.
  status(dir) {
    const r = readers();
    const all = json(SCORES).scores;
    const { cases } = load(dir);
    const set = createHash('sha256')
      .update(setId(cases))
      .digest('hex')
      .slice(0, 12);
    const live = all[fingerprint(r.live)];
    const next = Object.keys(r.versions).find(
      (v) => v !== r.live && !all[fingerprint(v)],
    );
    console.log(
      JSON.stringify({
        live: r.live,
        next: next ?? null,
        cases: cases.length,
        scored: !!live && live.set === set,
        card: live ? { fingerprint: fingerprint(r.live), ...live } : null,
      }),
    );
  },

  // Corrections that went live since a day, as cases without their pages.
  'new-cases'(dir, since) {
    console.log(
      JSON.stringify(
        newCases(
          loadChanges(),
          readVendors(),
          json(join(dir, 'cases.json')).cases,
          since,
          loadNoEvidence(),
        ),
      ),
    );
  },

  fingerprint(version) {
    console.log(fingerprint(version));
  },
};

const [cmd, ...args] = process.argv.slice(2);
if (!commands[cmd]) {
  console.error(
    'usage: reader-score.mjs prepare|grade|record|release|fingerprint ...',
  );
  process.exit(2);
}
commands[cmd](...args);
