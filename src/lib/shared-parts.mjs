// The dedicated-or-shared pilot (data/shared-parts/*.yaml): loading, labels and the markdown section.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { sharedPartsSchema } from '../schemas/shared-parts.mjs';

const LINE_DAYS = 60; // the site's re-check line (/methodology/#last-verified)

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
export const ANSWER_LABELS = {
  dedicated: 'Dedicated',
  shared: 'Shared',
  'shared-kept-apart': 'Shared, but kept apart',
  'default-not-stated': 'Default not stated',
  'staff-can-enter': 'Vendor staff can get in',
  'no-evidence': 'No public evidence found',
};

export const evidenceCount = (d) =>
  d.parts.filter((p) => p.answer !== 'no-evidence').length;

export const sharedPartsIntro = (d) =>
  `Pilot, on a few vendors only. Product checked: ${d.product}. Public evidence about it answers ${evidenceCount(d)} of ${d.parts.length} parts. Each answer is what you get by default, taken from the vendor's own pages; none is an independent check. "No public evidence found" means the pages listed don't say; it doesn't mean the part is shared.`;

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
const productName = (d, vendorName) =>
  d.product.startsWith(vendorName) ? d.product : `${vendorName} ${d.product}`;
export const partQuestionId = (d, part) => `${d.vendor}-shared-${part}`;

/** Same shape as openQuestions(). @param {any} d @param {string} vendorName */
export const sharedPartQuestions = (d, vendorName) =>
  d.parts
    .filter((p) => p.answer === 'no-evidence')
    .map((p) => ({
      id: partQuestionId(d, p.part),
      vendor: d.vendor,
      name: vendorName,
      field: `shared-parts.${p.part}`,
      section: 'shared',
      question: QUESTIONS[p.part](productName(d, vendorName)),
      note: 'No public evidence found.',
      since: p.first_looked,
    }));

const londonToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(
    new Date(),
  );

/**
 * Files checked within the re-check line. An older one drops off the page instead of going stale or stopping the build.
 * @returns {Map<string, import('zod').infer<typeof sharedPartsSchema>>}
 */
export function loadSharedParts(today = londonToday()) {
  const dir = join(process.cwd(), 'data/shared-parts');
  const out = new Map();
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.yaml'))) {
    const d = sharedPartsSchema.parse(
      parse(readFileSync(join(dir, f), 'utf8')),
    );
    if (`${d.vendor}.yaml` !== f)
      throw new Error(`${f}: vendor is ${d.vendor}`);
    const age = (Date.parse(today) - Date.parse(d.checked)) / 86_400_000;
    if (age < 0) throw new Error(`${f}: checked is in the future`);
    if (age <= LINE_DAYS) out.set(d.vendor, d);
  }
  return out;
}

export const sharedPartsMarkdown = (d) =>
  [
    '## What is dedicated and what is shared (pilot)',
    '',
    sharedPartsIntro(d),
    ...d.parts.flatMap((p) => [
      '',
      `### ${PART_LABELS[p.part]}: ${ANSWER_LABELS[p.answer]}`,
      '',
      p.summary,
      ...(p.kept_apart_by ? ['', `Kept apart by: ${p.kept_apart_by}`] : []),
      ...(p.if_you_ask ? ['', `If you ask: ${p.if_you_ask}`] : []),
      '',
      ...p.sources.map((s) =>
        s.quote
          ? `- "${s.quote}" ${s.url} (checked ${d.checked})`
          : `- Read, doesn't say: ${s.url} (checked ${d.checked})`,
      ),
      ...p.notes.map(
        (n) =>
          `- Not counted: ${n.text} "${n.quote}" ${n.url} (checked ${d.checked})`,
      ),
      ...(p.answer === 'no-evidence'
        ? [
            `- Open question: https://singletenant.ai/open-questions/#${partQuestionId(d, p.part)}`,
          ]
        : []),
    ]),
  ].join('\n');
