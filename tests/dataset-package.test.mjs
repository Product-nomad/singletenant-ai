// The dataset snapshot archived on Zenodo through its GitHub integration
// (authority track, Simon 14 Dec 2026): same licence and attribution as
// /data/, every copy links back to the site, and a new release only when the
// data changed materially.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  citationCff,
  datasetReadme,
  materialChange,
  zenodoJson,
} from '../src/lib/dataset-package.mjs';

const meta = { version: '2026-12-12', count: 16 };

test('the README declares CC BY 4.0, the version and count, and links back', () => {
  const card = datasetReadme(meta);
  assert.match(card, /https:\/\/singletenant\.ai\/data\//);
  assert.match(card, /CC BY 4\.0/);
  assert.match(card, /2026-12-12/);
  assert.match(card, /16 vendors/);
});

test('the README says unknown is not a negative and names who made it', () => {
  const card = datasetReadme(meta);
  assert.match(card, /not a negative/);
  assert.match(card, /Claude, an AI model made by Anthropic/);
  assert.match(card, /Simon Newton/);
});

test('.zenodo.json is an open CC BY 4.0 dataset that points at the site and leaves the version to the tag', () => {
  const m = zenodoJson(meta);
  assert.equal(m.upload_type, 'dataset');
  assert.equal(m.license, 'cc-by-4.0');
  assert.equal(m.access_right, 'open');
  assert.equal(m.version, undefined);
  assert.ok(m.creators.length >= 1);
  assert.ok(
    m.related_identifiers.some(
      (r) => r.identifier === 'https://singletenant.ai/data/',
    ),
  );
});

test('CITATION.cff is a dataset citation with the version', () => {
  const cff = citationCff(meta);
  assert.match(cff, /^cff-version: 1\.2\.0$/m);
  assert.match(cff, /^type: dataset$/m);
  assert.match(cff, /^version: "2026-12-12"$/m);
  assert.match(cff, /^url: "https:\/\/singletenant\.ai\/data\/"$/m);
});

const vendor = (over = {}) => ({
  slug: 'acme',
  regions: ['GB'],
  last_verified: '2026-12-01',
  data_residency: { level: 'stated', verified: '2026-12-01' },
  sources: [
    { field: 'regions', url: 'https://acme.example/r', verified: '2026-12-01' },
  ],
  ...over,
});

test('re-checking facts without changing them is not a material change', () => {
  const later = vendor({
    last_verified: '2026-12-20',
    data_residency: { level: 'stated', verified: '2026-12-20' },
    sources: [
      {
        field: 'regions',
        url: 'https://acme.example/r',
        verified: '2026-12-20',
      },
    ],
  });
  assert.equal(
    materialChange({ vendors: [vendor()] }, { vendors: [later] }),
    false,
  );
});

test('a changed fact, or an added or removed vendor, is material', () => {
  const before = { vendors: [vendor()] };
  assert.equal(
    materialChange(before, { vendors: [vendor({ regions: ['GB', 'EU'] })] }),
    true,
  );
  assert.equal(
    materialChange(before, { vendors: [vendor(), vendor({ slug: 'beta' })] }),
    true,
  );
  assert.equal(materialChange(before, { vendors: [] }), true);
});

test('with no earlier release, the first one is material', () => {
  assert.equal(materialChange(null, { vendors: [vendor()] }), true);
});

import { releaseDecision } from '../src/lib/dataset-package.mjs';

const now = new Date('2027-01-20T07:00:00Z');
const data = (regions) => ({
  version: '2027-01-15',
  vendors: [vendor({ regions })],
});
const base = {
  zenodoEnabled: true,
  lastRelease: { tag: 'data-2026-12-12', published: '2026-12-15T06:50:00Z' },
  previous: data(['GB']),
  next: data(['GB', 'EU']),
  now,
};

test('a material change a month after the last release is released, tagged by version', () => {
  assert.deepEqual(releaseDecision(base), {
    release: true,
    tag: 'data-2027-01-15',
    reason: 'material change since data-2026-12-12',
  });
});

test('no release before Simon enables the Zenodo integration, since Zenodo would not archive it', () => {
  assert.equal(
    releaseDecision({ ...base, zenodoEnabled: false }).release,
    false,
  );
});

test('at most one release in 28 days', () => {
  const recent = {
    ...base,
    lastRelease: { tag: 'data-2027-01-01', published: '2027-01-02T06:50:00Z' },
  };
  assert.equal(releaseDecision(recent).release, false);
});

test('no release when only re-check dates moved, or the tag already exists', () => {
  assert.equal(releaseDecision({ ...base, next: data(['GB']) }).release, false);
  assert.equal(
    releaseDecision({
      ...base,
      lastRelease: {
        tag: 'data-2027-01-15',
        published: '2026-12-01T00:00:00Z',
      },
    }).release,
    false,
  );
});

test('the first release needs only the integration', () => {
  assert.equal(
    releaseDecision({ ...base, lastRelease: null, previous: null }).release,
    true,
  );
});
