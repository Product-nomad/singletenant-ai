// Loads data/changes.yaml (the structured change log) and data/archive.yaml
// (Internet Archive copies of evidence pages) at build time.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { changesSchema, settledCause } from './changes.mjs';

const read = (name) => {
  const file = join(process.cwd(), name);
  return existsSync(file) ? parse(readFileSync(file, 'utf8')) : null;
};

export const loadChanges = () =>
  changesSchema
    .parse(read('data/changes.yaml') ?? [])
    .map((r) => ({ ...r, cause: settledCause(r) }));

/** Certificates looked for on a vendor's site and not found (data/no-evidence.yaml). */
export const loadNoEvidence = () => read('data/no-evidence.yaml') ?? [];

/** Pages we couldn't read (data/unread-pages.yaml): a gap of ours, never "Not stated". */
export const loadUnreadPages = () => read('data/unread-pages.yaml') ?? [];

/** url -> Internet Archive snapshot URL */
export const loadArchives = () =>
  new Map(
    Object.entries(read('data/archive.yaml') ?? {}).map(([url, a]) => [
      url,
      a.snapshot,
    ]),
  );
