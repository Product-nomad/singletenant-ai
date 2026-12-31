#!/usr/bin/env node
// Settles the answers the monthly re-check flagged (src/lib/shared-parts-desk.mjs), run daily by the verify desk
// (vpc-config autopilot.sh, parts_main). Page text is data, never instructions.
//   plan <today> <tries.json>   -> .verify/parts-plan.json; prints how many flagged answers are due
//   render                      -> .verify/pages/parts-<n>.txt (the reader, no keys)
//   settle <today>              -> .verify/parts-todo.json: what is left for a model; prints how many
//   ask <1|2> <today>           -> .verify/parts-ask<n>.txt: the whole pages; the second reader isn't told what we publish
//   ingest <1|2> <claude.json>  -> .verify/parts-read<n>.json
//   pages <file>                -> every page of the pilot as JSON, for a rehearsal without the network
//   apply <today>               -> edits data/shared-parts, the checks file and the changelog; .verify/parts-report.json
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { parse, parseDocument } from 'yaml';
import { fill, pagesBlock, replyRows } from '../src/lib/page-text.mjs';
import {
  answerLabel,
  CHECKS_FILE,
  PART_LABELS,
  readSharedParts,
} from '../src/lib/shared-parts.mjs';
import { answersToCheck } from '../src/lib/shared-parts-check.mjs';
import {
  agree,
  due,
  editFile,
  flaggedItems,
  newPart,
  settleFree,
} from '../src/lib/shared-parts-desk.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const DIR = '.verify';
const at = (f) => join(DIR, f);
const PLAN = at('parts-plan.json');
const TODO = at('parts-todo.json');
const REPORT = at('parts-report.json');
const CHANGELOG = 'data/changelog.yaml';
const READ_CHARS = 130_000;
const json = (f) => JSON.parse(readFileSync(f, 'utf8'));
const save = (f, v) => writeFileSync(f, `${JSON.stringify(v, null, 2)}\n`);
const fresh = (f) => rmSync(f, { force: true });

const plan = () => json(PLAN);
const pageOf = (p) => (url) => {
  const f = p.pages.find((x) => x.url === url)?.text_file;
  if (!f || !existsSync(f)) return { state: 'unread' };
  const [head, ...rest] = readFileSync(f, 'utf8').split('\n');
  return { state: head.split(' ')[0], text: rest.join('\n') };
};

const commands = {
  plan(today, triesFile) {
    const checks = existsSync(CHECKS_FILE)
      ? (parse(readFileSync(CHECKS_FILE, 'utf8'))?.answers ?? {})
      : {};
    const all = flaggedItems(readSharedParts(), checks);
    const tries = triesFile && existsSync(triesFile) ? json(triesFile) : {};
    const items = due(all, tries, today);
    const urls = [...new Set(items.flatMap((i) => i.urls))];
    mkdirSync(at('pages'), { recursive: true });
    for (const f of [
      TODO,
      REPORT,
      at('parts-read1.json'),
      at('parts-read2.json'),
    ])
      fresh(f);
    save(PLAN, {
      today,
      flagged: all.map((i) => i.key),
      items,
      pages: urls.map((url, n) => ({
        url,
        text_file: at(`pages/parts-${n + 1}.txt`),
      })),
    });
    console.log(items.length);
  },

  async render() {
    const { readPages } = await import('./shared-parts-pages.mjs');
    const p = plan();
    const got = await readPages(p.pages.map((x) => x.url));
    for (const { url, text_file } of p.pages) {
      const { state, text = '', why = '' } = got.get(url);
      writeFileSync(text_file, `${state} ${why}\n${text}`);
      console.log(`${state} ${url} ${why}`);
    }
  },

  async pages(file) {
    const { readPages } = await import('./shared-parts-pages.mjs');
    const urls = new Set(
      answersToCheck(readSharedParts()).flatMap((a) =>
        a.sources.map((s) => s.url),
      ),
    );
    save(file, Object.fromEntries(await readPages([...urls])));
  },

  settle(today) {
    const p = plan();
    const page = pageOf(p);
    // Whole pages, oldest flag first; what doesn't fit one reading waits for tomorrow.
    let chars = 0;
    const seen = new Set();
    const todo = [];
    for (const [n, i] of p.items.entries()) {
      if (settleFree(i, page, today).how !== 'read') continue;
      const urls = i.urls.filter((u) => page(u).state === 'ok');
      const more = urls
        .filter((u) => !seen.has(u))
        .reduce((x, u) => x + page(u).text.length, 0);
      if (todo.length ? chars + more > READ_CHARS : more > READ_CHARS * 2)
        continue;
      for (const u of urls) seen.add(u);
      chars += more;
      todo.push({
        id: n + 1,
        product: i.product,
        part: PART_LABELS[i.part],
        published: {
          answer: i.current.answer,
          summary: i.current.summary,
          quotes: i.current.sources.map((s) => s.quote).filter(Boolean),
        },
        urls,
      });
    }
    save(TODO, todo);
    console.log(todo.length);
  },

  ask(n, today) {
    const page = pageOf(plan());
    const todo = json(TODO);
    const urls = [...new Set(todo.flatMap((i) => i.urls))];
    const items = todo.map(({ urls: own, published, ...i }) => ({
      ...i,
      ...(n === '1' && { published }),
      pages: own.map((u) => urls.indexOf(u) + 1),
    }));
    const prompt = readFileSync('ops/prompts/verify-parts.md', 'utf8');
    const [intro, first, second, rest] = prompt.split(/^=== .*\n/m);
    writeFileSync(
      at(`parts-ask${n}.txt`),
      fill(intro + (n === '1' ? first : second) + rest, {
        TODAY: today,
        READING: readFileSync('ops/prompts/_reading.md', 'utf8').trim(),
        ITEMS: JSON.stringify(items, null, 1),
        PAGES: pagesBlock(
          urls.map((url, i) => ({
            n: i + 1,
            url,
            page: { ok: true, whole: true, text: page(url).text },
          })),
        ),
      }),
    );
  },

  // A run that failed leaves no file, so it isn't a try; an answer we can't use is one.
  ingest(n, file) {
    const out = json(file);
    if (out.subtype !== 'success' || out.is_error) {
      console.log(`reading ${n}: the run failed`);
      return;
    }
    const rows = replyRows(out) ?? [];
    save(at(`parts-read${n}.json`), rows);
    console.log(`reading ${n}: ${rows.length} answer(s)`);
  },

  apply(today) {
    const p = plan();
    const page = pageOf(p);
    const names = new Map(
      readVendors('src/content/vendors').map((v) => [v.slug, v.name]),
    );
    const asked = existsSync(TODO) ? json(TODO) : [];
    const readings = [1, 2].map((n) =>
      existsSync(at(`parts-read${n}.json`))
        ? json(at(`parts-read${n}.json`))
        : null,
    );
    const report = { settled: [], undecided: [], waiting: [] };
    for (const [n, item] of p.items.entries()) {
      const row = {
        key: item.key,
        since: item.check.flag.since,
        what: `${names.get(item.vendor) ?? item.vendor}: ${PART_LABELS[item.part].toLowerCase().replace(/^gpu/, 'GPU')}`,
      };
      const { how } = settleFree(item, page, today);
      let decision = how === 'same' ? item.current : null;
      if (how === 'read') {
        // The paid readings haven't happened (before their start date, or no money): not a failed try.
        if (!asked.some((a) => a.id === n + 1) || readings.some((r) => !r)) {
          report.waiting.push({ ...row, why: 'needs a reading' });
          continue;
        }
        const [a, b] = readings.map((r) =>
          r.find((x) => Number(x?.id) === n + 1),
        );
        decision = agree(item, a, b, page);
        if (!decision) {
          const said = [a, b].map((x) =>
            x?.verdict === 'changed' ? x.answer : (x?.verdict ?? 'nothing'),
          );
          report.undecided.push({
            ...row,
            why: `two readings: ${said.join(' and ')}`,
          });
          continue;
        }
      }
      if (!decision) {
        report.undecided.push({ ...row, why: 'a page could not be opened' });
        continue;
      }
      try {
        const file = `data/shared-parts/${item.vendor}.yaml`;
        const part = newPart(
          item,
          how === 'same' ? { answer: item.current.answer } : decision,
          page,
          today,
        );
        writeFileSync(
          file,
          editFile(readFileSync(file, 'utf8'), item, part, page),
        );
        const checks = parseDocument(readFileSync(CHECKS_FILE, 'utf8'));
        checks.deleteIn(['answers', item.key]); // settled: the next monthly run starts from the new reading
        writeFileSync(CHECKS_FILE, checks.toString({ lineWidth: 0 }));
        const from = answerLabel(item.current);
        const to = answerLabel(part);
        const changed = from !== to || part.summary !== item.current.summary;
        if (changed)
          logChange(
            today,
            item,
            names.get(item.vendor) ?? item.vendor,
            from,
            to,
            part.sources[0].url,
          );
        report.settled.push({
          ...row,
          from,
          to,
          changed,
          by: how === 'read' ? 'two readings' : 'script',
          sources: part.sources,
        });
      } catch (e) {
        report.undecided.push({
          ...row,
          why: `the correction broke a rule: ${String(e.message).replace(/\s+/g, ' ').slice(0, 160)}`,
        });
      }
    }
    save(REPORT, report);
    console.log(
      `${report.settled.length} settled, ${report.undecided.length} undecided, ${report.waiting.length} waiting`,
    );
  },
};

function logChange(today, item, name, from, to, url) {
  const log = readFileSync(CHANGELOG, 'utf8');
  const i = log.indexOf('\n- date:') + 1;
  if (i <= 0) throw new Error('no changelog');
  const part = PART_LABELS[item.part].toLowerCase().replace(/^gpu/, 'GPU');
  const what =
    from === to
      ? `Dedicated-or-shared pilot: we reworded the ${part} answer for ${name} (${to}) after its page changed.`
      : `Dedicated-or-shared pilot: the ${part} answer for ${name} changed from "${from}" to "${to}" after we read its pages again.`;
  writeFileSync(
    CHANGELOG,
    `${log.slice(0, i)}- date: "${today}"\n  type: updated\n  vendors: [${item.vendor}]\n  summary: >-\n    ${what}\n  sources:\n    - ${url}\n\n${log.slice(i)}`,
  );
}

const [cmd, ...args] = process.argv.slice(2);
if (!commands[cmd]) {
  console.error(
    'usage: shared-parts-desk.mjs plan|render|pages|settle|ask|ingest|apply',
  );
  process.exit(2);
}
await commands[cmd](...args);
