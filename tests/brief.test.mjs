// Weekly brief (spec 3.3): ISO-week maths, the week's changelog entries, the
// brief schema and the /brief/rss.xml feed.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import {
  briefRss,
  briefSitemap,
  isoWeek,
  weekEntries,
  weekRange,
} from '../src/lib/brief.mjs';
import { briefSchema } from '../src/schemas/brief.mjs';

test('isoWeek follows ISO 8601 across the year boundary', () => {
  assert.equal(isoWeek('2026-12-14'), '2026-51'); // Monday
  assert.equal(isoWeek('2026-12-20'), '2026-51'); // Sunday
  assert.equal(isoWeek('2026-12-28'), '2026-53'); // 2026 has 53 weeks
  assert.equal(isoWeek('2027-01-03'), '2026-53'); // Sunday, still last year's week
  assert.equal(isoWeek('2027-01-04'), '2027-01');
  assert.equal(isoWeek('2024-12-30'), '2025-01'); // Monday counted in the next year
});

test('weekRange gives Monday to Sunday', () => {
  assert.deepEqual(weekRange('2026-51'), {
    start: '2026-12-14',
    end: '2026-12-20',
  });
  assert.deepEqual(weekRange('2027-01'), {
    start: '2027-01-04',
    end: '2027-01-10',
  });
  assert.deepEqual(weekRange('2025-01'), {
    start: '2024-12-30',
    end: '2025-01-05',
  });
  assert.throws(() => weekRange('2026-54'));
  assert.throws(() => weekRange('2027-53')); // 2027 has 52 weeks
});

test('weekEntries keeps entries dated inside the week, both ends included', () => {
  const log = [
    { date: '2026-12-21', type: 'added' },
    { date: '2026-12-20', type: 'updated' },
    { date: '2026-12-14', type: 'corrected' },
    { date: '2026-12-13', type: 'added' },
  ];
  assert.deepEqual(
    weekEntries(log, '2026-51').map((e) => e.date),
    ['2026-12-20', '2026-12-14'],
  );
});

const brief = {
  title: 'This week in single-tenant: 14 to 20 December 2026',
  description: 'Three new vendors and one correction.',
  week: '2026-51',
  pub_date: '2026-12-18',
};

test('the brief schema needs a valid week and a short description', () => {
  assert.ok(briefSchema.safeParse(brief).success);
  assert.equal(
    briefSchema.safeParse({ ...brief, week: '2026-W51' }).success,
    false,
  );
  assert.equal(
    briefSchema.safeParse({ ...brief, week: '2026-54' }).success,
    false,
  );
  assert.equal(
    briefSchema.safeParse({ ...brief, description: 'x'.repeat(181) }).success,
    false,
  );
  assert.equal(
    briefSchema.safeParse({ ...brief, sources: ['not a url'] }).success,
    false,
  );
});

test('the brief is published inside or just after its week', () => {
  assert.equal(
    briefSchema.safeParse({ ...brief, pub_date: '2026-12-13' }).success,
    false,
  );
  assert.ok(
    briefSchema.safeParse({ ...brief, pub_date: '2026-12-21' }).success,
  );
});

test('briefRss lists briefs newest first, escaped, linked under /brief/', () => {
  const xml = briefRss(
    [
      {
        id: '2026-50',
        data: {
          ...brief,
          week: '2026-50',
          title: 'Older',
          pub_date: new Date('2026-12-11'),
        },
      },
      {
        id: '2026-51',
        data: { ...brief, title: 'A & <b>', pub_date: new Date('2026-12-18') },
      },
    ],
    'https://singletenant.ai',
  );
  assert.match(
    xml,
    /<atom:link href="https:\/\/singletenant\.ai\/brief\/rss\.xml" rel="self"/,
  );
  assert.ok(xml.indexOf('2026-51/') < xml.indexOf('2026-50/'), 'newest first');
  assert.match(xml, /<title>A &amp; &lt;b&gt;<\/title>/);
  assert.match(
    xml,
    /<guid isPermaLink="true">https:\/\/singletenant\.ai\/brief\/2026-51\/<\/guid>/,
  );
  assert.match(xml, /<pubDate>Fri, 18 Dec 2026 00:00:00 GMT<\/pubDate>/);
});

test('briefRss is a valid empty feed when there are no briefs', () => {
  const xml = briefRss([], 'https://singletenant.ai');
  assert.match(xml, /<channel>[\s\S]*<\/channel>/);
  assert.doesNotMatch(xml, /<item>/);
});

test('every brief file is named after its week and validates', () => {
  const dir = 'src/content/briefs';
  if (!existsSync(dir)) return;
  for (const f of readdirSync(dir).filter((n) => /^\d{4}-\d{2}\.md$/.test(n))) {
    const m = readFileSync(`${dir}/${f}`, 'utf8').match(
      /^---\n([\s\S]*?)\n---\n/,
    );
    assert.ok(m, `${f}: frontmatter`);
    const data = parse(m[1]);
    assert.ok(briefSchema.safeParse(data).success, `${f}: schema`);
    assert.equal(f, `${data.week}.md`, `${f}: file name matches week`);
  }
});

test('briefSitemap keeps an empty hub out and dates each brief', () => {
  const site = 'https://singletenant.ai';
  assert.deepEqual(briefSitemap([], site), {
    exclude: [`${site}/brief/`],
    lastmod: [],
  });
  const { exclude, lastmod } = briefSitemap(
    [
      { id: '2026-50', data: { pub_date: '2026-12-11' } },
      { id: '2026-51', data: { pub_date: new Date('2026-12-18') } },
    ],
    site,
  );
  assert.deepEqual(exclude, []);
  assert.deepEqual(
    new Map(lastmod),
    new Map([
      [`${site}/brief/2026-50/`, '2026-12-11'],
      [`${site}/brief/2026-51/`, '2026-12-18'],
      [`${site}/brief/`, '2026-12-18'],
    ]),
  );
});
