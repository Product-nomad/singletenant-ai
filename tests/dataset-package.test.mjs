// The dataset package published to Hugging Face Datasets and Zenodo
// (authority track, 14 Dec 2026): same licence and attribution as /data/,
// and every copy links back to the site.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  citationCff,
  hfDatasetCard,
  zenodoMetadata,
} from '../src/lib/dataset-package.mjs';

const meta = { version: '2026-12-12', count: 16 };

test('the Hugging Face card declares CC BY 4.0 and the CSV, and links back', () => {
  const card = hfDatasetCard(meta);
  const [, front] = card.match(/^---\n([\s\S]*?)\n---\n/);
  assert.match(front, /^license: cc-by-4\.0$/m);
  assert.match(front, /path: vendors\.csv/);
  assert.match(card, /https:\/\/singletenant\.ai\/data\//);
  assert.match(card, /CC BY 4\.0/);
  assert.match(card, /2026-12-12/);
  assert.match(card, /16 vendors/);
});

test('the card says unknown is not a negative and names who made it', () => {
  const card = hfDatasetCard(meta);
  assert.match(card, /not a negative/);
  assert.match(card, /Claude, an AI model made by Anthropic/);
  assert.match(card, /Simon Newton/);
});

test('Zenodo metadata is an open CC BY 4.0 dataset that points at the site', () => {
  const { metadata: m } = zenodoMetadata(meta);
  assert.equal(m.upload_type, 'dataset');
  assert.equal(m.license, 'cc-by-4.0');
  assert.equal(m.access_right, 'open');
  assert.equal(m.version, '2026-12-12');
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
