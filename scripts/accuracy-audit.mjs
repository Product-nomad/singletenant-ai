// The monthly accuracy audit (/accuracy/, src/lib/accuracy.mjs). Scripted
// steps around one fresh AI reading, run by vpc-config autopilot.sh `audit`:
//   plan <YYYY-MM> [n=20]   seeded sample -> .audit/plan.json, and .audit/task.json
//                           (only the claims and source URLs, what the reader sees)
//   plan-full <YYYY-MM>     every fact not in that month's published sample (a full audit)
//   render                  page text of every source URL -> .audit/pages/
//   ask <today>             the claims with the whole text of their pages -> .audit/ask-<n>.txt; prints how many readings
//   ingest <claude.json>... -> .audit/results.json
//   check                   quote-check the reader's .audit/results.json; claims not
//                           supported by a quote on the page -> .audit/second.json
//   publish <run_date> <model> [second_model]
//                           merge first and second readings -> data/accuracy/<month>.yaml
//   settle <today>          close failures the desks have since dealt with (free; run daily by vpc-config data-sync.sh)
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { parse, stringify } from 'yaml';
import {
  auditFacts,
  auditSchema,
  factsOutsideSample,
  SINGLE_READING,
  sampleFacts,
  settle,
  summarise,
} from '../src/lib/accuracy.mjs';
import {
  fill,
  pagesBlock,
  readPage,
  replyRows,
} from '../src/lib/page-text.mjs';
import { quoteOnPage } from '../src/lib/quotes.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const D = '.audit';
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const put = (p, v) => writeFileSync(p, `${JSON.stringify(v, null, 2)}\n`);
// One reading holds this much text; a claim whose pages are longer than that on their own counts as not read.
const READING_CHARS = 330_000;
const READINGS = 3; // a month, within the audit's share of the budget
const SECOND_CHARS = 200_000;
const pageOf = (file) => {
  const p = readPage(existsSync(file) ? readFileSync(file, 'utf8') : '');
  return p.text.length > READING_CHARS ? readPage('') : p;
};
const [cmd, ...args] = process.argv.slice(2);

if (cmd === 'plan' || cmd === 'plan-full') {
  const full = cmd === 'plan-full';
  const [month, n = '20'] = args;
  if (!/^\d{4}-\d{2}$/.test(month ?? ''))
    throw new Error('plan <YYYY-MM> [n] | plan-full <YYYY-MM>');
  mkdirSync(`${D}/pages`, { recursive: true });
  const facts = auditFacts(readVendors());
  const sampleFile = `data/accuracy/${month}.yaml`;
  if (full && !existsSync(sampleFile))
    throw new Error(
      `${sampleFile} not found: a full audit excludes a published sample`,
    );
  const chosen = full
    ? factsOutsideSample(facts, parse(readFileSync(sampleFile, 'utf8')).items)
    : sampleFacts(facts, month, Number(n));
  const items = chosen.map((f, i) => ({
    id: i + 1,
    ...f,
    pages: f.urls.map((_, j) => `${D}/pages/${i + 1}-${j + 1}.txt`),
  }));
  put(`${D}/plan.json`, {
    month,
    seed: full ? 'none (every fact outside the sample)' : month,
    ...(full && { kind: 'full', excludes: month }),
    population: facts.length,
    items,
  });
  put(
    `${D}/task.json`,
    items.map(({ id, claim, urls, pages }) => ({
      id,
      claim,
      sources: urls.map((url, j) => ({ url, text_file: pages[j] })),
    })),
  );
  console.log(
    `planned ${items.length} of ${facts.length} facts (seed ${month})`,
  );
} else if (cmd === 'render') {
  const plan = json(`${D}/plan.json`);
  for (const it of plan.items) {
    it.urls.forEach((url, j) => {
      let text;
      try {
        text = execFileSync('node', ['scripts/render-text.mjs', url], {
          encoding: 'utf8',
          timeout: 180_000,
          maxBuffer: 16 << 20,
          stdio: ['ignore', 'pipe', 'ignore'],
        });
      } catch (e) {
        text = `UNREADABLE: ${e.status === 3 ? 'the page could not be read (blocked, empty or gone)' : 'the read failed'}\n`;
      }
      writeFileSync(it.pages[j], text);
    });
  }
  console.log(
    `rendered ${plan.items.reduce((n, i) => n + i.urls.length, 0)} pages`,
  );
} else if (cmd === 'ask') {
  const [today] = args;
  // Whole pages, each once a reading. What doesn't fit the month's readings isn't audited: fewer facts, never part of a page.
  const plan = json(`${D}/plan.json`);
  const batches = [];
  const page = (it, url) => pageOf(it.pages[it.urls.indexOf(url)]);
  for (const it of plan.items) {
    const sizeIn = (urls) =>
      it.urls
        .filter((u) => !urls.has(u))
        .reduce((n, u) => n + page(it, u).text.length, 0);
    let b = batches.find((x) => x.chars + sizeIn(x.urls) <= READING_CHARS);
    if (!b) {
      if (batches.length === READINGS && plan.kind !== 'full') continue;
      b = { urls: new Set(), chars: 0, items: [] };
      batches.push(b);
    }
    b.chars += sizeIn(b.urls);
    for (const u of it.urls) b.urls.add(u);
    b.items.push(it);
  }
  const read = new Set(batches.flatMap((x) => x.items));
  put(`${D}/plan.json`, {
    ...plan,
    items: plan.items.filter((i) => read.has(i)),
  });
  for (const [n, { items, urls: set }] of batches.entries()) {
    const urls = [...set];
    writeFileSync(
      `${D}/ask-${n + 1}.txt`,
      fill(readFileSync('ops/prompts/audit.md', 'utf8'), {
        TODAY: today,
        N: String(items.length),
        READING: readFileSync('ops/prompts/_reading.md', 'utf8').trim(),
        CLAIMS: items
          .map((i) =>
            JSON.stringify({
              id: i.id,
              claim: i.claim,
              pages: i.urls.map((u) => urls.indexOf(u) + 1),
            }),
          )
          .join('\n'),
        PAGES: pagesBlock(
          urls.map((url, i) => ({
            n: i + 1,
            url,
            page: page(
              items.find((x) => x.urls.includes(url)),
              url,
            ),
          })),
        ),
      }),
    );
  }
  console.log(batches.length);
} else if (cmd === 'ingest') {
  const rows = args.map((f) => (existsSync(f) ? replyRows(json(f)) : null));
  if (rows.some((r) => !r)) {
    console.error('a reading gave no usable reply');
    process.exit(1);
  }
  put(`${D}/results.json`, rows.flat());
} else if (cmd === 'check') {
  const plan = json(`${D}/plan.json`);
  const results = new Map(
    (existsSync(`${D}/results.json`) ? json(`${D}/results.json`) : []).map(
      (r) => [r.id, r],
    ),
  );
  const second = [];
  for (const it of plan.items) {
    const r = results.get(it.id);
    const texts = it.pages.map(pageOf);
    const allUnreadable = texts.every((t) => !t.ok);
    const quoteOk = r?.quote && texts.some((t) => quoteOnPage(t.text, r.quote));
    it.first = r
      ? { verdict: r.verdict, quote: r.quote ?? null, note: r.note ?? null }
      : null;
    if (allUnreadable)
      it.final = {
        verdict: 'unreachable',
        quote: null,
        note: 'No source page could be read.',
      };
    else if (r?.verdict === 'supported' && quoteOk)
      it.final = { verdict: 'supported', quote: r.quote, note: r.note ?? null };
    else {
      it.final = null;
      second.push({
        id: it.id,
        claim: it.claim,
        sources: it.urls.map((url, j) => ({
          url,
          text: texts[j].ok ? texts[j].text : 'This page could not be read.',
        })),
        first_reading: it.first,
      });
    }
  }
  put(`${D}/plan.json`, plan);
  // The second reader gets whole pages, shortest first; past what one reading can hold, a claim keeps its single reading.
  const size = (c) => c.sources.reduce((n, x) => n + x.text.length, 0);
  let used = 0;
  const fits = second
    .sort((a, b) => size(a) - size(b))
    .filter((c) => {
      used += size(c);
      return used <= SECOND_CHARS;
    });
  put(`${D}/second.json`, fits);
  console.log(
    `${plan.items.length - second.length} settled, ${fits.length} for the second reader`,
  );
} else if (cmd === 'publish') {
  const [runDate, model, secondModel = null] = args;
  const plan = json(`${D}/plan.json`);
  const second = new Map(
    (existsSync(`${D}/second-results.json`)
      ? json(`${D}/second-results.json`)
      : []
    ).map((r) => [r.id, r]),
  );
  const items = plan.items.map((it) => {
    const s = second.get(it.id);
    const texts = it.pages.map(pageOf);
    let final = it.final;
    if (!final && s) {
      const quoteOk =
        s.quote && texts.some((t) => quoteOnPage(t.text, s.quote));
      final =
        s.verdict === 'supported' && !quoteOk
          ? {
              verdict: 'unsupported',
              quote: null,
              note: `Second reader's quote is not on the page. ${s.note ?? ''}`.trim(),
            }
          : {
              verdict: s.verdict,
              quote: s.quote ?? null,
              note: s.note ?? null,
            };
    }
    final ??= s
      ? {
          verdict: 'unsupported',
          quote: null,
          note: 'Neither reading found the claim on the source.',
        }
      : {
          verdict: 'unsupported',
          quote: null,
          note: `Not confirmed by the first reader${it.first?.note ? `: ${it.first.note}` : '.'} ${SINGLE_READING} (the run's spend limit was reached first).`,
        };
    return {
      key: it.key,
      vendor: it.vendor,
      field: it.field,
      claim: it.claim,
      urls: it.urls,
      verified: it.verified,
      verdict: final.verdict,
      ...(it.first &&
        it.first.verdict !== final.verdict && {
          first_verdict: it.first.verdict,
        }),
      quote: final.quote ?? null,
      note: final.note ?? null,
      correction:
        final.verdict === 'supported'
          ? null
          : {
              status: 'pending',
              detail:
                'Re-check the source; correct the fact or mark it unknown, and log it.',
              date: null,
            },
    };
  });
  const full = plan.kind === 'full';
  const audit = {
    month: plan.month,
    ...(full && { kind: 'full', excludes: plan.excludes }),
    run_date: runDate,
    seed: plan.seed,
    method: `${full ? `Every auditable fact not in the ${plan.excludes} sample, in batches of about 20. ` : ''}A fresh AI session, with no access to the rest of the database, was given each claim and the text of its source URL(s) as read that day, and marked it supported (with a quote from the page), unsupported or unreachable. Claims not supported by a quote found on the page were read again by a second model. Done by AI, not by a person.`,
    model,
    second_reader: secondModel,
    population: plan.population,
    items,
  };
  auditSchema.parse(audit);
  const dir = full ? 'data/accuracy/full' : 'data/accuracy';
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    `${dir}/${full ? runDate : plan.month}.yaml`,
    `# ${full ? 'Full' : 'Monthly'} accuracy audit (scripts/accuracy-audit.mjs; /accuracy/). Generated, except correction entries.\n${stringify(audit, { lineWidth: 0 })}`,
  );
  console.log(JSON.stringify(summarise(items)));
} else if (cmd === 'settle') {
  const [today] = args;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today ?? ''))
    throw new Error('settle <YYYY-MM-DD>');
  const facts = auditFacts(readVendors());
  let settled = 0;
  let waiting = 0;
  for (const dir of ['data/accuracy', 'data/accuracy/full'])
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.yaml'))) {
      const text = readFileSync(`${dir}/${f}`, 'utf8');
      const audit = parse(text);
      const items = settle(audit.items, facts, audit.run_date, today);
      const open = (xs) =>
        xs.filter((i) => i.correction?.status === 'pending').length;
      const n = open(audit.items) - open(items);
      waiting += open(items);
      if (!n) continue;
      settled += n;
      const next = auditSchema.parse({ ...audit, items });
      writeFileSync(
        `${dir}/${f}`,
        `${text.slice(0, text.indexOf('\n') + 1)}${stringify(next, { lineWidth: 0 })}`,
      );
    }
  console.log(JSON.stringify({ settled, waiting }));
} else {
  console.error(
    'usage: plan <YYYY-MM> [n] | plan-full <YYYY-MM> | render | check | publish <run_date> <model> [second_model] | settle <today>',
  );
  process.exit(2);
}
