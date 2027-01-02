import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cell,
  guideMarkdown,
  htmlToMarkdown,
  llmsTxt,
  markdownPath,
  pageMarkdown,
  unknownFacts,
  vendorFacts,
  vendorMarkdown,
} from '../src/lib/markdown.mjs';
import { textParity, vendorParity } from '../src/lib/md-parity.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const vendors = readVendors('src/content/vendors');
const bySlug = (s) => vendors.find((v) => v.slug === s);

test('markdownPath maps only pages that have a twin', () => {
  assert.equal(markdownPath('/vendors/modal/'), '/vendors/modal.md');
  assert.equal(
    markdownPath('/guides/uk-public-sector/'),
    '/guides/uk-public-sector.md',
  );
  assert.equal(markdownPath('/methodology/'), '/methodology.md');
  assert.equal(markdownPath('/jurisdictions/'), '/jurisdictions.md');
  for (const p of [
    '/vendors/',
    '/guides/',
    '/',
    '/compare/a-vs-b/',
    '/vendors/modal',
    '/vendors/../x/',
  ])
    assert.equal(markdownPath(p), null, p);
});

test('cell keeps pipes and line breaks inside the table cell', () => {
  assert.equal(cell('a | b\nc'), 'a \\| b c');
});

test('every vendor twin carries every source URL with its check date, and last_verified', () => {
  for (const v of vendors) {
    const md = vendorMarkdown(v);
    for (const s of v.sources)
      assert.ok(
        md.includes(`| ${s.url} | ${s.verified} |`),
        `${v.slug}: ${s.url}`,
      );
    assert.ok(md.includes(`Last verified: ${v.last_verified} `), v.slug);
  }
});

test('unknown facts are written "Not verified" and listed under Unknowns, never as "No"', () => {
  const v = structuredClone(bySlug('together-ai'));
  v.sovereignty.data_residency_guarantee = 'unknown';
  v.regions = [];
  const md = vendorMarkdown(v);
  assert.match(md, /\| Data residency \| Not verified \|/);
  assert.match(md, /## Unknowns\n\n(?:- .*\n)*- Data residency: Not verified/);
  assert.deepEqual(unknownFacts(v).sort(), ['Data residency', 'Regions']);
  assert.ok(md.includes('It does not mean "no".'));
});

test('a certification row gives its level, condition and scope, and an unclear scope its note', () => {
  const v = structuredClone(bySlug('together-ai'));
  v.compliance = [
    {
      cert: 'FEDRAMP',
      level: 'contractual',
      scope: 'unclear',
      condition: 'for serverless models',
      scope_note: 'Footnote limits it to serverless models.',
      evidence_url: 'https://x.example/f',
      verified: '2026-12-24',
    },
    {
      cert: 'SOC3',
      level: 'stated',
      scope: 'company',
      evidence_url: 'https://x.example/s',
      verified: '2026-12-24',
    },
  ];
  const md = vendorMarkdown(v);
  assert.match(
    md,
    /\| FedRAMP \| Contractual, for serverless models, scope: unclear \|/,
  );
  assert.match(md, /\| SOC 3 \| Stated by the vendor, scope: company-wide \|/);
  assert.ok(md.includes('Footnote limits it to serverless models.'));
});

test('a price sheet appears with the published rate and the per-GPU-hour figure', () => {
  const v = bySlug('baseten');
  const sheet = {
    checked: '2026-12-19',
    currency: 'USD',
    notes: [],
    offers: [
      {
        gpu: 'H100',
        vram: '80 GiB',
        deployment: 'dedicated',
        gpus: 1,
        price: 0.10833,
        per: 'minute',
        source: 'https://www.baseten.co/pricing',
      },
    ],
  };
  assert.match(
    vendorMarkdown(v, { sheet, today: '2026-12-20' }),
    /\| H100 \| 80 GiB \| Dedicated \| \$0\.10833 per minute \| \$6\.50 \| \[www\.baseten\.co\]/,
  );
});

test('vendorParity passes for a matching page and catches a twin that disagrees', () => {
  const v = bySlug('modal');
  const md = vendorMarkdown(v);
  const facts = vendorFacts(v);
  const html = [
    ...facts.map(
      (f) =>
        `<tr><td>${f.label}</td><td>${f.value}</td>${f.url ? `<a href="${f.url}">src</a>` : ''}${f.verified ? `<time datetime="${f.verified}">x</time>` : ''}</tr>`,
    ),
    ...v.sources.map((s) => `<a href="${s.url}">${s.url}</a>`),
    `<time datetime="${v.last_verified}">x</time>`,
  ].join('\n');
  assert.deepEqual(vendorParity(v, html, md), []);
  const wrong = md.replace(
    /\| Public pricing \| (Yes|No|Not verified) \|/,
    '| Public pricing | Maybe |',
  );
  assert.ok(
    vendorParity(v, html, wrong).some((p) => p.includes('Public pricing')),
  );
  const stale = md.replace(
    `| ${v.sources[0].url} | ${v.sources[0].verified} |`,
    `| ${v.sources[0].url} | 2020-01-01 |`,
  );
  assert.ok(
    vendorParity(v, html, stale).some((p) => p.includes(v.sources[0].url)),
  );
});

test('htmlToMarkdown converts the methodology tag set and refuses anything else', () => {
  const md = htmlToMarkdown(
    '<section><h2 id="x">What &quot;verified&quot; means</h2><p>A <strong>gap</strong> and <a href="/data/">data</a>, <code>last_verified</code>.</p><ul><li>One</li><li>Two</li></ul></section>',
    'https://singletenant.ai/methodology/',
  );
  assert.equal(
    md,
    '<a id="x"></a>\n## What "verified" means\n\nA **gap** and [data](https://singletenant.ai/data/), `last_verified`.\n\n- One\n- Two\n',
  );
  assert.throws(
    () =>
      htmlToMarkdown(
        '<p>a</p><table><tr><td>x</td></tr></table>',
        'https://singletenant.ai/',
      ),
    /unsupported <table>/,
  );
});

test('textParity catches a sentence missing from the twin', () => {
  const html =
    '<html><main><p class="eyebrow">Methodology</p><h1>T</h1><p>One. <strong>Two</strong>.</p><p>Three.</p></main></html>';
  const md = pageMarkdown(html, '/methodology/');
  assert.deepEqual(textParity(html, md), []);
  assert.equal(textParity(html, md.replace('Three.', '')).length, 1);
});

test('guide twin keeps the body and lists sources with dates', () => {
  const md = guideMarkdown({
    id: 'g',
    body: 'Body text.',
    data: {
      title: 'T',
      description: 'D',
      audience: 'A',
      pub_date: '2026-12-01',
      last_verified: '2026-12-01',
      jurisdiction: ['GB'],
      vendors: ['modal'],
      sources: [{ url: 'https://example.com/a', verified: '2026-12-01' }],
    },
  });
  assert.ok(md.includes('Body text.'));
  assert.ok(md.includes('| https://example.com/a | 2026-12-01 |'));
  assert.ok(md.includes('Jurisdiction: United Kingdom'));
});

test('llms.txt lists every twin before the Optional section', () => {
  const out = llmsTxt('# s\n\n## Data\n\n- x\n\n## Optional\n\n- About\n', {
    vendors: vendors.map((v) => ({ slug: v.slug, name: v.name })),
    guides: [{ id: 'g', title: 'G' }],
  });
  for (const v of vendors)
    assert.ok(out.includes(`/vendors/${v.slug}.md)`), v.slug);
  assert.ok(out.indexOf('## Markdown versions') < out.indexOf('## Optional'));
  assert.ok(out.includes('/methodology.md') && out.includes('/guides/g.md'));
});
