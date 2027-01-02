// The queue of vendors waiting to be assessed (Simon, 2 Jan 2027).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leads, loadCandidates, nextLead } from '../src/lib/candidates.mjs';

const md = `## Queue

| Vendor | Found | How | Parent | Status |
|---|---|---|---|---|
| Acme Cloud | 2026-12-01 | Search | US | lead, gate passed 2026-12-12: "yes" |
| Bolt (self-serve) | 2026-12-01 | Search | GB | lead |
| Cog | 2026-12-01 | Search | FR | lead (not assessed): docs |

## Decided

| Vendor | Found | How | Decision | Date |
|---|---|---|---|---|
| Done | 2026-12-01 | Search | listed, PR #1 | 2026-12-02 |
`;

test('the front of the queue is next; decided vendors are not in it', () => {
  assert.deepEqual(
    leads(md).map((l) => [l.name, l.passed]),
    [
      ['Acme Cloud', true],
      ['Bolt (self-serve)', false],
      ['Cog', false],
    ],
  );
  assert.equal(nextLead(md).name, 'Acme Cloud');
});

test('a vendor already in a waiting change is skipped; one that failed waits for the others, then has another go', () => {
  assert.equal(
    nextLead(md, { busy: ['Acme Cloud'] }).name,
    'Bolt (self-serve)',
  );
  assert.equal(
    nextLead(md, { later: ['Acme Cloud'] }).name,
    'Bolt (self-serve)',
  );
  assert.equal(
    nextLead(md, { busy: ['Bolt (self-serve)', 'Cog'], later: ['Acme Cloud'] })
      .name,
    'Acme Cloud',
  );
  assert.equal(nextLead(md, { first: ['cog'] }).name, 'Cog');
  assert.equal(nextLead(md, { busy: leads(md).map((l) => l.name) }), null);
});

test('in the real queue, every vendor that passed the first check comes before the rest', () => {
  const passed = leads(loadCandidates()).map((l) => l.passed);
  assert.deepEqual(
    passed,
    [...passed].sort((a, b) => Number(b) - Number(a)),
  );
});
