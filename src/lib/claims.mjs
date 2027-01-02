// The claim checker (/check-claim/; Simon, 28 Dec 2026): what a pasted vendor claim would prove, what it wouldn't, and
// what to ask for. Fixed rules and no AI: a line no rule plainly fits gets "We don't recognise this claim", never
// a guess. It runs in the reader's browser: the pasted text is never sent, stored or put in the address. What it says
// about a named vendor comes from the same rules as the shortlist, so the two can't disagree. It explains wording; it
// never says a vendor is wrong.

import { jurisdictionName } from '../schemas/jurisdictions.mjs';
import { companyWords } from './companies.mjs';
import { datasetWithoutLate, isRechecking, RECHECKING_NOTE } from './late.mjs';
import { questionId } from './open-questions.mjs';
import { buildShortlist, placesIn } from './shortlist.mjs';

const AICPA =
  'https://www.aicpa-cima.com/resources/landing/system-and-organization-controls-soc-suite-of-services';

// ---------- common wording about data ----------
const DATA = String.raw`(?:data(?!\s+(?:team|scien|engineer|analyst|cent))|prompts?|outputs?|inputs?|payloads?|content|requests?|completions?|responses?|conversations?|information(?!\s+about)|inference|workloads?)`;
const GEO =
  '(?:uk|eu|eea|us|usa|gb|europe|european union|united kingdom|great britain|britain|england|united states|france|germany|(?:the )?netherlands|switzerland|ireland|sweden|norway|finland|spain|italy|poland|austria|luxembourg|belgium|denmark|canada|australia|japan|singapore|india|london|frankfurt|paris|amsterdam|dublin|stockholm|zurich|european|british|german|french|swiss|dutch)';
const REGION =
  '(?:regions?|countr(?:y|ies)|jurisdictions?|geograph(?:y|ies)|locations?|borders?|boundar(?:y|ies)|zones?|data ?cent(?:er|re)s?)';
const PLACE = String.raw`(?:${GEO}\b(?:(?:,|\s+(?:or|and))\s+(?:the\s+)?${GEO}\b){0,4}(?:\s+${REGION}(?:\s+(?:that\s+)?you\s+(?:choose|pick|select|specify|want))?)?|(?:same|chosen|selected|specific|specified|customer-(?:chosen|selected|specified)|preferred|designated|single|home|local|own|your|that)\s+(?:\w+\s+)?${REGION}\b|${REGION}\s+(?:that\s+|which\s+)?(?:(?:you|customers?)(?:\s+(?:choose|pick|select|specify|want|prefer|set))?|of your)\b)`;
const HOLD =
  '(?:stay(?:s|ing)?|keep(?:s|ing)?|kept|remain(?:s|ing)?|stor(?:e|es|ed|ing)|resid(?:e|es|ing|ent)|host(?:s|ed|ing)?|process(?:es|ed|ing)?|h[eo]lds?|locat(?:e|es|ed)|liv(?:e|es)|pin(?:s|ned|ning)?|restrict(?:s|ed)?|confin(?:e|es|ed)|handled|runs?|sits?)';
const IN = String.raw`\b(?:in|within|inside|to)\s+(?:the\s+|an?\s+|our\s+)?(?:\w+\s+)?`;
const NOT = String.raw`(?:not|never|no|without|zero|nor|cannot|\w+n['’]t)`;
const LEAVE = '(?:leav(?:e|es|ing)|exit(?:s|ing)?|cross(?:es|ing)?)';
const TRAIN =
  '(?:train(?:s|ed|ing)?|fine-?tun(?:e|es|ed|ing)|improv(?:e|es|ing))';
const any = (...parts) =>
  new RegExp(parts.map((p) => `(?:${p})`).join('|'), 'gi');
const words = (...parts) => new RegExp(`^(?:${parts.join('|')})$`, 'i');

const RESIDENCY = any(
  String.raw`\b${DATA}\b.{0,50}\b${HOLD}\b.{0,30}${IN}${PLACE}`,
  String.raw`\b${HOLD}\b.{0,30}\b${DATA}\b.{0,40}${IN}${PLACE}`,
  String.raw`\b${DATA}\b.{0,40}\b${NOT}\b.{0,20}\b${LEAVE}\b.{0,20}\b${PLACE}`,
  String.raw`\b${NOT}\b.{0,30}\b${DATA}\b.{0,15}\b${LEAVE}\b.{0,20}\b${PLACE}`,
  String.raw`\b${NOT}\b.{0,30}\b(?:${HOLD}|transfer(?:red)?|sen[dt]|moved?)\b.{0,40}\b(?:outside|beyond)\s+(?:of\s+)?(?:the\s+|an?\s+|our\s+)?${PLACE}`,
  String.raw`\b(?:hosted|stored|processed|kept)\b.{0,15}${IN}${GEO}\b`,
  String.raw`\b(?:choose|select|pick|pin|control|decide|specify)\b.{0,30}\b(?:where|${REGION})\b.{0,30}\b(?:${DATA}|${HOLD})\b`,
  String.raw`\bdata[- ](?:residency|locali[sz]ation|locality)\b`,
  String.raw`\bin-(?:region|country)\b|\bregion(?:al)?[- ](?:pinning|pinned|locked)\b`,
  String.raw`\b${GEO}[- ](?:only|hosted|resident)\b|\b${GEO} data (?:storage|processing|hosting|boundary)\b`,
);
const TRAINING = any(
  String.raw`\b${DATA}\b.{0,40}\b${NOT}\b.{0,20}\bused?\b.{0,40}\b${TRAIN}\b(?:\s+(?:our |any |the |other )?(?:\w+ )?models?)?`,
  String.raw`\b${NOT}\b.{0,15}\bus(?:e|es|ed|ing)\b.{0,40}\b${DATA}\b.{0,30}\b${TRAIN}\b(?:\s+(?:our |any |the |other )?(?:\w+ )?models?)?`,
  String.raw`\b${NOT}\s+(?:\w+\s+){0,2}?train(?:s|ed|ing)?\s+(?:\w+\s+){0,4}?(?:on|with|using)\s+(?:(?:\w+['’]?s?\s+){0,2}?${DATA}|it|them|yours)\b`,
  String.raw`\b(?:opt(?:ed)?[- ]?out|excluded|exempt|kept out)\b.{0,25}\b(?:model )?training\b`,
  String.raw`\b${DATA}\b.{0,30}\bused (?:to|for)\b.{0,20}\b${TRAIN}\b(?:\s+(?:our |any |the |other )?(?:\w+ )?models?)?`,
  String.raw`\buses?\s+(?:your|customer|user)\s+(?:\w+\s+)?${DATA}\s+(?:to|for)\s+${TRAIN}\b(?:\s+(?:our |any |the |other )?(?:\w+ )?models?)?`,
);
// The words of a wide pattern that its answer covers. Anything else caught in between is listed as not checked.
const COVERS = {
  residency: words(
    DATA,
    GEO,
    'within',
    'inside',
    HOLD,
    LEAVE,
    REGION,
    NOT,
    'where',
    'in-region',
    'in-country',
    'choos(?:e|es|en|ing)',
    'chosen',
    'select(?:s|ed)?',
    'picks?',
    'controls?',
    'decides?',
    'specif(?:y|ies|ied|ic)',
    'same',
    'single',
    'home',
    'local',
    'own',
    'preferred',
    'designated',
    'customer-(?:chosen|selected|specified)',
    'outside',
    'beyond',
    'only',
    'transfer(?:red)?',
    'sen[dt]',
    'moved?',
    'pinning',
    'pinned',
    'locked',
    'boundary',
    'storage',
    'residency',
    'data-residency',
    'locality',
    'locali[sz]ation',
    `${GEO}-(?:only|hosted|resident)`,
  ),
  training: words(
    DATA,
    TRAIN,
    NOT,
    'us(?:e|es|ed|ing)',
    'models?',
    'ai',
    'opt(?:ed)?-?out',
    'opt(?:ed)?',
    'out',
    'excluded',
    'exempt',
    'kept',
    'foundation',
    'yours',
  ),
  retention: words(
    DATA,
    NOT,
    'tokens?',
    'zero[- ]?data',
    '(?:stor|retain|log|sav|keep)\\w*',
    'kept',
    'retention',
    'logging',
    '(?:zero|no)-\\w+',
  ),
  dedicated: words(
    'dedicated',
    'reserved',
    'isolated',
    'private',
    'exclusive',
    'own',
    'single-?tenan(?:t|cy)',
    'single',
    'tenan(?:t|cy)',
    'bare',
    'metal',
    'bare-metal',
    'gpus?',
    'hardware',
    'servers?',
    'nodes?',
    'instances?',
    'capacity',
    'compute',
    'infrastructure',
    'clusters?',
    'endpoints?',
    'deployments?',
    'environments?',
    'clouds?',
    'machines?',
    'vpcs?',
    'networks?',
    'networking',
    'inside',
    'account',
    'cent(?:er|re)s?',
    'on-?prem(?:ises)?',
  ),
  uptime: words(
    '9\\d(?:\\.\\d+)?%?',
    'uptime',
    'availability',
    'slas?',
    'guarantee[ds]?',
    'contractual',
  ),
  hedge: words(
    'align(?:s|ed)?',
    'designed',
    'meet',
    'comply',
    'working',
    'towards?',
    'progress',
    'roadmap',
    'underway',
    'undergoing',
    'currently',
    '[\\w-]+-(?:ready|eligible|friendly)',
    'ready',
    'eligible',
    'friendly',
    'assessment',
    'qualification',
  ),
};
// Words that claim nothing by themselves. Left out of the "not checked" list so that it stays readable.
const FILLER = words(
  "a|an|the|and|or|but|our|your|their|its|it|we|you|they|us|i|i'm|we're|we've|it's|this|that|these|those|is|are|was|were|am|be|been|being|has|have|had|do|does|will|can|may|with|for|of|in|on|at|to|by|from|as|via|into|all|any|each|every|both|also|so|when|which|who|while|than|then|more|most|very|ever|officially|inference",
  'certifi(?:ed|cates?|cations?)|complian(?:t|ce)|compl(?:y|ies)|audit(?:s|ed|ors?)?|attest(?:ed|ations?)|reports?|reporting|accredited|qualified|standards?|completed?|achieved|holds?|held|maintains?|passed|obtained|offers?|provides?|supports?|supported|features?|includes?|available|latest|new|current|types?|iec',
  "customers?|customer's|users?|services?|platforms?|company|products?|solutions?|vendor|data|cloud|models?|ai|workloads?|terms",
);

export const UNKNOWN = "We don't recognise this claim.";

export const TOPICS = [
  {
    id: 'soc2',
    title: 'SOC 2',
    re: /\bsoc\s*-?\s*2\b(?!\s*,?\s*type\s*(?!\s|1\b|2\b|i{1,2}\b))(?:[\s,(]*type\s*(?:1|2|i{1,2})\b)?/i,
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
    re: RESIDENCY,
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
    re: /(?:\b(zero|no)[- ](data[- ])?(retention|logging|logs)\b|\b(not|never|don['’]t|doesn['’]t)\s+(?:\w+\s+)?(stor(e|ed|ing)|retain(ed)?|keep|kept|log(ged)?|sav(e|ed))\b.{0,40}\b(data|prompts?|outputs?|inputs?|requests?|responses?|payloads?|tokens?)\b|\b(data|prompts?|outputs?|inputs?|requests?|payloads?)\b.{0,40}\b(not|never|isn['’]t|aren['’]t)\s+(stored|retained|kept|logged|saved)\b)(?!.{0,40}\b(outside|beyond)\b)/i,
    proves: 'That the vendor says it doesn’t keep your prompts and outputs.',
    not: 'Whether that is the default or a setting, and whether it covers logs, abuse checks, caches and backups.',
    ask: 'Ask for the contract term, the exceptions and the endpoints it covers.',
  },
  {
    id: 'training',
    title: 'Training on your data',
    re: TRAINING,
    proves:
      'What the vendor says about using your data to train or improve models.',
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

const NEGATIVE =
  /\b(not|no longer|isn['’]t|aren['’]t|don['’]t|doesn['’]t|without|yet to|cannot|can['’]t)\b/i;
const LIMIT = 4000;
const NOTWORD = words(NOT);
const PROMISES = new Set(['retention', 'training']); // claims that are negative by nature

const sentences = (text) =>
  text
    .split(/(?<=[.!?;])\s+|\n+|\s*[•·]\s*/)
    .map((s) => s.trim())
    .filter((s) => /\p{L}{2}/u.test(s));

/** What our data shows for one vendor and one topic, or null when we don't record it. */
function record(dataset, v, topic, place, today, open) {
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
    const field = 'sovereignty.data_residency_guarantee';
    if (place) return from(ask({ data_region: place }), field);
    const d = v.data_residency;
    const finding = {
      contractual:
        'Its contract terms commit to keeping data in a chosen region.',
      stated:
        'Its own pages say data stays in a chosen region. We found no contract term.',
      unknown: isRechecking(v, field)
        ? RECHECKING_NOTE
        : 'No commitment to keep data in a chosen region found.',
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
            ? isRechecking(v, 'sovereignty.parent_jurisdiction')
              ? RECHECKING_NOTE
              : 'Parent company not confirmed.'
            : `${v.company ? companyWords(v.company) : `Parent company: ${jurisdictionName(p)}.`} That shows ownership, not whether the claim is true.`,
        evidence:
          s && p !== 'unknown'
            ? [{ source_url: s.url, checked: s.verified }]
            : [],
      },
      'sovereignty.parent_jurisdiction',
    );
  }
  return null;
}

// Lower-case "us" is a word, not a country. Same length, so positions still fit the pasted text.
const plain = (s) => s.replace(/\bus\b/g, '__');
const spans = (re, s) =>
  [
    ...plain(s).matchAll(
      new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`),
    ),
  ].map((m) => [m.index, m.index + m[0].length]);
const matches = (re, s) => spans(re, s).length > 0;

/** The parts of a sentence that no answer covers, in the reader's own words. */
function unchecked(sentence, vendors) {
  const covered = vendors
    .flatMap((v) => [
      ...(ALIASES[v.slug] ? spans(ALIASES[v.slug], sentence) : []),
      ...spans(new RegExp(escaped(v.name), 'gi'), sentence),
    ])
    .map(([a, b]) => ({ a, b }));
  for (const t of TOPICS)
    for (const [a, b] of spans(t.re, sentence))
      covered.push({ a, b, only: COVERS[t.id], places: t.residency });
  const out = [];
  let run = null;
  let not = null; // where a "not" starts, so that "not X" is never listed as "X"
  const end = () => {
    if (run) out.push(sentence.slice(run[0], run[1]));
    run = null;
    not = null;
  };
  let last = 0;
  for (const m of sentence.matchAll(
    /[\p{L}\p{N}](?:[\p{L}\p{N}’'./%+:&-]*[\p{L}\p{N}%+])?/gu,
  )) {
    const [a, b] = [m.index, m.index + m[0].length];
    if (/[,;()–\u2014]| - /.test(sentence.slice(last, a))) end();
    last = b;
    const word = m[0].replace(/’/g, "'");
    const known = covered.some(
      (c) =>
        a < c.b &&
        b > c.a &&
        (!c.only || c.only.test(word) || (c.places && placesIn(m[0]).length)),
    );
    if (known) end();
    else if (!run && NOTWORD.test(word)) not ??= a;
    else if (!FILLER.test(word)) run = [run ? run[0] : (not ?? a), b];
  }
  end();
  return out;
}

/**
 * @param {string} text the pasted claim
 * @param {{ dataset: any, open: string[], today: string, vendor?: string }} context open: ids of today's open questions
 */
export function checkClaim(text, { dataset: published, open, today, vendor }) {
  const dataset = datasetWithoutLate(published, today);
  const pasted = String(text ?? '');
  const parts = sentences(pasted.slice(0, LIMIT));
  const vendors = vendor
    ? dataset.vendors.filter((v) => v.slug === vendor)
    : vendorsNamed(parts.join(' '), dataset.vendors);
  const read = new Set();
  const findings = [];
  for (const t of TOPICS) {
    const hits = parts.filter((s) => matches(t.re, s));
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
    if (t.residency && vendors.length) {
      const noCode = [
        ...new Set(
          hits.flatMap((h) =>
            [...plain(h).matchAll(new RegExp(`\\b${GEO}\\b`, 'gi'))].map(
              (m) => m[0],
            ),
          ),
        ),
      ].filter((x) => !placesIn(x).length);
      if (noCode.length)
        notes.push(
          `Our data doesn’t record ${noCode.join(', ')} separately, so this part isn’t checked for ${noCode.length > 1 ? 'those places' : 'that place'}.`,
        );
    }
    // A line can name several places: each gets its own answer.
    const places = t.residency
      ? [
          ...new Set(
            hits.flatMap((h) =>
              spans(t.re, h).flatMap(([a, b]) => placesIn(h.slice(a, b))),
            ),
          ),
        ]
      : [];
    findings.push({
      id: t.id,
      title: t.title,
      quotes: hits,
      proves: t.proves,
      not: t.not,
      ask: t.ask,
      source: t.source ?? null,
      notes,
      records: vendors
        .flatMap((v) =>
          (places.length ? places : [undefined]).map((place) => ({
            name: v.name,
            profile_url: v.profile_url,
            ...record(dataset, v, t, place, today, open),
          })),
        )
        .filter((x) => x.status),
      recorded: !!(t.cert || t.requirement || t.residency || t.parent),
    });
  }
  return {
    vendors: vendors.map((v) => v.name),
    findings,
    // Whole lines no rule fits, then the parts of the other lines that no answer above covers. Nothing is skipped
    // without saying so.
    unknown: parts.filter((s) => !read.has(s)),
    unchecked: [
      ...parts.filter((s) => read.has(s)).flatMap((s) => unchecked(s, vendors)),
      ...(pasted.length > LIMIT
        ? [`Everything after the first ${LIMIT} characters`]
        : []),
    ],
  };
}
