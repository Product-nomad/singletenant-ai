// The dedicated-or-shared pilot (data/shared-parts/*.yaml): loading, labels, the monthly re-check's results and the
// markdown section.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { sharedPartsSchema } from '../schemas/shared-parts.mjs';
import { buildDay } from './build-day.mjs';
import { mayNotState } from './coverage.mjs';
import { NOT_VERIFIED } from './labels.mjs';
import { ageOn, isLate, RECHECKING } from './late.mjs';
import { answerKey } from './shared-parts-check.mjs';

export const CHECKS_FILE = 'data/shared-parts-checks.yaml';

export const PART_LABELS = {
  gpu: 'GPU',
  'host-server': 'Host server',
  network: 'Network',
  storage: 'Storage',
  'control-plane': 'Control plane',
  logs: 'Logs',
  'prompt-caching': 'Prompt caching',
  'staff-access': 'Staff access',
};
const PART_COUNT = Object.keys(PART_LABELS).length;
const ANSWER_LABELS = {
  dedicated: 'Dedicated',
  shared: 'Shared',
  'shared-kept-apart': 'Shared, but kept apart',
  'default-not-stated': 'Default not stated',
  'staff-limited': 'Limited',
  'prompts-not-kept': 'Prompts and outputs not kept by default',
  'no-evidence': 'Not stated',
  withdrawn: RECHECKING,
};
/** Two readings a week apart didn't settle a changed page: from here on it is a question for the vendor (Simon, 2 Jan 2027). */
export const SETTLE_DAYS = 10;
// Ours to settle, so never "Not stated": the readers couldn't, or a page where the vendor might say it wasn't read.
const isUnsure = (p) =>
  !!p.unsettled || (SILENT.has(p.answer) && !!p.uncovered);
const SILENT = new Set(['no-evidence', 'default-not-stated']);
export const answerLabel = (p) =>
  isUnsure(p)
    ? NOT_VERIFIED
    : p.limit
      ? `${ANSWER_LABELS[p.answer]}: ${p.limit}`
      : ANSWER_LABELS[p.answer];

const isOpen = (p) => p.answer === 'no-evidence' || !!p.unsettled;
const inDoubt = (p) => (!!p.flag && !p.unsettled) || p.answer === 'withdrawn';
/** Parts answered, for our own use: never shown on a public page. */
export const evidenceCount = (d) =>
  d.parts.filter((p) => !isOpen(p) && !inDoubt(p)).length;

export const FLAG_TEXT = {
  missing: 'A source page is gone',
  quote: 'A source no longer says this',
  context: 'The words around a quote changed',
  gap: 'A page we read has new wording on this',
};

const list = (ps) =>
  ps
    .map((p) => PART_LABELS[p.part].toLowerCase())
    .join(', ')
    .replace(/^gpu/, 'GPU');
/** The three lists a reader sees in place of a score: [heading, parts]. */
export const partLists = (d) =>
  [
    ['Answered', d.parts.filter((p) => !isOpen(p) && !inDoubt(p))],
    ['Open', d.parts.filter((p) => isOpen(p) && !inDoubt(p))],
    ['Being re-checked', d.parts.filter(inDoubt)],
  ]
    .filter(([, ps]) => ps.length)
    .map(([h, ps]) => [h, list(ps)]);

export const SHARED_INTRO =
  'Pilot. Each answer is what you get by default, taken from the vendor\'s own pages; none is an independent check. "Not stated" means we found no public evidence on the pages listed; it doesn\'t mean the part is shared. "Not verified" means we haven\'t read every page where the vendor might say it, or couldn\'t settle what it says.';

/** The main product, then the second view when there is one. */
export const views = (d) => [
  { ...d, id: null },
  ...(d.second_view ? [{ ...d.second_view, vendor: d.vendor }] : []),
];

// A gap as a question for the vendor, listed on /open-questions/.
const QUESTIONS = {
  gpu: (n) => `Are the GPUs in ${n} used by one customer only?`,
  'host-server': (n) => `Does ${n} run on servers that no other customer uses?`,
  network: (n) =>
    `Does ${n} share network equipment with other customers, and what keeps them apart?`,
  storage: (n) =>
    `Does ${n} keep models and data on storage shared with other customers?`,
  'control-plane': (n) =>
    `Do customers of ${n} share the control plane that manages it?`,
  logs: (n) => `Are logs from ${n} stored together with other customers' logs?`,
  'prompt-caching': (n) =>
    `Does ${n} cache prompts, and can another customer's requests use that cache?`,
  'staff-access': (n) =>
    `When can vendor staff get into ${n}, and does the customer approve it?`,
};
// The exact words for a buyer to send: each asks about the default, and names what would count as an answer.
const SEND = {
  gpu: (n) =>
    `With ${n}, can another customer's work ever run on the GPUs we pay for, at the same time or between our requests?`,
  'host-server': (n) =>
    `With ${n}, can another customer's work run on the same physical servers as ours, including as another virtual machine?`,
  network: (n) =>
    `Which network equipment does ${n} share between customers, and what stops one customer's traffic reaching another?`,
  storage: (n) =>
    `Are our models and files for ${n} on storage other customers also use? If so, what separates them, and is each customer's data encrypted with its own key?`,
  'control-plane': (n) =>
    `Is the system that manages ${n} shared with other customers? If so, what could it read or change in our deployment?`,
  logs: (n) =>
    `What do the logs for ${n} contain, how long do you keep them, and are they stored with other customers' logs?`,
  'prompt-caching': (n) =>
    `Does ${n} cache prompts? If so, where, for how long, and can another customer's request ever use what ours put there?`,
  'staff-access': (n) =>
    `Which of your staff can reach our prompts, outputs or models in ${n}, who approves it, and will you tell us each time?`,
};
const productName = (d, vendorName) =>
  d.product.startsWith(vendorName) ? d.product : `${vendorName} ${d.product}`;
export const partQuestionId = (view, part) =>
  `${view.vendor}${view.id ? `-${view.id}` : ''}-shared-${part}`;

/** Same shape as openQuestions(). @param {any} d @param {string} vendorName */
export const sharedPartQuestions = (d, vendorName) =>
  views(d).flatMap((view) =>
    view.parts.filter(isOpen).map((p) => ({
      id: partQuestionId(view, p.part),
      vendor: d.vendor,
      name: vendorName,
      field: `shared-parts.${p.part}`,
      section: 'shared',
      question: QUESTIONS[p.part](productName(view, vendorName)),
      note: 'No public evidence found.',
      since: p.first_looked ?? p.flag?.since,
      send: SEND[p.part](productName(view, vendorName)),
    })),
  );

const readChecks = () =>
  existsSync(CHECKS_FILE)
    ? (parse(readFileSync(CHECKS_FILE, 'utf8'))?.answers ?? {})
    : {};

/** Every file as written, before the re-check's results. */
export function readSharedParts(
  dir = join(process.cwd(), 'data/shared-parts'),
) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => n.endsWith('.yaml'))
    .map((f) => {
      const d = sharedPartsSchema.parse(
        parse(readFileSync(join(dir, f), 'utf8')),
      );
      if (`${d.vendor}.yaml` !== f)
        throw new Error(`${f}: vendor is ${d.vendor}`);
      return d;
    });
}

/**
 * Each vendor with the monthly re-check applied: `read` is the last day every source of a part was read and still held,
 * `flag` says a source changed or went away. A part not re-read within the re-check line loses its answer; a view with
 * none left drops off the page.
 * @returns {Map<string, any>}
 */
export function loadSharedParts(
  today = buildDay(),
  checks = readChecks(),
  files = readSharedParts(),
  covered = (vendor) => mayNotState(vendor, today),
) {
  const out = new Map();
  for (const d of files) {
    const uncovered = !covered(d.vendor);
    const apply = (viewId, ps) =>
      ps.map((p) => {
        const written = p.checked ?? d.checked;
        if (written > today)
          throw new Error(`${d.vendor}: checked is in the future`);
        const c = checks[answerKey(d.vendor, viewId, p.part)];
        const own = c?.checked === written ? c : null; // a result for an older reading of the page says nothing
        const read = own && own.read > written ? own.read : written;
        const part = {
          ...p,
          read,
          flag: own?.flag,
          uncovered,
          unsettled: !!own?.flag && ageOn(own.flag.since, today) >= SETTLE_DAYS,
        };
        return !isLate(read, today)
          ? part
          : { part: p.part, answer: 'withdrawn', read, sources: [], notes: [] };
      });
    const live = (ps) => ps.some((p) => p.answer !== 'withdrawn');
    const parts = apply(null, d.parts);
    const second = d.second_view && {
      ...d.second_view,
      parts: apply(d.second_view.id, d.second_view.parts),
    };
    if (live(parts))
      out.set(d.vendor, {
        ...d,
        parts,
        second_view: second && live(second.parts) ? second : undefined,
      });
  }
  return out;
}

const partMarkdown = (view, level) => (p) => [
  '',
  `${level} ${PART_LABELS[p.part]}: ${answerLabel(p)}`,
  '',
  ...(p.flag
    ? [
        p.unsettled
          ? `**Not verified:** ${FLAG_TEXT[p.flag.why]} (seen ${p.flag.since}), and two readings didn't settle it. What follows is what we had last confirmed, on ${p.read}.`
          : `**Being re-checked:** ${FLAG_TEXT[p.flag.why]} (seen ${p.flag.since}). Last confirmed ${p.read}.`,
        '',
      ]
    : []),
  p.summary ?? `Last confirmed ${p.read}.`,
  ...(p.kept_apart_by ? ['', `Kept apart by: ${p.kept_apart_by}`] : []),
  ...(p.if_you_ask ? ['', `If you ask: ${p.if_you_ask}`] : []),
  '',
  ...p.sources.map((s) =>
    s.quote
      ? `- "${s.quote}" ${s.url} (checked ${p.read})`
      : `- Read, doesn't say: ${s.url} (checked ${p.read})`,
  ),
  ...p.notes.map(
    (n) =>
      `- Not an answer: ${n.text} "${n.quote}" ${n.url} (checked ${p.read})`,
  ),
  ...(isOpen(p)
    ? [
        `- Open question: https://singletenant.ai/open-questions/#${partQuestionId(view, p.part)}`,
      ]
    : []),
];
const listsMarkdown = (view) =>
  partLists(view).map(([h, ps]) => `- ${h}: ${ps}`);

export const sharedPartsMarkdown = (d) => {
  const [main, second] = views(d);
  return [
    '## What is dedicated and what is shared (pilot)',
    '',
    SHARED_INTRO,
    '',
    `Product: ${main.product}`,
    ...(d.product_note
      ? [
          '',
          `${d.product_note.text} "${d.product_note.quote}" ${d.product_note.url}`,
        ]
      : []),
    '',
    ...listsMarkdown(main),
    ...main.parts.flatMap(partMarkdown(main, '###')),
    ...(second
      ? [
          '',
          `### Second view: ${second.product}`,
          '',
          second.why,
          '',
          ...listsMarkdown(second),
          ...second.parts.flatMap(partMarkdown(second, '####')),
        ]
      : []),
  ].join('\n');
};

// ---------- the overview page (/dedicated-or-shared/; Simon, 30 Dec 2026) ----------
export const OVERVIEW_PATH = '/dedicated-or-shared/';
/** One word for the table, and a few more when the word alone would mislead. Never a score. */
const CELLS = {
  dedicated: ['Dedicated'],
  shared: ['Shared'],
  'shared-kept-apart': ['Shared', 'kept apart'],
  'staff-limited': ['Limited'],
  'prompts-not-kept': ['Limited', 'prompts not kept'],
  'default-not-stated': ['Not stated', 'both kinds exist'],
  'no-evidence': ['Not stated'],
};
const DOUBT = 'Being re-checked';
export const cell = (p) => {
  const [word, more] = inDoubt(p)
    ? [DOUBT]
    : isUnsure(p)
      ? [NOT_VERIFIED]
      : CELLS[p.answer];
  return { word, more };
};
export const CELL_KEY = [
  ['Dedicated', 'The vendor says only you use it.'],
  ['Shared', 'The vendor says other customers use it too.'],
  [
    'Limited',
    "For staff access, the vendor states a limit. For logs, your prompts and outputs aren't kept by default.",
  ],
  [
    'Not stated',
    "We found no public answer. It doesn't mean shared. Ask the vendor.",
  ],
  [
    NOT_VERIFIED,
    "We couldn't read every page where the vendor might say it, or couldn't settle what it says. Ask the vendor.",
  ],
];

/** Vendors we cover elsewhere that sell something else, so a row here would compare unlike things. */
export const LEFT_OUT = [
  {
    why: 'You reserve an amount of model use, not machines.',
    vendors: [
      'aws-bedrock-provisioned',
      'azure-openai-ptu',
      'databricks-model-serving',
      'vertex-ai-provisioned',
    ],
  },
  {
    why: 'You rent GPUs, servers or container hosting, and run the model yourself.',
    vendors: ['civo', 'ovhcloud', 'runpod'],
  },
  {
    why: 'It is software you run on machines you choose.',
    vendors: ['nvidia-nim'],
  },
];

/** The same list with the vendors added since, which no one has read for this table yet. @param {{ rows: { vendor: string }[] }} o @param {Map<string, string>} names */
export function leftOut(o, names) {
  const known = new Set([
    ...o.rows.map((r) => r.vendor),
    ...LEFT_OUT.flatMap((g) => g.vendors),
  ]);
  const since = [...names.keys()].filter((v) => !known.has(v));
  return [
    ...LEFT_OUT,
    ...(since.length
      ? [
          {
            why: 'New to this site. We have not read its pages for this table yet.',
            vendors: since.sort((a, b) =>
              names.get(a).localeCompare(names.get(b), 'en'),
            ),
          },
        ]
      : []),
  ];
}

const sorted = (ds, names) =>
  [...ds].sort((a, b) =>
    names.get(a.vendor).localeCompare(names.get(b.vendor), 'en'),
  );
export const listNames = (xs) =>
  xs.length < 2
    ? xs.join('')
    : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`;

// The parts the headline is about: what sits around the GPU (Simon, 30 Dec 2026).
const AROUND = ['network', 'storage', 'control-plane'];
/**
 * The headline and the counts under it, from the data at each build. "None of the 11" is only said while every one of
 * those answers stands: one being re-checked, or withdrawn, could turn out to be the promise the headline denies.
 * @param {any[]} data @param {Map<string, string>} names
 */
export function overview(data, names) {
  const rows = sorted(data, names).map((d) => ({
    vendor: d.vendor,
    name: names.get(d.vendor),
    product: d.product,
    checked: d.parts.map((p) => p.read).sort()[0],
    cells: d.parts.map((p) => ({ part: p.part, ...cell(p) })),
  }));
  const own = (r) => r.cells.filter((c) => c.word === 'Dedicated');
  const around = (r) => r.cells.filter((c) => AROUND.includes(c.part));
  const gpu = rows.filter((r) => own(r).some((c) => c.part === 'gpu'));
  const only = gpu.filter((r) => own(r).length === 1);
  const promise = rows.filter((r) =>
    around(r).some((c) => c.word === 'Dedicated'),
  );
  const all = rows.flatMap((r) => r.cells);
  const silent = all.filter((c) => c.word === 'Not stated').length;
  const unsure = all.filter((c) => c.word === NOT_VERIFIED).length;
  const doubt = rows.some((r) => around(r).some((c) => c.word === DOUBT));
  const n = rows.length;
  const k = promise.length;
  const holds = !doubt && n > 0 && k * 2 < n;
  const who = k
    ? `Only ${k} of the ${n} AI hosts we checked publicly ${k === 1 ? 'promises' : 'promise'}`
    : `None of the ${n} AI hosts we checked publicly promises`;
  return {
    rows,
    counts: {
      vendors: n,
      around: k,
      gpu: gpu.length,
      only: only.length,
      answers: all.length,
      silent,
      unsure,
    },
    holds,
    headline: holds
      ? `${who}, by default, that the network, storage or control plane is yours alone`
      : 'What AI hosts publicly promise is yours alone',
    basis: `${gpu.length} of the ${n} do promise GPUs, or other AI chips, that only you use.${only.length ? ` For ${only.length} of those ${gpu.length}, it is the only one of the eight parts they promise is yours alone: ${listNames(only.map((r) => r.name))}.` : ''}`,
    gaps: `Across all vendors, ${silent} of the ${all.length} answers are "Not stated" and ${unsure} are "Not verified".`,
  };
}

export const OVERVIEW_INTRO =
  "You rent a dedicated AI model endpoint. Which parts of it does nobody else use? We read each vendor's own pages for eight parts of the service.";
export const OVERVIEW_NOTES = [
  "Each answer is what the vendor's pages say you get by default. We didn't test any of it.",
  "Vendors are in alphabetical order. This is not a ranking, and we give no scores: a vendor that says less isn't necessarily sharing more.",
  'Infercom runs on SambaNova chips instead of GPUs; its GPU answer is about those chips.',
  'We re-read the sources every month. If one has changed, the answer says "Being re-checked" until it is settled.',
];
export const GAPS_MEAN = 'Neither is an answer from the vendor.';
export const NOT_SHARED = "It doesn't mean shared.";
export const LEFT_OUT_WHY =
  'This page compares one kind of product: the vendor runs a model for you, on capacity set aside for you. Most of these vendors sell something else.';
export const COREWEAVE_LEFT_OUT =
  "a different product, so its answers are on CoreWeave's own page only.";

/** @param {ReturnType<typeof overview>} o @param {Map<string, string>} names */
export const overviewMarkdown = (o, names) =>
  [
    `# ${o.headline}`,
    '',
    `Pilot. ${OVERVIEW_INTRO}`,
    '',
    o.basis,
    '',
    `${o.gaps} ${GAPS_MEAN} **${NOT_SHARED}**`,
    '',
    '## What the words mean',
    '',
    ...CELL_KEY.map(([w, t]) => `- **${w}**: ${t}`),
    '',
    '## Vendors',
    '',
    `| Vendor | ${Object.values(PART_LABELS).join(' | ')} | Checked |`,
    `|---|${'---|'.repeat(PART_COUNT + 1)}`,
    ...o.rows.map(
      (r) =>
        `| [${r.name}](https://singletenant.ai/vendors/${r.vendor}.md) | ${r.cells.map((c) => (c.more ? `${c.word} (${c.more})` : c.word)).join(' | ')} | ${r.checked} |`,
    ),
    '',
    ...OVERVIEW_NOTES.map((n) => `- ${n}`),
    '',
    '## Vendors left out',
    '',
    LEFT_OUT_WHY,
    '',
    ...leftOut(o, names).map(
      (g) => `- ${listNames(g.vendors.map((v) => names.get(v)))}: ${g.why}`,
    ),
    `- CoreWeave's Kubernetes service: ${COREWEAVE_LEFT_OUT}`,
    '',
    `The quotes, sources and check dates behind each answer are on the vendor pages. HTML: https://singletenant.ai${OVERVIEW_PATH}`,
    '',
  ].join('\n');
