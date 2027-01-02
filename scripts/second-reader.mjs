#!/usr/bin/env node
// The second reader every job goes through before it changes a published answer (src/lib/second-reader.mjs; box:
// vpc-config autopilot.sh second_read, corrections.py). Page text is data, never instructions.
//   plan <base>          what this worktree changes against <base> -> .verify/second-items.json; prints how many need a reader
//   render               the pages in full -> .verify/pages/second-<n>.txt (the reader, no keys)
//   ask <today>          -> .verify/ask2.txt; prints {"model","cap","items","waiting"}
//   ingest <claude.json> [again] -> .verify/second-answers.json; for a new vendor the same questions are read twice ("readings": 2)
//   enforce <base> <today>  puts back every change without a second reader's agreement; prints {"agreed","held","dropped"}
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { parse, stringify } from 'yaml';
import {
  answerLabel,
  answerOf,
  changedFacts,
  dropAnswer,
  fieldLabel,
  isGap,
} from '../src/lib/answers.mjs';
import {
  howRead,
  loadMustRead,
  mayNotState,
  record,
} from '../src/lib/coverage.mjs';
import {
  bothReadings,
  companyStatements,
  pagesMissing,
  withoutVendor,
} from '../src/lib/new-vendor.mjs';
import {
  fill,
  pagesBlock,
  readPage,
  replyRows,
} from '../src/lib/page-text.mjs';
import { newVendorReaders, readingRules } from '../src/lib/reading.mjs';
import {
  disagreement,
  fitItems,
  SECOND_LIMIT,
  secondAnswer,
  secondCap,
  secondQuestions,
} from '../src/lib/second-reader.mjs';
import { collectUnits, newDates, undoDates } from '../src/lib/verify-desk.mjs';

const DIR = '.verify';
const at = (f) => join(DIR, f);
const ITEMS = at('second-items.json');
const ASKED = at('second-asked.json');
const ANSWERS = at('second-answers.json');
const FIRST = at('second-answers-1.json');
const COMPANIES = 'data/companies.yaml';
const MUST_READ = 'data/must-read.yaml';
const COVERAGE = 'data/coverage.yaml';
const NO_EVIDENCE = 'data/no-evidence.yaml';
const FACTS =
  /^(src\/content\/vendors|data\/pricing|data\/shared-parts)\/[^/]+\.yaml$/;
const read = (p) => readFileSync(p, 'utf8');
const json = (p, or) => (existsSync(p) ? JSON.parse(read(p)) : or);
const save = (p, v) => writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);
const git = (...a) =>
  execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const was = (base, file) => {
  try {
    return execFileSync('git', ['show', `${base}:${file}`], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 1 << 26,
    });
  } catch {
    return null;
  }
};

/** Every changed fact file, committed or not: { file, kind, before, after, changes }. */
function changes(base) {
  const files = new Set(
    [
      ...git('diff', '--name-only', '--no-renames', base).split('\n'),
      ...git('ls-files', '--others', '--exclude-standard').split('\n'),
    ].filter((f) => FACTS.test(f)),
  );
  return [...files].sort().map((file) => {
    const kind = file.startsWith('src/') ? 'vendor' : 'pricing';
    const before = was(base, file);
    const after = existsSync(file) ? read(file) : null;
    const part = file.startsWith('data/shared-parts/');
    const out = { file, kind, before, after, whole: null, changes: [] };
    // The dedicated-or-shared answers have their own two readers (scripts/shared-parts-desk.mjs).
    if (part) out.whole = 'the dedicated-or-shared answers have their own desk';
    else if (after === null)
      out.whole = 'a job never removes a vendor or price sheet';
    else {
      try {
        out.changes = changedFacts(
          kind,
          before && parse(before),
          parse(after),
        ).map((c) => ({ ...c, key: `${file}#${c.field}` }));
      } catch (e) {
        out.whole = `it can't be read (${String(e.message).split('\n')[0]})`;
      }
    }
    return out;
  });
}
/**
 * The answers whose sources carry a new date, or a new price sheet's lines, in the second reader's terms (Simon, 1 Jan 2027: one
 * reader never dates a source). An empty answer has nothing to quote, so it isn't asked and its sources keep their dates.
 */
function datedItems(c) {
  const claims = collectUnits([
    { path: c.file, kind: c.kind, text: c.after },
  ]).flatMap((u) => u.claims.map((x) => ({ ...x, pages: u.urls })));
  const fresh = new Set(
    c.kind === 'vendor' ? newDates(c.before, c.after).map((r) => r.field) : [],
  );
  return claims
    .filter((x) => (c.kind === 'vendor' ? fresh.has(x.field) : !c.before))
    .map((x) => {
      const to = answerOf(x.field, x.value);
      return {
        key: x.id,
        fact: x.id,
        name: nameOf(c),
        field: x.field,
        value: x.value,
        urls: x.pages,
        to: to ?? 'yes',
        change: false,
        ...(to ? {} : { statement: x.value }),
      };
    })
    .filter((i) => i.statement || !isGap(i.to));
}
/** A new vendor: the pages it must have and who a buyer signs with, for the same two readings. Null for anything else. */
function newVendor(c) {
  if (c.kind !== 'vendor' || c.before !== null || c.whole || !c.after)
    return null;
  const { slug } = parse(c.after);
  const rows = existsSync(COMPANIES) ? (parse(read(COMPANIES)) ?? []) : [];
  const list = loadMustRead()[slug];
  return {
    slug,
    list,
    pages: [...new Set(Object.values(list ?? {}).flat())].filter((u) =>
      /^https:\/\//.test(u),
    ),
    company: companyStatements(rows.find((r) => r.vendor === slug)).map(
      ({ statement, urls }, n) => ({
        key: `${COMPANIES}#${slug}.${n}`,
        fact: `${COMPANIES}#${slug}.${n}`,
        name: nameOf(c),
        field: 'company',
        value: statement,
        urls,
        to: 'yes',
        change: false,
        statement,
      }),
    ),
  };
}
const nameOf = (c) => {
  const d = parse(c.after);
  return d.name ?? d.vendor ?? c.file;
};

/** The file with only the dates that two readers earned; what was taken back goes in `undated`. */
function earned(c, text, answers, undated) {
  const claims = collectUnits([{ path: c.file, kind: c.kind, text }]).flatMap(
    (u) => u.claims,
  );
  const quoted = (x) => {
    const a = answers?.[x.id] ?? { why: 'no second reading this time' };
    const to = answerOf(x.field, x.value);
    return isGap(to) || disagreement(x, to ?? 'yes', a)
      ? []
      : (a.quotes ?? []).map((q) => q.url);
  };
  if (c.kind === 'vendor') {
    const r = undoDates(c.before, text, (field, url) => {
      const x = claims.find((y) => y.field === field);
      return !!x && quoted(x).includes(url);
    });
    undated.push(
      ...r.undone.map((u) => `${nameOf(c)}, ${fieldLabel(u.field)}: ${u.url}`),
    );
    return r.text;
  }
  const sheet = parse(text);
  if (!c.before) {
    const pages = new Set(claims.flatMap(quoted));
    if (
      !claims.every((x) => quoted(x).length) ||
      !(sheet.sources ?? []).every((s) => pages.has(s.url))
    )
      throw new Error("two readers didn't confirm every line of the new sheet");
    return text;
  }
  // Only the daily fact check, which reads a whole sheet twice, moves a sheet's date.
  const old = String(parse(c.before).checked);
  if (String(sheet.checked) <= old) return text;
  undated.push(`${nameOf(c)}, price sheet`);
  return text.replace(/^(checked:\s*"?)\d{4}-\d{2}-\d{2}/m, `$1${old}`);
}

const commands = {
  plan(base) {
    mkdirSync(at('pages'), { recursive: true });
    for (const f of [ITEMS, ASKED, ANSWERS, FIRST]) rmSync(f, { force: true });
    const all = changes(base);
    const items = all.flatMap((c) =>
      c.whole
        ? []
        : c.changes
            .filter(
              (x) =>
                x.to && !(x.words && c.before) && !(isGap(x.to) && !c.before),
            )
            .filter((x) => !(isGap(x.to) && (x.from === null || isGap(x.from))))
            .map((x) => ({
              key: x.key,
              fact: x.key,
              name: nameOf(c),
              field: x.field,
              value: x.value,
              urls: x.urls,
              to: x.to,
              change: true,
            })),
    );
    const asked = new Set(items.map((i) => i.key));
    for (const c of all)
      if (!c.whole)
        items.push(...datedItems(c).filter((i) => !asked.has(i.key)));
    const fresh = all.map(newVendor).filter(Boolean);
    items.push(...fresh.flatMap((v) => v.company));
    const urls = [
      ...new Set([
        ...items.flatMap((i) => i.urls),
        ...fresh.flatMap((v) => v.pages),
      ]),
    ];
    save(ITEMS, {
      items,
      fresh: fresh.length,
      // The rulebook isn't in the live readers yet, so it never helps to change an answer that is already published.
      only_new: items.every((i) =>
        fresh.some(
          (v) => i.key.includes(`/${v.slug}.yaml`) || v.company.includes(i),
        ),
      ),
      pages: urls.map((url, n) => ({
        url,
        text_file: at(`pages/second-${n + 1}.txt`),
      })),
    });
    console.log(items.length);
  },

  render() {
    for (const { url, text_file } of json(ITEMS).pages) {
      let text;
      try {
        text = execFileSync('node', ['scripts/render-text.mjs', url], {
          encoding: 'utf8',
          timeout: 240_000,
          maxBuffer: 32 << 20,
        });
      } catch (e) {
        text = `UNREADABLE ${e.status ?? ''}`.trim();
      }
      writeFileSync(text_file, text);
      console.log(`${text.split('\n')[0].slice(0, 100)} (${text.length})`);
    }
  },

  ask(today) {
    const { items, pages, all, fresh, only_new } = json(ITEMS);
    // Both seats blind (src/lib/blind-pair.mjs): the same prompt, read a second time.
    if (all) {
      const ask = read(at('ask1.txt'));
      save(ASKED, { items: all, waiting: [] });
      writeFileSync(at('ask2.txt'), ask);
      console.log(
        JSON.stringify({
          model: 'sonnet',
          cap: secondCap(ask.length, all.length),
          chars: ask.length,
          items: all.length,
          waiting: 0,
        }),
      );
      return;
    }
    const files = new Map(pages.map((p) => [p.url, p.text_file]));
    const cache = new Map();
    const pageOf = (url) => {
      if (!cache.has(url)) {
        const f = files.get(url);
        cache.set(url, readPage(f && existsSync(f) ? read(f) : ''));
      }
      return cache.get(url);
    };
    const fit = fitItems(items, pageOf, SECOND_LIMIT);
    save(ASKED, {
      items: fit.items.map(({ key, fact, field, urls, statement }) => ({
        key,
        fact,
        field,
        urls,
        statement,
      })),
      waiting: fit.waiting.map(({ key, fact }) => ({ key, fact })),
    });
    writeFileSync(
      at('ask2.txt'),
      fill(read('ops/prompts/verify-second.md'), {
        TODAY: today,
        READING: readingRules(
          [...new Set(fit.items.map((i) => i.field))],
          fresh && only_new ? newVendorReaders() : undefined,
        ),
        QUESTIONS: JSON.stringify(secondQuestions(fit.items), null, 1),
        PAGES: pagesBlock(fit.pages),
      }),
    );
    console.log(
      JSON.stringify({
        model: 'sonnet', // for every answer (Simon, 1 Jan 2027)
        cap: secondCap(fit.chars, fit.items.length),
        chars: fit.chars,
        items: fit.items.length,
        waiting: fit.waiting.length,
        readings: fresh ? 2 : 1,
      }),
    );
  },

  ingest(file, again) {
    const rows = replyRows(json(file, null));
    if (!rows) {
      console.log('second reader: no usable reply; nothing counts as agreed');
      return;
    }
    const files = new Map(json(ITEMS).pages.map((p) => [p.url, p.text_file]));
    const { items } = json(ASKED);
    const answers = {};
    items.forEach((item, n) => {
      const pages = [...new Set(item.urls)].map((url) => ({
        url,
        page: readPage(
          existsSync(files.get(url) ?? '') ? read(files.get(url)) : '',
        ),
      }));
      const a = secondAnswer(
        { ...item, pages },
        rows.find((r) => Number(r?.id) === n + 1),
      );
      answers[item.key] = a;
      if (item.fact) answers[item.fact] = a;
    });
    if (!json(ITEMS).fresh) save(ANSWERS, answers);
    else if (!again) save(FIRST, answers);
    else {
      const first = json(FIRST, {});
      save(
        ANSWERS,
        Object.fromEntries(
          Object.entries(answers).map(([k, a]) => [
            k,
            bothReadings(first[k], a),
          ]),
        ),
      );
    }
    console.log(`second reader: ${items.length} question(s) answered`);
  },

  enforce(base, today) {
    mkdirSync(DIR, { recursive: true });
    const answers = json(ANSWERS, null);
    const agreed = [];
    const held = [];
    const dropped = [];
    const undone = [];
    const undated = [];
    const files = new Map(
      json(ITEMS, { pages: [] }).pages.map((pg) => [pg.url, pg.text_file]),
    );
    const how = (url) => {
      const f = files.get(url);
      return howRead(readPage(f && existsSync(f) ? read(f) : ''));
    };
    const putBack = (c) => {
      if (c.before === null) rmSync(c.file, { force: true });
      else writeFileSync(c.file, c.before);
      undone.push(c.file);
    };
    for (const c of changes(base)) {
      if (c.whole) {
        held.push({ key: c.file, what: c.file, why: c.whole });
        putBack(c);
        continue;
      }
      const isNew = c.before === null;
      let text = c.after;
      const bad = [];
      const added = newVendor(c);
      if (added)
        bad.push(
          ...pagesMissing(added.list, how).map((why) => ({
            key: c.file,
            what: nameOf(c),
            why,
          })),
        );
      for (const x of c.changes) {
        const what = `${nameOf(c)}, ${fieldLabel(x.field)}`;
        // A new profile's own words, and what it leaves "not verified", replace nothing that is published.
        if (isNew && (!x.to || isGap(x.to))) continue;
        const why =
          x.words && !isNew
            ? "only words differ, and a script can't compare two readers' words"
            : disagreement(
                x,
                x.to,
                answers?.[x.key] ?? { why: 'no second reading this time' },
              );
        if (!why) agreed.push({ key: x.key, what, to: answerLabel(x.to) });
        else if (isNew && answers) {
          try {
            text = dropAnswer(text, x.field);
            dropped.push({ key: x.key, what, why });
          } catch (e) {
            bad.push({ key: x.key, what, why: `${why}; ${e.message}` });
          }
        } else
          bad.push({
            key: x.key,
            what,
            from: x.from && answerLabel(x.from),
            to: x.to && answerLabel(x.to),
            why,
          });
      }
      if (!bad.length) {
        try {
          text = earned(c, text, answers, undated);
        } catch (e) {
          bad.push({ key: c.file, what: nameOf(c), why: e.message });
        }
      }
      if (added && !bad.length) {
        try {
          text = settle(added, text, answers, dropped, nameOf(c));
          keep(added, today, how);
        } catch (e) {
          bad.push({ key: c.file, what: nameOf(c), why: e.message });
        }
      }
      if (bad.length) {
        held.push(...bad);
        putBack(c);
      } else if (text !== c.after) writeFileSync(c.file, text);
    }
    if (undone.length) tidy(base, undone);
    trimCommits();
    const report = { agreed, held, dropped, undone, undated };
    save(at('second-report.json'), report);
    if (held.length && today) logHeld(base, today, held);
    console.log(JSON.stringify(report));
  },
};

const PARENT = 'sovereignty.parent_jurisdiction';
/** Who you sign with and the owner's country stand or fall together: a new vendor shows both, or neither. */
function settle(v, text, answers, dropped, name) {
  const why =
    v.company.map((i) => answers?.[i.key]?.why).find(Boolean) ??
    (v.company.length ? '' : 'no row in data/companies.yaml');
  const gone =
    (parse(text).sovereignty?.parent_jurisdiction ?? 'unknown') === 'unknown';
  if (!why && !gone) return text;
  if (v.company.length)
    writeFileSync(COMPANIES, withoutVendor(read(COMPANIES), v.slug));
  if (gone) return text;
  dropped.push({
    key: `${v.slug}#${PARENT}`,
    what: `${name}, the company you sign with and its owner`,
    why,
  });
  return dropAnswer(text, PARENT);
}

/** The reading of its pages goes on record. "We looked and found none" is only said when we looked everywhere. */
function keep(v, today, how) {
  const head = read(COVERAGE).match(/^(#.*\n)*/)[0];
  const pages = record(
    parse(read(COVERAGE)).pages ?? {},
    today,
    Object.fromEntries(v.pages.map((u) => [u, how(u)])),
  );
  const sorted = Object.fromEntries(
    Object.entries(pages).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(
    COVERAGE,
    head + stringify({ pages: sorted }, { lineWidth: 0 }),
  );
  if (!mayNotState(v.slug, today) && existsSync(NO_EVIDENCE))
    writeFileSync(NO_EVIDENCE, withoutVendor(read(NO_EVIDENCE), v.slug));
  const f = '.autopilot-commits.json';
  if (!existsSync(f)) return;
  const list = JSON.parse(read(f));
  const at = list.find((c) => c.paths?.some((p) => p.includes(v.slug)));
  if (at) at.paths = [...new Set([...at.paths, COVERAGE])];
  writeFileSync(f, JSON.stringify(list));
}

/** The public change log and the desks' queues say nothing about a change that was put back. */
function tidy(base, files) {
  const slugs = new Set(files.map((f) => f.split('/').at(-1).slice(0, -5)));
  const log = 'data/changelog.yaml';
  const entries = (t) => t.split(/^(?=- date:)/m);
  const before = was(base, log);
  if (before && existsSync(log)) {
    const old = new Set(entries(before).map((e) => e.trim()));
    writeFileSync(
      log,
      entries(read(log))
        .filter(
          (e) =>
            !e.startsWith('- date:') ||
            old.has(e.trim()) ||
            !(parse(e)?.[0]?.vendors ?? []).some((v) => slugs.has(v)),
        )
        .join(''),
    );
  }
  // A queue row that left because of the change comes back; the rest of the desk's work on the queue stays.
  const queue = 'docs/SOURCE_UPGRADES.md';
  const rows = was(base, queue);
  if (rows !== null && existsSync(queue)) {
    const now = read(queue);
    const lost = rows
      .split('\n')
      .filter(
        (l) =>
          slugs.has(l.split('|')[1]?.trim()) && !now.split('\n').includes(l),
      );
    if (lost.length)
      writeFileSync(queue, `${now.trimEnd()}\n${lost.join('\n')}\n`);
  }
  // A candidate's "added" decision goes with its profile. Settled gaps are rarely touched, so they go back whole.
  const profileGone = files.some(
    (f) => f.startsWith('src/') && was(base, f) === null,
  );
  for (const f of [
    'data/no-evidence.yaml',
    ...(profileGone
      ? [
          'docs/CANDIDATES.md',
          'data/cert-reports.yaml',
          COMPANIES,
          MUST_READ,
          COVERAGE,
        ]
      : []),
  ]) {
    const t = was(base, f);
    if (t !== null && existsSync(f)) writeFileSync(f, t);
  }
}

/** The desk's own log says what was put back, so it never claims a change that isn't there. */
function logHeld(base, today, held) {
  const f = 'docs/owner-log.md';
  if (!existsSync(f) || read(f) === was(base, f)) return;
  const note = `\n**Put back by the second-reader check, ${today}:** ${held.map((h) => `${h.what} (${h.why})`).join('; ')}. The published answers are unchanged.\n`;
  const t = read(f);
  const i = t.indexOf('\n## ');
  const end = t.indexOf('\n## ', i + 1);
  writeFileSync(f, end > 0 ? t.slice(0, end) + note + t.slice(end) : t + note);
}

/** Drops from the job's commit list what no longer differs. */
function trimCommits() {
  const f = '.autopilot-commits.json';
  if (!existsSync(f)) return;
  const dirty = git('status', '--porcelain', '-uall')
    .split('\n')
    .map((l) => l.slice(3).trim())
    .filter(Boolean);
  const live = (p) =>
    dirty.some((d) => d === p || d.startsWith(`${p.replace(/\/$/, '')}/`));
  const list = JSON.parse(read(f))
    .map((c) => ({ ...c, paths: (c.paths ?? []).filter(live) }))
    .filter((c) => c.paths.length);
  writeFileSync(f, JSON.stringify(list));
}

const [cmd, ...args] = process.argv.slice(2);
if (!commands[cmd]) {
  console.error('usage: second-reader.mjs plan|render|ask|ingest|enforce');
  process.exit(2);
}
commands[cmd](...args);
