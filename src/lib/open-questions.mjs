// The open questions (/open-questions/; Simon, 28 Dec 2026): every fact our data can't confirm from a public source, as
// a question. Worked out from the vendor data at each build, never typed in, so a sourced answer in the data closes its
// question by itself. Pure: the page, the claim checker and the tests share it.
// An open question says what we haven't found, never that a vendor failed or refused to answer. Its clock starts the day
// we first recorded finding no public evidence (the change log, or data/no-evidence.yaml for a certificate we looked for),
// not the day the vendor was added: time we hadn't looked must not make a vendor look slow.
import { CERT_LABELS, CERT_SCOPE_LABELS } from './labels.mjs';
import { isRechecking } from './late.mjs';

export const NO_EVIDENCE = 'No public evidence found.';
const CONTRACTS = ['HIPAA_BAA', 'GDPR_DPA'];
// The four asked of every vendor. The others suit one country or repeat SOC 2, so their absence isn't a question.
export const ASKED_OF_ALL = ['SOC2_TYPE2', 'ISO27001', 'HIPAA_BAA', 'GDPR_DPA'];
const DOCUMENT = {
  SOC2_TYPE2: 'a SOC 2 Type II report',
  SOC3: 'a SOC 3 report',
  ISO27001: 'an ISO 27001 certificate',
  HIPAA_BAA: 'a HIPAA business associate agreement',
  GDPR_DPA: 'a GDPR data processing agreement',
  C5: 'a C5 report',
  SecNumCloud: 'a SecNumCloud qualification',
  FEDRAMP: 'a FedRAMP authorisation',
};
const askCert = (cert, name) =>
  `Is there ${DOCUMENT[cert]} that covers ${name}?`;
// The exact words for a buyer to send. They ask for a document or a contract term, not a yes.
const sendCert = (cert, name) =>
  cert === 'HIPAA_BAA'
    ? `Will you sign a HIPAA business associate agreement that covers ${name}? On which plan, and can we see the text before we buy?`
    : cert === 'GDPR_DPA'
      ? `Will you sign a GDPR data processing agreement that covers ${name}? Please send the text and your list of sub-processors.`
      : `Do you hold ${DOCUMENT[cert]} that covers ${name}? Please send it, with the part that says which services and sites are in scope.`;

// Data location leads: it is what most buyers have to settle first.
export const SECTIONS = [
  { id: 'data', title: 'Where data is kept, and under whose law' },
  { id: 'terms', title: 'Hardware and price' },
  { id: 'documents', title: 'Certificates and agreements' },
];

const none = (v) => v === null || v === undefined || v === 'unknown';
// Software a customer runs itself has no vendor region or residency to publish, so those aren't questions about it.
const customerRuns = (v) =>
  v.isolation?.level === 'on-premises' && !v.regions?.length;
const FACTS = {
  'sovereignty.data_residency_guarantee': {
    section: 'data',
    open: (v) => none(v.data_residency?.level) && !customerRuns(v),
    ask: (n) => `Will ${n} keep data in the region a customer chooses?`,
    send: (n) =>
      `Will you commit in the contract to store and process our prompts, outputs, model files, logs and backups for ${n} only in the region we choose? What, if anything, can leave it?`,
  },
  regions: {
    section: 'data',
    open: (v) => !v.regions?.length && !customerRuns(v),
    logged: (x) => none(x) || (Array.isArray(x) && !x.length),
    ask: (n) => `Which countries or regions does ${n} run in?`,
    send: (n) =>
      `In which countries can we run ${n}, and will you name ours in the contract?`,
  },
  'sovereignty.parent_jurisdiction': {
    section: 'data',
    open: (v) => none(v.parent_jurisdiction),
    ask: (n) => `Which country is the parent company of ${n} in?`,
    send: (n) =>
      `Which company would sign our contract for ${n}, and in which country is its ultimate parent registered?`,
  },
  isolation: {
    section: 'terms',
    open: (v) => none(v.isolation?.level),
    ask: (n) =>
      `Which hardware serves ${n}, and is any of it for one customer only?`,
    send: (n) =>
      `With ${n}, which of these would no other customer use: the GPUs, the physical servers, the network, the storage?`,
  },
  pricing: {
    section: 'terms',
    open: (v) => none(v.pricing?.public),
    logged: (x) => none(x) || none(x.public),
    ask: (n) => `What does ${n} cost?`,
    send: (n) =>
      `What is the full price of ${n} per hour at our size, including any minimum term, storage and network charges?`,
  },
};
const scopeUnclear = (x) => /scope: unclear$/.test(String(x));

export const questionId = (slug, field) =>
  `${slug}-${field.replace(/^(sovereignty|compliance)\./, '')}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
export const coverageId = (slug) => `${slug}-document-coverage`;

const addedOn = (vendor, changes) =>
  changes.find(
    (c) => c.vendor === vendor && c.field === null && c.type === 'added',
  )?.date;

/** The day the log first recorded the gap that is still open: back through the changes while each left it open. */
function recordedOn(vendor, field, unanswered, changes) {
  let since = null;
  for (const c of changes) {
    if (c.vendor !== vendor || c.field !== field) continue;
    if (!unanswered(c.new)) return since;
    since = c.date;
    if (!unanswered(c.old)) return since;
  }
  return addedOn(vendor, changes) ?? since;
}

const DAY = 86_400_000;
export const daysOpen = (since, today) =>
  Math.max(0, Math.round((Date.parse(today) - Date.parse(since)) / DAY));

/** Certificates and audit reports that don't name the product, and agreements whose coverage is unclear. */
const notNamed = (v) =>
  v.compliance.filter((c) =>
    CONTRACTS.includes(c.cert) ? c.scope === 'unclear' : c.scope !== 'product',
  );

/**
 * @param {any[]} vendors records as published in vendors.json
 * @param {any[]} changes rows as published in changes.json, newest first
 * @param {{ vendor: string, cert: string, looked: string, note?: string }[]} looked data/no-evidence.yaml: certificates looked for and not found
 */
export function openQuestions(vendors, changes, looked = []) {
  const out = [];
  for (const v of [...vendors].sort((a, b) =>
    a.name.localeCompare(b.name, 'en'),
  )) {
    const add = (id, field, section, question, note, since, send) => {
      if (!since) throw new Error(`no date for the open question ${id}`);
      out.push({
        id,
        vendor: v.slug,
        name: v.name,
        field,
        section,
        question,
        note,
        since,
        send,
      });
    };
    for (const [field, f] of Object.entries(FACTS))
      if (f.open(v) && !isRechecking(v, field))
        // late is our gap, not an open question
        add(
          questionId(v.slug, field),
          field,
          f.section,
          f.ask(v.name),
          NO_EVIDENCE,
          looked.find((l) => l.vendor === v.slug && l.field === field)
            ?.looked ?? recordedOn(v.slug, field, f.logged ?? none, changes),
          f.send(v.name),
        );
    const unnamed = notNamed(v);
    if (unnamed.length) {
      const fields = unnamed.map((c) => `compliance.${c.cert}`);
      // Since the oldest row that recorded what one of these covers.
      const dates = changes
        .filter(
          (c) =>
            c.vendor === v.slug &&
            fields.includes(c.field) &&
            /scope: /.test(String(c.new)),
        )
        .map((c) => c.date);
      add(
        coverageId(v.slug),
        'compliance',
        'documents',
        `Which of these documents cover ${v.name}?`,
        `No public evidence found that they name it: ${unnamed
          .map((c) => `${CERT_LABELS[c.cert]} (${CERT_SCOPE_LABELS[c.scope]})`)
          .join(', ')}. That doesn't mean it is left out.`,
        dates.sort()[0] ?? addedOn(v.slug, changes),
        `Is ${v.name} in scope of each of these: ${unnamed.map((c) => CERT_LABELS[c.cert]).join(', ')}? Please send the page of each that says so.`,
      );
    }
    for (const cert of ASKED_OF_ALL) {
      const field = `compliance.${cert}`;
      if (v.compliance.some((c) => c.cert === cert) || isRechecking(v, field))
        continue;
      const search = looked.find((l) => l.vendor === v.slug && l.cert === cert);
      const dropped = changes.find(
        (c) => c.vendor === v.slug && c.field === field && none(c.new),
      );
      add(
        questionId(v.slug, field),
        field,
        'documents',
        askCert(cert, v.name),
        search?.note ?? NO_EVIDENCE,
        search?.looked ?? dropped?.date ?? addedOn(v.slug, changes),
        sendCert(cert, v.name),
      );
    }
  }
  return out;
}

/** Questions answered since `from`, newest first: the change that closed each, for those still closed today. */
export function answeredQuestions(vendors, changes, from) {
  const seen = new Set();
  const out = [];
  for (const c of changes) {
    if (c.date < from) break;
    const key = `${c.vendor} ${c.field}`;
    const v = vendors.find((x) => x.slug === c.vendor);
    const cert = c.field?.startsWith('compliance.') && c.field.slice(11);
    const fact = FACTS[c.field];
    if (!v || seen.has(key) || !(fact || ASKED_OF_ALL.includes(cert))) continue;
    if (isRechecking(v, c.field)) continue;
    const stillOpen = cert
      ? !v.compliance.some((x) => x.cert === cert && x.scope !== 'unclear')
      : fact.open(v);
    const unanswered = cert
      ? (x) => none(x) || scopeUnclear(x)
      : (fact.logged ?? none);
    // A fact with no old value is a field we had only just started recording, not a question answered.
    if (fact && c.old === null) continue;
    if (stillOpen || !unanswered(c.old) || unanswered(c.new)) continue;
    seen.add(key);
    out.push({
      vendor: c.vendor,
      name: v.name,
      question: cert ? askCert(cert, v.name) : fact.ask(v.name),
      answered: c.date,
      cause: c.cause ?? null,
      source_url: c.source_url,
    });
  }
  return out;
}
