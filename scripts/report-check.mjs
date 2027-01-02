#!/usr/bin/env node
// Steps of the box's `corrections` job (vpc-config scripts/singletenant/corrections.py). Logic: src/lib/report-check.mjs.
//   report-check.mjs facts <target>                          -> JSON: the facts a report on this page may concern
//   report-check.mjs source <target> <link>                  -> the address to read; exit 3 if it isn't a usable source
//   report-check.mjs plan <today> <target> <source> <ids>    -> .verify/plan.json
//   (verify-desk.mjs ask and ingest: one reading of the whole pages)
//   report-check.mjs finish <today>                          -> judges .verify/results.json, makes any edit, prints JSON
//   (second-reader.mjs plan, render, ask, ingest, enforce: the edit stays only if a blind second reader agrees)
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { parse } from 'yaml';
import { readPage } from '../src/lib/page-text.mjs';
import {
  acceptSource,
  applyFix,
  decide,
  factsFor,
  logEntry,
  reportPlan,
} from '../src/lib/report-check.mjs';
import { collectUnits } from '../src/lib/verify-desk.mjs';

const read = (p) => readFileSync(p, 'utf8');
const yamls = (dir, kind) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith('.yaml'))
        .sort()
        .map((f) => ({ path: `${dir}/${f}`, kind, text: read(`${dir}/${f}`) }))
    : [];

function facts(target) {
  const files = [
    ...yamls('src/content/vendors', 'vendor'),
    ...yamls('data/pricing', 'pricing'),
  ];
  const vendors = files
    .filter((f) => f.kind === 'vendor')
    .map((f) => parse(f.text));
  const [, section, slug] = target.split('/');
  const dir = { blog: 'articles', guides: 'guides' }[section];
  const path = ['md', 'mdx']
    .map((x) => `src/content/${dir}/${slug}.${x}`)
    .find((p) => dir && /^[a-z0-9-]+$/.test(slug) && existsSync(p));
  const found = factsFor(target, {
    units: collectUnits(files),
    vendors,
    page: path ? { path, text: read(path) } : null,
  });
  if (!found?.facts.length) throw new Error('no such page');
  return found;
}

function finish(today) {
  const plan = JSON.parse(read('.verify/plan.json'));
  const page = (p) =>
    readPage(existsSync(p.text_file) ? read(p.text_file) : '');
  let results = [];
  try {
    results = JSON.parse(read('.verify/results.json'));
  } catch {}
  const d = decide(plan, results, page);
  let code = d.code;
  if (code === 'fix') {
    try {
      const { file } = d.claim;
      const after = applyFix(read(file), d, today);
      const log = read('data/changelog.yaml');
      const at = log.indexOf('\n- date:') + 1;
      if (at <= 0) throw new Error('no changelog');
      writeFileSync(file, after);
      writeFileSync(
        'data/changelog.yaml',
        log.slice(0, at) + logEntry(d, today) + log.slice(at),
      );
    } catch (e) {
      console.error(`edit not made: ${e.message}`);
      code = 'by-hand';
    }
  }
  return {
    code,
    field: d.claim?.label ?? '',
    quote: (d.quote ?? '').replace(/\s+/g, ' ').trim().slice(0, 240),
    source: d.source ?? '',
    file: d.claim?.file ?? '',
    // as the daily check names it, so both readers can look at it first
    key: !d.claim?.vendor
      ? ''
      : d.claim.kind === 'pricing'
        ? `pricing:${d.claim.vendor}`
        : `${d.claim.vendor}#${d.claim.field}`,
  };
}

const [cmd, a, b, c, ids] = process.argv.slice(2);
if (cmd === 'facts' && a)
  console.log(
    JSON.stringify(
      facts(a).facts.map(({ id, label, value }) => ({ id, label, value })),
    ),
  );
else if (cmd === 'source' && b) {
  const ok = acceptSource(b, facts(a).from);
  if (!ok) process.exit(3);
  console.log(ok);
} else if (cmd === 'plan' && ids) {
  mkdirSync('.verify/pages', { recursive: true });
  const plan = {
    ...reportPlan(facts(b).facts, ids.split(','), c, a),
    report: true,
  };
  writeFileSync('.verify/plan.json', `${JSON.stringify(plan, null, 2)}\n`);
  console.log(JSON.stringify(plan.units[0].pages));
} else if (cmd === 'finish' && a) console.log(JSON.stringify(finish(a)));
else process.exit(2);
