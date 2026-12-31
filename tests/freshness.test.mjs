// What the daily health run is told about late answers: two weeks' warning, then which are late, then "blocked".
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { freshness } from '../src/lib/freshness.mjs';

const vendor = (slug, dates) => ({
  slug,
  name: slug.toUpperCase(),
  sources: Object.entries(dates).map(([field, verified]) => ({
    field,
    url: `https://${slug}.example/${field}`,
    verified,
  })),
});
const many = (n, date) =>
  Array.from({ length: n }, (_, i) => vendor(`v${i}`, { pricing: date }));
const on = (today, vendors, pricing = []) =>
  freshness({ vendors, pricing, today });

test('an answer 45 days old is quiet; at 46 days it has two weeks left and we say so', () => {
  const v = [vendor('a', { pricing: '2026-12-05' })];
  assert.equal(on('2027-01-19', v).state, 'ok');
  const r = on('2027-01-20', v);
  assert.equal(r.state, 'soon');
  assert.equal(r.first_late_on, '2027-02-03');
  assert.deepEqual(
    r.soon.map((x) => x.id),
    ['a/pricing'],
  );
});

test('the oldest of an answer’s sources decides, and price lists count', () => {
  const v = vendor('a', { pricing: '2027-01-10' });
  v.sources.push({
    field: 'pricing',
    url: 'https://a.example/2',
    verified: '2026-12-05',
  });
  const r = on('2027-01-20', [v], [{ vendor: 'a', checked: '2026-12-04' }]);
  assert.deepEqual(
    r.soon.map((x) => x.id),
    ['a/price list', 'a/pricing'],
  );
});

test('late, then blocked only past a third of all answers', () => {
  const fresh = many(20, '2027-02-01');
  const late = (n) =>
    Array.from({ length: n }, (_, i) =>
      vendor(`late${i}`, { pricing: '2026-12-05' }),
    );
  assert.equal(on('2027-02-03', [...fresh, ...late(10)]).state, 'late');
  assert.equal(on('2027-02-03', [...fresh, ...late(11)]).state, 'blocked');
});
