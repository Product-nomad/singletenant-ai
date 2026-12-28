// The claim checker (/check-claim/): real vendor sales lines get the right topics, everything else "don't recognise".
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkClaim, TOPICS, UNKNOWN } from '../src/lib/claims.mjs';
import { datasetRecords } from '../src/lib/dataset.mjs';
import { questionId } from '../src/lib/open-questions.mjs';
import { buildShortlist } from '../src/lib/shortlist.mjs';
import { readVendors } from '../src/lib/vendor-files.mjs';

const vendors = datasetRecords(
  readVendors('src/content/vendors').map((data) => ({ data })),
);
const context = {
  dataset: { version: 'v', vendors },
  open: [],
  today: '2026-12-28',
};
const check = (text, over = {}) => checkClaim(text, { ...context, ...over });
const topics = (r) => r.findings.map((f) => f.id).sort();

// Copied word for word from the vendors' own pages on 28 December 2026: [line, topics, parts not checked ('all': the whole line isn't recognised)].
const REAL = [
  ['Modal has completed a SOC 2 Type II audit.', ['soc2']],
  [
    'Modal supports HIPAA-compliant workloads on Enterprise plans via a Business Associate Agreement (BAA).',
    ['hipaa'],
  ],
  [
    'Dedicated Endpoints provide isolated, autoscaling deployments for supported models and compatible custom weights, with configurable capacity and inspectable serving recipes.',
    ['dedicated'],
  ],
  [
    'CoreWeave Kubernetes Service (CKS) offers node isolation, where every node is single-tenant.',
    ['dedicated'],
  ],
  [
    'CoreWeave AI Object Storage also features encryption in transit, and supports server-side encryption with customer-provided keys.',
    ['encryption'],
  ],
  ['The latest SOC 2 Type 2 report is now available.', ['soc2']],
  [
    'I am very pleased to announce that Together AI is officially ISO 27001:2022 certified!!!',
    ['iso27001'],
  ],
  [
    'ISO/IEC 27001 certification and SOC 2 Type 2 reporting give you third-party evidence for your own compliance reviews.',
    ['iso27001', 'soc2'],
  ],
  [
    'Data stored in Nscale platform services is encrypted at rest and in transit.',
    ['encryption'],
  ],
  [
    'Hugging Face does not store any customer data in terms of payloads or tokens that are passed to the Inference Endpoint.',
    ['retention'],
  ],
  [
    'The Hugging Face Hub, and Inference Endpoints, is SOC2 Type 2 certified.',
    ['soc2'],
  ],
  [
    'Hugging Face also offers GDPR data processing agreement through an Enterprise Hub subscription.',
    ['gdpr'],
  ],
  [
    'On EU sovereign models, your data stays in the EU.',
    ['residency', 'sovereign'],
  ],
  [
    'Your data is encrypted in transit and never stored persistently.',
    ['encryption', 'retention'],
  ],
  ['Your prompts are never used for training.', ['training']],
  [
    'ISO 27001, ISO 22301, SOC 1 and SOC 2 Type II certified facility',
    ['iso27001', 'soc2'],
    ['ISO 22301', 'SOC 1'],
  ],
  [
    'Autoscaling that absorbs launch spikes, a contractual 99.99% uptime SLA, and infrastructure operated for production workloads.',
    ['uptime'],
  ],
  [
    'The security of an isolated, SecNumCloud-qualified environment',
    ['secnumcloud'],
  ],
  [
    'Always-on instances for development, training, and long-running production workloads.',
    [],
    'all',
  ],
  ['Object storage tuned for AI training and inference', [], 'all'],
];
const NONSENSE = [
  'Our cloud tastes of strawberries.',
  'SOC 9 certified by the moon.',
  'ISO 99999 wombat assurance.',
  "Dedicated to our customers' success, privately and passionately.",
  'We train hard in the UK, and our data team never leaves the pub.',
];

test('20 real vendor lines get the right topics, and nothing is guessed', () => {
  assert.equal(REAL.length, 20);
  for (const [line, want, rest = []] of REAL) {
    const r = check(line);
    assert.deepEqual(topics(r), want, line);
    assert.deepEqual(r.unknown, rest === 'all' ? [line] : [], line);
    if (rest !== 'all')
      for (const part of rest) assert.ok(r.unchecked.includes(part), line);
  }
});

test('a claim with two parts gets an answer on both', () => {
  const line =
    'CoreWeave keeps your data in the EU region you choose and is ISO 27001 certified';
  const field = 'sovereignty.data_residency_guarantee';
  const r = check(line, { open: [questionId('coreweave', field)] });
  assert.deepEqual(topics(r), ['iso27001', 'residency']);
  assert.deepEqual([r.unknown, r.unchecked], [[], []]);
  const rec = (id) => r.findings.find((f) => f.id === id).records;
  // An ISO 27001 certificate is listed; what it covers isn't named.
  assert.match(rec('iso27001')[0].finding, /^contractual/i);
  assert.match(rec('iso27001')[0].evidence[0].source_url, /trust\.coreweave/);
  assert.equal(rec('residency').length, 1);
  assert.equal(rec('residency')[0].status, 'unconfirmed');
  assert.equal(rec('residency')[0].question, questionId('coreweave', field));
});

test('common wording for where data stays and for training is recognised', () => {
  for (const line of [
    'Your data never leaves the EU.',
    'All prompts and outputs are stored and processed in the UK.',
    'We store customer data only within Germany.',
    'Choose the region where your data is processed.',
    'We never store data outside the EU.',
    'EU-hosted inference.',
    'Supports region pinning.',
    'Data residency in the US.',
    'Your data stays in the region you select.',
    'Data stays in Germany or the UK.',
  ]) {
    const r = check(line);
    assert.deepEqual([topics(r), r.unchecked], [['residency'], []], line);
  }
  for (const line of [
    'We do not train on your data.',
    'We never use your prompts or outputs to train our models.',
    'Your data is not used to train or improve our models.',
    'No training on customer data, ever.',
    "We won't train AI models on your inputs.",
    'You can opt out of model training.',
    'We may use your data to improve our models.',
  ]) {
    const r = check(line);
    assert.deepEqual([topics(r), r.unchecked], [['training'], []], line);
  }
  for (const line of [
    "We don't train staff in the UK.",
    'Train and deploy models on your own data.',
    'We have data centres in the EU.',
    'Data you send to us is processed in seconds.',
    'Information about our office located in London.',
    'Keeps us safe in the data centre.',
  ])
    assert.deepEqual(topics(check(line)), [], line);
});

test('every place a line names is answered, or said to be missing from our data', () => {
  const r = check('Data stays in the EU or the US.', { vendor: 'coreweave' });
  assert.equal(r.findings[0].records.length, 2);
  const g = check('Data stays in Germany.', { vendor: 'coreweave' });
  assert.match(g.findings[0].notes.join(' '), /Germany.*isn’t checked/);
});

test('no part of a claim is skipped without saying so', () => {
  // An invented claim added anywhere to a real line must come back, word for word.
  for (const [line, want] of REAL.filter(([, , rest]) => rest !== 'all'))
    for (const [text, part] of [
      [
        `${line.replace(/[.!]+$/, '')}, plus wombat shielding`,
        'wombat shielding',
      ],
      [`Zorbium cooling, and ${line}`, 'Zorbium cooling'],
      [`${line} PCI DSS is included.`, 'PCI DSS is included'],
    ]) {
      const r = check(text);
      assert.ok(
        want.every((t) => topics(r).includes(t)),
        text,
      );
      assert.ok(
        [...r.unchecked, ...r.unknown].some((x) => x.includes(part)),
        `${text} => ${JSON.stringify([r.unchecked, r.unknown])}`,
      );
    }
  assert.deepEqual(check('SOC 2 certified but not quantum-safe').unchecked, [
    'not quantum-safe',
  ]);
  const long = check(`SOC 2 certified. ${'x'.repeat(5000)}`);
  assert.match(long.unchecked.join(' '), /after the first 4000/);
  const page = readFileSync('src/pages/check-claim.astro', 'utf8');
  assert.match(page, /Parts we didn't check/);
  assert.match(page, /r\.unchecked\.map/);
});

test('5 nonsense lines are not recognised', () => {
  assert.equal(NONSENSE.length, 5);
  for (const line of NONSENSE) {
    const r = check(line);
    assert.deepEqual(topics(r), [], line);
    assert.ok(r.unknown.includes(line), line);
  }
  assert.equal(UNKNOWN, "We don't recognise this claim.");
});

test('words that only look like a claim are not recognised', () => {
  for (const line of [
    'Type C5 screws are reserved for the hardware team.',
    'Our trained staff are encouraged to keep notes.',
    'Private jets, dedicated service.',
    'The modal window is stored in the browser.',
  ])
    assert.deepEqual(topics(check(line)), [], line);
});

test('what it says about a vendor is what vendors.json says, for every vendor and certificate', () => {
  const LINE = {
    SOC2_TYPE2: 'SOC 2 Type II',
    SOC3: 'SOC 3',
    ISO27001: 'ISO 27001',
    HIPAA_BAA: 'HIPAA',
    GDPR_DPA: 'GDPR',
    C5: 'BSI C5',
    SecNumCloud: 'SecNumCloud',
    FEDRAMP: 'FedRAMP',
  };
  for (const v of vendors)
    for (const [cert, line] of Object.entries(LINE)) {
      const c = v.compliance.find((x) => x.cert === cert);
      const open = [questionId(v.slug, `compliance.${cert}`)];
      const [f] = check(line, { vendor: v.slug, open }).findings;
      const [rec] = f.records;
      assert.equal(rec.name, v.name);
      const want = buildShortlist(
        context.dataset,
        { certifications: [cert] },
        context.today,
      ).vendors.find((x) => x.slug === v.slug).findings[0];
      assert.equal(rec.status, want.status, `${v.slug} ${cert}`);
      if (!c) assert.equal(rec.status, 'unconfirmed');
      if (c) {
        assert.match(rec.finding, new RegExp(`^${c.level}`, 'i'));
        assert.equal(rec.evidence[0].source_url, c.evidence_url);
      }
      assert.equal(rec.question, open[0]);
    }
});

test('a named vendor is found in the text; an unnamed one is not guessed', () => {
  assert.deepEqual(check('Modal is SOC 2 Type II audited.').vendors, ['Modal']);
  assert.deepEqual(check('We are SOC 2 audited.').vendors, []);
});

test('plans, aims and negatives are pointed out', () => {
  assert.ok(topics(check('We are aligned with ISO 27001.')).includes('hedge'));
  assert.ok(
    topics(check('SOC 2 Type II audit in progress.')).includes('hedge'),
  );
  assert.match(
    check('We are not SOC 2 certified.').findings[0].notes.join(' '),
    /rules out/,
  );
  assert.match(
    check('We are SOC 2 certified.').findings[0].notes.join(' '),
    /Type I or Type II/,
  );
});

test('long pasted text is quick, and no explanation accuses a vendor', () => {
  for (const s of [
    'data '.repeat(2000),
    'not '.repeat(2500),
    'dedicated a-'.repeat(900),
    'iso '.repeat(2500),
    'data stored in the region '.repeat(200),
    "we don't use your data to train ".repeat(150),
    'eu or uk or '.repeat(400),
  ]) {
    const start = performance.now();
    check(s);
    assert.ok(performance.now() - start < 1000, s.slice(0, 12));
  }
  for (const t of TOPICS)
    assert.doesNotMatch(
      `${t.proves} ${t.not} ${t.ask}`,
      /\b(lie|lying|refus|fail(s|ed)? to|mislead)/i,
    );
});

test('the page keeps pasted text in the browser', () => {
  const page = readFileSync('src/pages/check-claim.astro', 'utf8');
  assert.deepEqual(
    [...page.matchAll(/fetch\(([^)]*)\)/g)].map((m) => m[1]),
    ["'/data/vendors.json'"],
  );
  assert.doesNotMatch(
    page,
    /<form|localStorage|sessionStorage|document\.cookie|sendBeacon|XMLHttpRequest|history\.|location\.|innerHTML/,
  );
});
