// Homepage stat strip and mission statement. The stats come from the data,
// never from copy, and the mission reads the same wherever it appears.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { homeStats } from '../src/lib/home-stats.mjs';
import { MISSION } from '../src/lib/mission.mjs';

const log = [{ date: '2026-12-01' }];
const v = (parent, sovereign_for = []) => ({
  name: `${parent}-vendor`,
  regions: [],
  sovereign_for,
  sovereignty: { parent_jurisdiction: parent },
});

test('homeStats counts vendors and the jurisdictions /jurisdictions/ lists', () => {
  const stats = homeStats([v('US'), v('US'), v('GB', ['GB'])], log);
  assert.equal(stats.vendors, 3);
  assert.equal(stats.jurisdictions, 2);
});

test('a vendor parented in an EU member state also counts the EU bloc', () => {
  assert.equal(homeStats([v('FR')], log).jurisdictions, 2);
});

test('an unknown parent jurisdiction is not counted', () => {
  assert.equal(homeStats([v('unknown')], log).jurisdictions, 0);
});

test('homeStats takes the newest changelog date whatever the order', () => {
  const stats = homeStats(
    [],
    [{ date: '2026-11-02' }, { date: '2026-12-18' }, { date: '2026-12-01' }],
  );
  assert.equal(stats.lastChange, '2026-12-18');
});

test('homeStats refuses an empty changelog rather than show no date', () => {
  assert.throws(() => homeStats([], []), /no entries/);
});

test('homepage copy holds no hard-coded vendor or jurisdiction count', () => {
  const page = readFileSync('src/pages/index.astro', 'utf8');
  const markup = page.split('---').slice(2).join('---');
  assert.doesNotMatch(
    markup,
    /\b\d+\s+(dedicated\s+)?(vendors|jurisdictions)\b/i,
  );
  assert.match(page, /homeStats\(/);
});

test('the mission statement is the same on /about/ and in the run briefs', () => {
  assert.match(readFileSync('src/pages/about.astro', 'utf8'), /\{MISSION\}/);
  for (const file of [
    'OWNERSHIP.md',
    'ops/prompts/_rules.md',
    'docs/SPEC_phase1_desks.md',
  ]) {
    const text = readFileSync(file, 'utf8').replace(/\s*\n\s*/g, ' ');
    assert.ok(text.includes(MISSION), `${file} lacks the mission statement`);
  }
});
