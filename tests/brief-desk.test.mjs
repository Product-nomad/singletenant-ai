// Brief desk (spec 3.3): the weekly brief is composed by script from the
// week's changelog entries and discovery decisions; nothing is generated.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'yaml';
import { composeBrief, decidedInWeek, weekLabel } from '../src/lib/brief.mjs';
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

test("decidedInWeek returns the week's declined and parked rows, not listed ones", () => {
  assert.deepEqual(decidedInWeek(candidates, '2026-51'), [
    {
      vendor: 'STACKIT | Serving',
      decision:
        'declined: "shared by all clients" ([docs](https://docs.stackit.cloud/x))',
    },
  ]);
  assert.deepEqual(
    decidedInWeek(candidates, '2026-50').map((d) => d.vendor),
    ['UpCloud'],
  );
  assert.deepEqual(decidedInWeek('no tables here', '2026-51'), []);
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
    today: '2026-12-18',
    entries,
    decided: decidedInWeek(candidates, '2026-51'),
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

test('a quiet week publishes a one-line brief linking the changelog', () => {
  const md = composeBrief({
    week: '2026-51',
    today: '2026-12-18',
    entries: [],
    decided: [],
    vendors,
    vendorCount: 20,
  });
  const data = frontmatter(md);
  assert.ok(briefSchema.safeParse(data).success);
  assert.equal(data.description, 'No changes to the database this week.');
  const body = md.replace(/^---\n[\s\S]*?\n---\n/, '').trim();
  assert.equal(body.split('\n').length, 1);
  assert.match(body, /\[changelog\]\(\/changelog\/\)/);
});

test('a removed vendor is named without a dead profile link', () => {
  const md = composeBrief({
    week: '2026-51',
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
