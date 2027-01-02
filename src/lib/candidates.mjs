// The queue of vendors that might qualify (docs/CANDIDATES.md). Its rows are in the order they are assessed (Simon, 2 Jan 2027).
import { readFileSync } from 'node:fs';

export const loadCandidates = () => readFileSync('docs/CANDIDATES.md', 'utf8');

/** Vendors still waiting, front first: { name, passed }. passed: they met the inclusion rule on a first look. */
export function leads(md) {
  const queue = md.split(/^## /m).find((s) => s.startsWith('Queue')) ?? '';
  return queue
    .split('\n')
    .filter((l) => l.startsWith('|'))
    .map((l) =>
      l
        .split(/(?<!\\)\|/)
        .slice(1, -1)
        .map((c) => c.trim()),
    )
    .filter((c) => /^lead\b/.test(c.at(-1) ?? ''))
    .map((c) => ({ name: c[0], passed: c.at(-1).includes('gate passed') }));
}

/**
 * The next one to assess. busy: names decided in a change that isn't live yet. later: names whose last try failed; they wait until
 * every other lead has had its turn. first: names the growth desk asked for sooner.
 */
export function nextLead(md, { busy = [], later = [], first = [] } = {}) {
  const open = leads(md).filter((l) => !busy.includes(l.name));
  const asked = (l) =>
    first.some((n) => l.name.toLowerCase().startsWith(n.toLowerCase()));
  return (
    open.find((l) => asked(l) && !later.includes(l.name)) ??
    open.find((l) => !later.includes(l.name)) ??
    later.map((n) => open.find((l) => l.name === n)).find(Boolean) ??
    null
  );
}
