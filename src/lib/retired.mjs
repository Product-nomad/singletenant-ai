// Vendors removed from the database under the inclusion criteria. Their slugs
// stay valid in data/changelog.yaml, render unlinked on /changelog/, and their
// old profile and compare URLs 301 (see scripts/gen-redirects.mjs).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { parse } from 'yaml';

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const retiredSchema = z.array(
  z
    .object({
      slug,
      name: z.string().min(1),
      removed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      reason: z.string().min(1).max(300),
      source: z.string().url(),
    })
    .strict(),
);

export function retiredProblems(retired, liveSlugs, changelog) {
  const problems = [];
  for (const r of retired) {
    if (liveSlugs.has(r.slug))
      problems.push(`${r.slug} is retired but still has a vendor file`);
    const logged = changelog.some(
      (e) =>
        e.type === 'removed' &&
        e.date === r.removed &&
        e.vendors.includes(r.slug),
    );
    if (!logged)
      problems.push(
        `${r.slug}: no "removed" changelog entry dated ${r.removed} names it`,
      );
  }
  return problems;
}

export function retiredRedirectLines(retired, liveSlugs) {
  const lines = [];
  for (const { slug: gone } of retired) {
    lines.push(`/vendors/${gone}/  /vendors/  301`);
    for (const live of liveSlugs) {
      lines.push(`/compare/${gone}-vs-${live}/  /compare/  301`);
      lines.push(`/compare/${live}-vs-${gone}/  /compare/  301`);
    }
  }
  return lines;
}

// Resolved from the working directory for the same reason as loadChangelog.
export function loadRetired() {
  const file = join(process.cwd(), 'data/retired-vendors.yaml');
  return retiredSchema.parse(parse(readFileSync(file, 'utf8')) ?? []);
}
