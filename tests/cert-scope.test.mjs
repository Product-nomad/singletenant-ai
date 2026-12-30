// The certification article must say what the vendor data says (Simon, 24 Dec 2026), or the build stops.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ARTICLE,
  certFigureIssues,
  certScopeCounts,
} from '../src/lib/cert-scope.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const vendors = readVendors();
const text = readFileSync(ARTICLE, 'utf8');
const change = (slug, cert, over) =>
  vendors.map((v) =>
    v.slug !== slug
      ? v
      : {
          ...v,
          compliance: v.compliance.map((c) =>
            c.cert === cert ? { ...c, ...over } : c,
          ),
        },
  );

test('the published article matches the published data', () => {
  assert.deepEqual(certFigureIssues(text, vendors), []);
});

test('contracts are never counted as certifications', () => {
  const c = certScopeCounts([
    {
      slug: 'a',
      compliance: [
        { cert: 'HIPAA_BAA', scope: 'product' },
        { cert: 'GDPR_DPA', scope: 'product' },
        { cert: 'SOC3', scope: 'company' },
      ],
    },
  ]);
  assert.deepEqual([c.total, c.contracts, c.scopes.product], [1, 2, 0]);
});

test('a scope that changes in the data stops the build and says what to write', () => {
  const issues = certFigureIssues(
    text,
    change('modal', 'SOC2_TYPE2', { scope: 'product' }),
  );
  assert.ok(
    issues.some((i) => i.includes('4 name the product')),
    issues.join('\n'),
  );
  assert.ok(issues.some((i) => i.includes('| SOC 2 Type II | 15 | 3 |')));
  assert.ok(
    issues.some((i) =>
      i.includes('baseten, coreweave, huggingface-inference-endpoints, modal'),
    ),
  );
});

test('a removed certification or an added contract stops the build', () => {
  const less = vendors.map((v) =>
    v.slug === 'civo' ? { ...v, compliance: [] } : v,
  );
  assert.ok(certFigureIssues(text, less).length > 0);
  const more = vendors.map((v) =>
    v.slug === 'civo'
      ? {
          ...v,
          compliance: [
            ...v.compliance,
            { cert: 'HIPAA_BAA', scope: 'company' },
          ],
        }
      : v,
  );
  assert.ok(
    certFigureIssues(text, more).some((i) => i.includes('29 contracts')),
  );
});

test('a wrong figure anywhere in the text is caught', () => {
  for (const [a, b] of [
    ['24 cover the company', '25 cover the company'],
    ['| Unclear | 8 |', '| Unclear | 9 |'],
    ['| FedRAMP | 3 | 0 | 1 | 0 | 2 |', '| FedRAMP | 3 | 1 | 0 | 0 | 2 |'],
    ['Of 44 certifications', 'Of 62 certifications'],
    ['## How we counted', 'Only 3 of 62 name it.\n\n## How we counted'],
  ]) {
    assert.ok(text.includes(a), a);
    assert.ok(certFigureIssues(text.replace(a, b), vendors).length > 0, b);
  }
});

test('a vendor in both lists is linked once and in bold the other time; leaving it out is caught', () => {
  assert.deepEqual(certFigureIssues(text, vendors), []);
  assert.ok(text.includes('- **CoreWeave.** '));
  for (const wrong of ['- ', '- **Civo.** ', '- **Nobody.** '])
    assert.ok(
      certFigureIssues(text.replace('- **CoreWeave.** ', wrong), vendors)
        .length > 0,
      wrong,
    );
});
