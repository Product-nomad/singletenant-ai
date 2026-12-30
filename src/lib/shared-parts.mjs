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
  'customer-choice': "Customer's choice",
  'no-evidence': 'No public evidence found',
};

export const evidenceCount = (d) =>
  d.parts.filter((p) => p.answer !== 'no-evidence').length;

export const sharedPartsIntro = (d) =>
  `Pilot, tested on this vendor only. Public evidence answers ${evidenceCount(d)} of ${d.parts.length} parts. Every answer is the vendor's own statement; none is an independent check. "Customer's choice" means the vendor documents more than one arrangement, and what you buy or switch on decides. "No public evidence found" means the pages listed don't say; it doesn't mean the part is shared.`;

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
      `${p.summary} Applies to: ${p.applies_to}.`,
      '',
      ...p.sources.map((s) =>
        s.quote
          ? `- "${s.quote}" ${s.url} (checked ${d.checked})`
          : `- Read, doesn't say: ${s.url} (checked ${d.checked})`,
      ),
    ]),
  ].join('\n');
