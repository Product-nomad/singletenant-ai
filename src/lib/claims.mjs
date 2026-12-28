// The claim checker (/check-claim/; Simon, 28 Dec 2026): what a pasted vendor claim would prove, what it wouldn't, and
// what to ask for. Fixed rules and no AI: a line no rule plainly fits gets "We don't recognise this claim", never
// a guess. It runs in the reader's browser: the pasted text is never sent, stored or put in the address. What it says
// about a named vendor comes from the same rules as the shortlist, so the two can't disagree. It explains wording; it
// never says a vendor is wrong.
import { jurisdictionName } from '../schemas/jurisdictions.mjs';
import { questionId } from './open-questions.mjs';
import { buildShortlist, readRequirements } from './shortlist.mjs';

const AICPA =
  'https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services';

export const UNKNOWN = "We don't recognise this claim.";

export const TOPICS = [
  {
    id: 'soc2',
    title: 'SOC 2',
    re: /\bsoc\s*-?\s*2\b(?!\s*,?\s*type\s*(?!\s|1\b|2\b|i{1,2}\b))/i,
    cert: 'SOC2_TYPE2',
    proves:
      "If there is a report, an independent accountant examined the company's controls. Type II covers how they worked over a period. Type I covers one date.",
    not: 'Which product was examined, what exceptions the auditor found, or that you get your own hardware. It is a report, so “SOC 2 certified” tells you less than it seems to.',
    ask: 'Ask for the Type II report. Check that it names your product, the period it covers and the exceptions.',
    source: AICPA,
  },
  {
    id: 'soc3',
    title: 'SOC 3',
    re: /\bsoc\s*-?\s*3\b/i,
    cert: 'SOC3',
    proves:
      'An accountant examined the same kinds of controls as in a SOC 2, in a report anyone may read.',
    not: 'The detail. A SOC 3 leaves out much of what a SOC 2 report shows.',
    ask: 'Ask for the SOC 2 Type II report behind it.',
    source:
      'https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-3',
  },
  {
    id: 'iso27001',
    title: 'ISO 27001',
    re: /\biso\s*(\/?\s*iec)?\s*-?\s*27001\b(?!\s*,?\s*type\b)/i,
    cert: 'ISO27001',
    proves:
      'If there is a certificate, a certification body found that the company manages information security to the standard, within the scope written on the certificate.',
    not: 'That the product you are buying is inside that scope. ISO writes the standard but certifies nobody.',
    ask: 'Ask for the certificate, its scope statement and the name of the body that issued it.',
    source: 'https://www.iso.org/certification.html',
  },
  {
    id: 'hipaa',
    title: 'HIPAA',
    re: /\bhipaa\b|\bbusiness associate (agreement|addendum)s?\b/i,
    cert: 'HIPAA_BAA',
    proves:
      'On its own, very little. The US health department recognises no private “HIPAA certification”. A signed business associate agreement (BAA) is what binds the vendor.',
    not: 'That a BAA covers the exact service and features you will use.',
    ask: 'Ask for the BAA, the list of services it covers and the plan you need.',
    source:
      'https://www.hhs.gov/hipaa/for-professionals/faq/2003/are-we-required-to-certify-our-organizations-compliance-with-the-standards/index.html',
  },
  {
    id: 'gdpr',
    title: 'GDPR',
    re: /\bgdpr\b|\bdata processing (agreement|addendum)s?\b/i,
    cert: 'GDPR_DPA',
    proves:
      'That the vendor says it follows a law that already applies to it. A data processing agreement is the contract that law requires.',
    not: 'Where your data is kept, or which countries’ staff can reach it. No certificate takes away your own responsibility.',
    ask: 'Ask for the data processing agreement, the list of sub-processors and the terms for sending data abroad.',
    source: 'https://www.legislation.gov.uk/eur/2016/679/article/28',
  },
  {
    id: 'c5',
    title: 'BSI C5',
    re: /\bbsi c5\b|\bc5[- ](attest|type|report|compl|cert)\w*/i,
    cert: 'C5',
    proves:
      'An auditor reported on a cloud service against the German security office’s criteria.',
    not: 'That your product was in the audit. The German office tells customers to get the report, read it and do so again every year.',
    ask: 'Ask for the C5 report and the services it lists.',
    source:
      'https://www.bsi.bund.de/EN/Themen/Unternehmen-und-Organisationen/Informationen-und-Empfehlungen/Empfehlungen-nach-Angriffszielen/Cloud-Computing/Kriterienkatalog-C5/kriterienkatalog-c5_node.html',
  },
  {
    id: 'secnumcloud',
    title: 'SecNumCloud',
    re: /\bsecnumcloud\b/i,
    cert: 'SecNumCloud',
    proves:
      'The French cyber agency ANSSI qualified a cloud service, for the activities in its scope.',
    not: 'That other services from the same provider are qualified. A provider still “in progress” isn’t.',
    ask: 'Look for the exact service on ANSSI’s list.',
    source:
      'https://cyber.gouv.fr/secnumcloud-pour-les-fournisseurs-de-services-cloud',
  },
  {
    id: 'fedramp',
    title: 'FedRAMP',
    re: /\bfed\s*ramp\b/i,
    cert: 'FEDRAMP',
    proves:
      'A named cloud offering was assessed for use by US federal agencies.',
    not: 'That every feature or region is inside the assessed boundary.',
    ask: 'Look up the offering on the FedRAMP Marketplace and check that your service is listed.',
    source: 'https://marketplace.fedramp.gov/products',
  },
  {
    id: 'dedicated',
    title: 'Dedicated or private hosting',
    re: /\bsingle[- ]?tenan(t|cy)\b|\bbare[- ]metal\b|\b(dedicated|reserved|isolated|private|exclusive|your own)\s+(?:[\w-]+\s+){0,2}?(gpus?|hardware|servers?|nodes?|instances?|capacity|compute|infrastructure|clusters?|endpoints?|deployments?|environments?|clouds?|machines?|vpcs?|networks?|networking|tenan(t|cy))\b(?!\s+(teams?|support|engineers?|staff))|\bin(side)? your( own)? (vpc|cloud|cloud account|data ?cent(er|re)s?)\b|\bon[- ]prem(ises)?\b/i,
    requirement: { dedicated_hardware: true },
    proves:
      'That something is set apart for you. The word alone doesn’t say what: GPUs, whole servers, a network or only a share of capacity.',
    not: 'That nothing is shared. The network, control system, logs and support access often need asking about separately.',
    ask: 'Ask which hardware only you use, on which plan, and what is still shared.',
    source: '/editorial-policy/#what-qualifies',
  },
  {
    id: 'residency',
    title: 'Where data stays',
    re: /\bdata[- ]residency\b|\bin-region\b|\b(data|prompts?|outputs?|inference|payloads?|customer content)\b.{0,50}\b(stays?|kept|remains?|stored?|resides?|hosted|process(ed|ing)?|never leaves?|leaves?|within|only in|resident)\b.{0,40}\b(uk|eu|eea|us|usa|europe|european union|united kingdom|britain|united states|france|germany|the netherlands|netherlands|switzerland|same region|region (you|of your)|specific regions?|chosen region|customer-specified regions?|selected region|(uk|eu|us|european|national) borders?)\b|\b(hosted|stored|processed)\b.{0,20}\b(in|within)\b.{0,12}\b(uk|eu|eea|us|usa|europe|european union|united kingdom|britain|united states|france|germany|the netherlands|netherlands|switzerland|same region|region (you|of your)|specific regions?|chosen region|customer-specified regions?|selected region|(uk|eu|us|european|national) borders?)\b|\b(eu|uk|us)[- ]only\b|\b(eu|uk|us|european)[- ]hosted\b/i,
    residency: true,
    proves:
      'That some data is stored or processed in that place. A promise in the contract is stronger than a line on a web page.',
    not: 'Whether logs, backups and support access stay there too, or which country’s law can reach the company.',
    ask: 'Ask for the contract term, and whether it covers prompts, outputs, logs, backups and support staff.',
    source: '/methodology/#evidence-levels',
  },
  {
    id: 'sovereign',
    title: 'Sovereignty',
    re: /\b(data|digital|cloud|ai|eu|european|uk) sovereignty\b|\bsovereign (ai|cloud|eu|uk|inference|hosting|infrastructure|models?|region)\b|\bcloud act\b/i,
    parent: true,
    proves: 'Nothing fixed. There is no single agreed test for “sovereign”.',
    not: 'Who owns the vendor, and which country’s courts can order it to hand over data.',
    ask: 'Ask which company signs your contract, who its parent is and where both are registered.',
    source: '/blog/sovereignty-washing/',
  },
  {
    id: 'retention',
    title: 'No data kept',
    re: /\b(zero|no)[- ](data[- ])?(retention|logging|logs)\b|\b(not|never|don['’]t|doesn['’]t)\s+(?:\w+\s+)?(stor(e|ed|ing)|retain(ed)?|keep|kept|log(ged)?|sav(e|ed))\b.{0,40}\b(data|prompts?|outputs?|inputs?|requests?|responses?|payloads?|tokens?)\b|\b(data|prompts?|outputs?|inputs?|requests?|payloads?)\b.{0,40}\b(not|never|isn['’]t|aren['’]t)\s+(stored|retained|kept|logged|saved)\b/i,
    proves: 'That the vendor says it doesn’t keep your prompts and outputs.',
    not: 'Whether that is the default or a setting, and whether it covers logs, abuse checks, caches and backups.',
    ask: 'Ask for the contract term, the exceptions and the endpoints it covers.',
  },
  {
    id: 'training',
    title: 'No training on your data',
    re: /\b(not|never|don['’]t|doesn['’]t|won['’]t|without)\b.{0,50}\btrain(ed|ing)?\b.{0,40}|\bno training on (your|customer)\b/i,
    proves: 'What the vendor says it won’t use your data for.',
    not: 'That your data isn’t kept, or read by staff. Those are separate promises.',
    ask: 'Ask whether it is in the contract, and whether it covers feedback and fine-tuning data.',
  },
  {
    id: 'encryption',
    title: 'Encryption',
    re: /\bencrypt(s|ed|ion)?\b/i,
    proves: 'That data is scrambled when stored or sent, if both are named.',
    not: 'That the vendor can’t read it. A model normally has to work on readable text, so prompts are decrypted while it runs.',
    ask: 'Ask who holds the keys, and what is readable while the model runs.',
  },
  {
    id: 'uptime',
    title: 'Uptime',
    re: /\b9\d(\.\d+)?\s*%.{0,25}\b(uptime|availability|sla)\b|\b(uptime|availability|sla)\b.{0,25}\b9\d(\.\d+)?\s*%|\buptime (sla|guarantee)\b/i,
    proves: 'A target, or a promise if it is in the contract.',
    not: 'How the service has actually performed. An SLA usually pays a credit when missed; it doesn’t prevent an outage.',
    ask: 'Ask for the SLA, what it excludes, the credit and the past year’s record.',
  },
  {
    id: 'hedge',
    title: 'Careful wording',
    re: /\baligns? .{0,60}\bwith\b|\baligned (with|to)\b|\bdesigned to (meet|comply|support)\b|\bworking towards?\b|\b(certification|audit|assessment|attestation|compliance|soc 2|27001|hipaa|qualification)\b.{0,30}\b(in progress|on (the|our) roadmap|underway|undergoing)\b|\b(hipaa|gdpr|soc ?2|iso|compliance)[- ](ready|eligible|friendly)\b|\bcurrently undergoing\b/i,
    proves: 'An aim, a likeness or a plan.',
    not: 'That it has been done or checked. We don’t count wording like this as evidence.',
    ask: 'Ask what is finished today, and for the document that shows it.',
    source: '/methodology/#evidence-levels',
  },
  {
    id: 'vague',
    title: 'Words with no test',
    re: /\b(enterprise|bank|military|hospital)[- ](grade|level)\b|\b(fully|highly|completely|totally) (secure|compliant)\b/i,
    proves: 'Nothing that can be checked.',
    not: 'Any particular control, audit or contract term.',
    ask: 'Ask which standard or document it refers to.',
  },
];

// Short names people paste. A vendor without an entry is still found by its full name.
const ALIASES = {
  'aws-bedrock-provisioned': /\b(aws|amazon) bedrock\b|\bbedrock\b/i,
  'azure-openai-ptu': /\bazure\b/i,
  'databricks-model-serving': /\bdatabricks\b/i,
  exoscale: /\bexoscale\b/i,
  'fireworks-ai': /\bfireworks(\.ai| ai)?\b/i,
  'huggingface-inference-endpoints': /\bhugging ?face\b/i,
  infercom: /\binfercom\b/i,
  modal: /\bModal\b|\bmodal\.com\b/, // "modal" is a word, so the capital counts
  nscale: /\bnscale\b/i,
  'nvidia-nim': /\bnvidia nim\b|\bNIM\b/,
  ovhcloud: /\bovh(cloud)?\b/i,
  'together-ai': /\bTogether AI\b|\btogether\.ai\b/i,
  'vertex-ai-provisioned': /\bvertex( ai)?\b/i,
};
const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const vendorsNamed = (text, vendors) =>
  vendors.filter(
    (v) =>
      ALIASES[v.slug]?.test(text) ||
      new RegExp(`\\b${escaped(v.name)}(?!\\w)`, 'i').test(text),
  );

// Standards and laws we have no rule for. Naming one means part of the line isn't explained, so we say which.
const OTHER =
  /\bhitrust\b|\bpci([- ]dss)?\b|\bcsa star\b|\btisax\b|\bcyber essentials( plus)?\b|\bhds\b|\bnis ?2\b|\bccpa\b|\bferpa\b|\bitar\b|\birap\b|\bdora\b|\bfips( ?140(-\d)?)?\b|\bsoc\s*-?\s*(?![23]\b)\w+\b|\biso\s*(\/?\s*iec)?\s*-?\s*(?!27001\b)\d+\b/gi;

const NEGATIVE =
  /\b(not|no longer|isn['’]t|aren['’]t|don['’]t|doesn['’]t|without|yet to|cannot|can['’]t)\b/i;
const PROMISES = new Set(['retention', 'training']); // claims that are negative by nature

const sentences = (text) =>
  text
    .split(/(?<=[.!?;])\s+|\n+|\s*[•·]\s*/)
    .map((s) => s.trim())
    .filter((s) => /\p{L}{2}/u.test(s));

/** What our data shows for one vendor and one topic, or null when we don't record it. */
function record(dataset, v, topic, sentence, today, open) {
  const ask = (requirements) =>
    buildShortlist(dataset, requirements, today).vendors.find(
      (x) => x.slug === v.slug,
    ).findings[0];
  const from = (f, field) => {
    const id = questionId(v.slug, field);
    return {
      status: f.status,
      finding: f.finding,
      evidence: f.evidence.filter((e) => e.source_url),
      question: open.includes(id) ? id : null,
    };
  };
  if (topic.cert)
    return from(
      ask({ certifications: [topic.cert] }),
      `compliance.${topic.cert}`,
    );
  if (topic.requirement) return from(ask(topic.requirement), 'isolation');
  if (topic.residency) {
    const place = readRequirements(sentence).requirements.data_region;
    const field = 'sovereignty.data_residency_guarantee';
    if (place) return from(ask({ data_region: place }), field);
    const d = v.data_residency;
    const finding = {
      contractual:
        'Its contract terms commit to keeping data in a chosen region.',
      stated:
        'Its own pages say data stays in a chosen region. We found no contract term.',
      unknown: 'No commitment to keep data in a chosen region found.',
    }[d.level];
    return from(
      {
        status: d.level === 'unknown' ? 'unconfirmed' : 'met',
        finding,
        evidence: [{ source_url: d.evidence_url, checked: d.verified }],
      },
      field,
    );
  }
  if (topic.parent) {
    const p = v.parent_jurisdiction;
    const s = v.sources.find(
      (x) => x.field === 'sovereignty.parent_jurisdiction',
    );
    return from(
      {
        status: p === 'unknown' ? 'unconfirmed' : 'met',
        finding:
          p === 'unknown'
            ? 'Parent company not confirmed.'
            : `Parent company: ${jurisdictionName(p)}. That shows ownership, not whether the claim is true.`,
        evidence: s ? [{ source_url: s.url, checked: s.verified }] : [],
      },
      'sovereignty.parent_jurisdiction',
    );
  }
  return null;
}

/**
 * @param {string} text the pasted claim
 * @param {{ dataset: any, open: string[], today: string, vendor?: string }} context open: ids of today's open questions
 */
export function checkClaim(text, { dataset, open, today, vendor }) {
  const parts = sentences(String(text ?? '').slice(0, 4000));
  const vendors = vendor
    ? dataset.vendors.filter((v) => v.slug === vendor)
    : vendorsNamed(parts.join(' '), dataset.vendors);
  const read = new Set();
  const findings = [];
  for (const t of TOPICS) {
    const hits = parts.filter((s) => t.re.test(s));
    if (!hits.length) continue;
    for (const h of hits) read.add(h);
    const notes = [];
    if (
      t.id === 'soc2' &&
      !hits.some((h) => /\btype\s*(1|2|i{1,2})\b/i.test(h))
    )
      notes.push('The text doesn’t say Type I or Type II.');
    if (!PROMISES.has(t.id) && hits.some((h) => NEGATIVE.test(h)))
      notes.push(
        'This part contains a “not” or similar. Read exactly what it rules out.',
      );
    findings.push({
      id: t.id,
      title: t.title,
      quotes: hits.slice(0, 2),
      proves: t.proves,
      not: t.not,
      ask: t.ask,
      source: t.source ?? null,
      notes,
      records: vendors
        .map((v) => ({
          name: v.name,
          profile_url: v.profile_url,
          ...record(dataset, v, t, hits[0], today, open),
        }))
        .filter((x) => x.status),
      recorded: !!(t.cert || t.requirement || t.residency || t.parent),
    });
  }
  return {
    vendors: vendors.map((v) => v.name),
    findings,
    // What no rule fits, in the reader's own words. Better unanswered than guessed.
    unknown: [
      ...parts.filter((s) => !read.has(s)),
      ...new Set(
        [...read].flatMap((s) => [...s.matchAll(OTHER)].map((m) => m[0])),
      ),
    ],
  };
}
