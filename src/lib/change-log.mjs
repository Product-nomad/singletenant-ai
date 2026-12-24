// Loads data/changes.yaml (the structured change log) and data/archive.yaml
// (Internet Archive copies of evidence pages) at build time.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { changesSchema } from './changes.mjs';

const read = (name) => {
  const file = join(process.cwd(), name);
  return existsSync(file) ? parse(readFileSync(file, 'utf8')) : null;
};

export const loadChanges = () =>
  changesSchema.parse(read('data/changes.yaml') ?? []);

/** url -> Internet Archive snapshot URL */
export const loadArchives = () =>
  new Map(
    Object.entries(read('data/archive.yaml') ?? {}).map(([url, a]) => [
      url,
      a.snapshot,
    ]),
  );
