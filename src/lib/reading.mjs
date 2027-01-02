// The rules every reader gets, and which version of the readers is live (Simon, 2 Jan 2027; data/readers.json, data/rulebook/).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { CERTS } from '../schemas/enums.mjs';
import { question } from './answers.mjs';

const read = (f) => readFileSync(f, 'utf8');
export const readers = () => JSON.parse(read('data/readers.json'));
const AGREEMENTS = ['HIPAA_BAA', 'GDPR_DPA'];

/** The rulebook's name for a field. */
export const ruleOf = (field) =>
  field.startsWith('offers')
    ? 'offers'
    : field.startsWith('compliance.')
      ? `compliance.${AGREEMENTS.includes(field.slice(11)) ? 'agreement' : 'certificate'}`
      : field;

export const rulebook = (n) => parse(read(`data/rulebook/${n}.yaml`));

const example = (x) =>
  `${x.vendor}, ${x.page}: ${x.quote ? `"${x.quote}"` : x.says} -> ${x.answer}`;

/** Cases a rulebook gives away: its example is that vendor's own answer. They are read and counted, but never decide between versions. */
export const taughtBy = (book, cases) =>
  cases.filter((c) =>
    book.rules.some(
      (r) =>
        r.field === ruleOf(c.field) &&
        [r.yes, r.no, ...(r.more ?? [])].some(
          ({ vendor: v }) => v?.toLowerCase() === c.name.toLowerCase(),
        ),
    ),
  );

/** The yes and no for the kinds of answer asked about, as a reader sees them. */
export function rulesFor(book, fields) {
  const want = new Set(fields.map(ruleOf));
  const rules = book.rules.filter((r) => want.has(r.field));
  if (!rules.length) return '';
  return [
    'Settled examples. They show where the line is; they are never evidence for a question below:',
    ...rules.flatMap((r) => [
      `- ${r.title}. ${r.means}`,
      `  Yes: ${example(r.yes)}`,
      `  No: ${example(r.no)}`,
      ...(r.more ?? []).map((x) => `  Also: ${example(x)}`),
    ]),
  ].join('\n');
}

/** READING in the prompts: the shared rules, and the rulebook's examples when this version uses them. */
export function readingRules(fields, version = readers().live) {
  const v = readers().versions[version];
  if (!v) throw new Error(`no reader version ${version}`);
  const more = v.rulebook ? rulesFor(rulebook(v.rulebook), fields) : '';
  return [read('ops/prompts/_reading.md').trim(), more]
    .filter(Boolean)
    .join('\n\n');
}

const FIELDS = [
  'category',
  'isolation',
  'pricing',
  'regions',
  'offers[0]',
  'sovereignty.data_residency_guarantee',
  'sovereignty.parent_jurisdiction',
  ...CERTS.map((c) => `compliance.${c}`),
];

/** Both readers blind, on the second reader's model and questions? */
export const blindSeats = (version = readers().live) =>
  readers().versions[version]?.seats === 'blind';

/** Everything a version's readers are told. Any change to it is a new fingerprint, and a new fingerprint needs a score. */
export function fingerprint(version = readers().live) {
  const all = [
    read('ops/prompts/verify.md'),
    read('ops/prompts/verify-second.md'),
    readingRules(FIELDS, version),
    ...FIELDS.map((f) => question(f)),
    ...(blindSeats(version) ? ['both seats blind, claude-sonnet-5-5'] : []),
  ];
  return createHash('sha256')
    .update(all.join('\n\0'))
    .digest('hex')
    .slice(0, 16);
}

/**
 * The readers of a new vendor: the live ones, shown the rulebook's definitions (Simon, 2 Jan 2027). Once the weekly test has judged
 * that version, its verdict counts here too: live if it passed, and back to the live readers if it didn't.
 */
export function newVendorReaders() {
  const { live, new_vendors: v } = readers();
  if (!v || v === live) return live;
  const scores = JSON.parse(read('data/reader-score.json')).scores;
  return scores[fingerprint(v)] ? live : v;
}

/** docs/RULEBOOK.md: the rulebook on one page, for people. */
export function rulebookPage(n) {
  const b = rulebook(n);
  const row = (r) =>
    `| **${r.title}** | ${r.means} | ${example(r.yes)} | ${[r.no, ...(r.more ?? [])].map(example).join('<br>')} |`;
  return `# Rulebook

Version ${n}, frozen ${b.frozen}. One line for each kind of answer: what it means, a real yes and a real no. Made from
\`data/rulebook/${n}.yaml\`; don't edit this page. A change is a new version and goes live only in the weekly release
(\`ops/README.md\`, "Better readers").

| Answer | What it means | Yes | No |
|---|---|---|---|
${b.rules.map(row).join('\n')}
| **Not stated** | ${b.not_stated.means} | ${b.not_stated.yes} | ${b.not_stated.no} |
`.replaceAll(' -> ', ' → ');
}
