import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  evidenceUrls,
  needsArchive,
  snapshotDate,
} from '../src/lib/archive.mjs';

test('evidence URLs keep their newest check date', () => {
  const urls = evidenceUrls(
    [
      {
        sources: [
          { url: 'https://a.example', verified: '2026-12-01' },
          { url: 'https://a.example', verified: '2026-12-12' },
        ],
        compliance: [
          { evidence_url: 'https://b.example', verified: '2026-11-01' },
        ],
      },
    ],
    [{ checked: '2026-12-19', sources: [{ url: 'https://p.example' }] }],
  );
  assert.deepEqual(
    [...urls],
    [
      ['https://a.example', '2026-12-12'],
      ['https://b.example', '2026-11-01'],
      ['https://p.example', '2026-12-19'],
    ],
  );
});

test('a page needs a copy when it has none or was re-read after the copy', () => {
  const urls = new Map([
    ['https://a.example', '2026-12-12'],
    ['https://b.example', '2026-11-01'],
    ['https://c.example', '2026-12-01'],
  ]);
  const archive = {
    'https://a.example': { archived: '2026-12-01' },
    'https://b.example': { archived: '2026-11-05' },
  };
  assert.deepEqual(
    needsArchive(urls, archive).map((x) => x.url),
    ['https://c.example', 'https://a.example'],
  );
});

test('snapshot dates come from the Wayback URL', () => {
  assert.equal(
    snapshotDate(
      'https://web.archive.org/web/20261212093000/https://a.example/',
    ),
    '2026-12-12',
  );
  assert.equal(snapshotDate('nonsense'), null);
});
