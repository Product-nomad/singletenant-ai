// Brief desk (spec 3.3): the weekly brief is composed by script from the
// week's changelog entries and discovery decisions; nothing is generated.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  composeBrief,
  decidedBetween,
  planBrief,
  rangeLabel,
  weekLabel,
} from '../src/lib/brief.mjs';
import { briefSchema } from '../src/schemas/brief.mjs';

const frontmatter = (md) => parse(md.match(/^---\n([\s\S]*?)\n---\n/)[1]);

test('weekLabel names the days, across months and years', () => {
  assert.equal(weekLabel('2026-51'), '14 to 20 December 2026');
  assert.equal(weekLabel('2026-49'), '30 November to 6 December 2026');
  assert.equal(weekLabel('2026-53'), '28 December 2026 to 3 January 2027');
});

const candidates = `## Queue

| Vendor | Found | How | Note |
|---|---|---|---|
| Queued Co | 2026-12-15 | Search | not decided |

## Decided

| Vendor | Found | How | Decision | Date |
|---|---|---|---|---|
| Infercom | 2026-12-01 | Search | listed, PR "add Infercom" | 2026-12-19 |
| STACKIT \\| Serving | 2026-12-12 | Plan | declined: "shared by all clients" ([docs](https://docs.stackit.cloud/x)) | 2026-12-16 |
| UpCloud | 2026-12-01 | Blog | parked: HTTP 403. Re-check 2027-01-02 | 2026-12-12 |
`;

test('decidedBetween returns declined and parked rows in the window, not listed ones', () => {
  assert.deepEqual(decidedBetween(candidates, '2026-12-14', '2026-12-20'), [
    {
      vendor: 'STACKIT | Serving',
      decision:
        'declined: "shared by all clients" ([docs](https://docs.stackit.cloud/x))',
    },
  ]);
  assert.deepEqual(
    decidedBetween(candidates, '2026-12-07', '2026-12-13').map((d) => d.vendor),
    ['UpCloud'],
  );
  assert.deepEqual(
    decidedBetween('no tables here', '2026-12-14', '2026-12-20'),
    [],
  );
});

const vendors = new Map([
  ['infercom', 'Infercom'],
  ['exoscale', 'Exoscale'],
]);
const entries = [
  {
    date: '2026-12-19',
    type: 'added',
    vendors: ['infercom'],
    summary: 'Added Infercom <Dedicated> Capacity.',
    sources: ['https://infercom.ai/dedicated/', 'https://infercom.ai/legal/'],
  },
  {
    date: '2026-12-17',
    type: 'corrected',
    vendors: ['exoscale'],
    summary: 'Corrected the region list.',
    sources: [],
  },
  {
    date: '2026-12-16',
    type: 'updated',
    vendors: [],
    summary: 'Methodology wording.',
    sources: [],
  },
];

test('a week with changes lists each by kind, linked to profile and sources', () => {
  const md = composeBrief({
    week: '2026-51',
    start: '2026-12-14',
    end: '2026-12-20',
    today: '2026-12-18',
    entries,
    decided: decidedBetween(candidates, '2026-12-14', '2026-12-20'),
    vendors,
    vendorCount: 20,
  });
  const data = frontmatter(md);
  assert.ok(briefSchema.safeParse(data).success, 'valid brief');
  assert.equal(
    data.title,
    'This week in single-tenant: 14 to 20 December 2026',
  );
  assert.equal(
    data.description,
    '1 vendor added, 1 update, 1 correction. Every item links to its source.',
  );
  assert.match(md, /The database lists 20 vendors\./);
  assert.match(
    md,
    /## New vendors\n\n- \*\*\[Infercom\]\(\/vendors\/infercom\/\)\*\*: Added Infercom &lt;Dedicated&gt; Capacity\. Sources: \[infercom\.ai\]\(https:\/\/infercom\.ai\/dedicated\/\), \[infercom\.ai\]\(https:\/\/infercom\.ai\/legal\/\)\n/,
  );
  assert.match(
    md,
    /## Corrections\n\n- \*\*\[Exoscale\]\(\/vendors\/exoscale\/\)\*\*: Corrected the region list\.\n/,
  );
  assert.match(md, /## Updates\n\n- Methodology wording\.\n/);
  assert.match(
    md,
    /## Looked at and not listed\n\nFrom the discovery desk's \[decisions\]\([^)]+CANDIDATES\.md\):\n\n- \*\*STACKIT \| Serving\*\* \(declined\): "shared by all clients"/,
  );
  assert.ok(md.indexOf('## New vendors') < md.indexOf('## Updates'));
  assert.doesNotMatch(md, /## Removed/);
});

test('rangeLabel covers a carried-over window', () => {
  assert.equal(
    rangeLabel('2026-12-14', '2026-12-27'),
    '14 to 27 December 2026',
  );
  assert.equal(
    rangeLabel('2026-12-14', '2027-01-03'),
    '14 December 2026 to 3 January 2027',
  );
});

const log = [
  { date: '2026-12-22', type: 'added', vendors: [], summary: 'a', sources: [] },
  { date: '2026-12-19', type: 'added', vendors: [], summary: 'b', sources: [] },
  {
    date: '2026-12-15',
    type: 'updated',
    vendors: [],
    summary: 'c',
    sources: [],
  },
  {
    date: '2026-12-10',
    type: 'updated',
    vendors: [],
    summary: 'old',
    sources: [],
  },
];

test('the first brief covers everything since the floor week', () => {
  const plan = planBrief({
    today: '2026-12-25',
    briefs: [],
    entries: log,
    candidatesMd: '',
    floor: '2026-12-14',
  });
  assert.equal(plan.week, '2026-52');
  assert.deepEqual([plan.start, plan.end], ['2026-12-14', '2026-12-25']);
  assert.deepEqual(
    plan.entries.map((e) => e.summary),
    ['a', 'b', 'c'],
  );
  assert.equal(plan.publish, true);
});

test('fewer than 3 items: no brief, and the items carry into the next one', () => {
  const few = planBrief({
    today: '2026-12-25',
    briefs: [{ week: '2026-51', pub_date: '2026-12-20' }],
    entries: log,
    candidatesMd: candidates,
    floor: '2026-12-14',
  });
  assert.deepEqual([few.start, few.end], ['2026-12-21', '2026-12-25']);
  assert.equal(few.items, 1);
  assert.equal(few.publish, false);
  // Nothing was published for week 52, so week 53's brief starts the day after week 51's.
  const next = planBrief({
    today: '2027-01-01',
    briefs: [{ week: '2026-51', pub_date: '2026-12-20' }],
    entries: log,
    candidatesMd: '',
    floor: '2026-12-14',
  });
  assert.equal(next.start, '2026-12-21');
});

test('a brief already written for this week is not planned again', () => {
  const plan = planBrief({
    today: '2026-12-25',
    briefs: [{ week: '2026-52', pub_date: '2026-12-25' }],
    entries: log,
    candidatesMd: '',
    floor: '2026-12-14',
  });
  assert.equal(plan.publish, false);
  assert.equal(plan.reason, 'exists');
});

test('a removed vendor is named without a dead profile link', () => {
  const md = composeBrief({
    week: '2026-51',
    start: '2026-12-14',
    end: '2026-12-20',
    today: '2026-12-18',
    entries: [
      {
        date: '2026-12-15',
        type: 'removed',
        vendors: ['gone-co'],
        summary: 'Removed Gone Co.',
        sources: [],
      },
    ],
    decided: [],
    vendors,
    vendorCount: 19,
  });
  assert.match(md, /## Removed\n\n- \*\*gone-co\*\*: Removed Gone Co\./);
  assert.doesNotMatch(md, /\/vendors\/gone-co\//);
});
