// Late answers (Simon, 31 Dec 2026). An answer nobody has checked for LATE_DAYS isn't shown: it reads "Being re-checked", and
// is left out of every count, headline, filter and shortlist until it is checked. The rest of the site carries on.
//
// A late answer is taken out of the record here, once, before anything reads it, so whatever counts or compares answers sees
// "unknown" and can't use it by accident. `being_rechecked` says which gaps are ours, so they never read as the vendor's.
// Pure, and shared by the build, the browser and the edge Worker: the last two apply it again to the published file, so an
// answer that goes late between two builds is left out of a shortlist or an AI tool's reply on the day.

export const LATE_DAYS = 60;
export const WARN_DAYS = 14;
// Past this share of late answers the site stops publishing: the daily check itself is broken. 69 of our 255 answers (27%) share
// one check date, so a quarter can go late on one slow day. A third means weeks of missed checks.
export const LATE_LIMIT = 1 / 3;
export const RECHECKING = 'Being re-checked';
export const RECHECKING_NOTE = `${RECHECKING}: our last check is ${LATE_DAYS} days old or more.`;
export const LATE_NOTICE = `This site's daily update is overdue. Some answers and counts here may rest on checks more than ${LATE_DAYS} days old, so confirm them with the vendor.`;
/** For a reader, above a list of late answers. */
export const RECHECKING_WHY = `We last checked these answers ${LATE_DAYS} days ago or more, so they aren't shown until we have read their sources again. The wait is ours, not the vendor's.`;

const DAY_MS = 86_400_000;
const dayOf = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY_MS);
export const addDays = (iso, n) =>
  new Date((dayOf(iso) + n) * DAY_MS).toISOString().slice(0, 10);
export const ageOn = (iso, today) => dayOf(today) - dayOf(iso);
/** The first day an answer checked on `iso` counts as late. */
export const lateOn = (iso) => addDays(iso, LATE_DAYS);
export const isLate = (iso, today) => ageOn(iso, today) >= LATE_DAYS;

/** Each answer of a record and the day of its oldest check. @returns {Map<string, string>} */
export function answerDates(v) {
  const out = new Map();
  for (const s of v.sources ?? [])
    if (!out.has(s.field) || s.verified < out.get(s.field))
      out.set(s.field, s.verified);
  return out;
}

// "Sovereign for X" is worked out from these, so it can't outlast them.
export const SOVEREIGN_RESTS_ON = [
  'regions',
  'sovereignty.parent_jurisdiction',
  'sovereignty.data_residency_guarantee',
];

/** @returns {{ field: string, last_checked: string }[]} the record's late answers, oldest check first */
export function lateAnswers(v, today) {
  const dates = answerDates(v);
  const out = [];
  for (const [field, own] of dates) {
    const rests = field.startsWith('sovereign_for.')
      ? SOVEREIGN_RESTS_ON.map((f) => dates.get(f)).filter(Boolean)
      : [];
    const oldest = [own, ...rests].sort()[0];
    if (isLate(oldest, today)) out.push({ field, last_checked: oldest });
  }
  return out.sort(
    (a, b) =>
      a.last_checked.localeCompare(b.last_checked) ||
      a.field.localeCompare(b.field),
  );
}

/** Is this answer of ours being re-checked? `field` as in sources[]. */
export const isRechecking = (v, field) =>
  (v.being_rechecked ?? []).some((r) => r.field === field);
export const recheckedCerts = (v) =>
  (v.being_rechecked ?? [])
    .map((r) => r.field)
    .filter((f) => f.startsWith('compliance.'))
    .map((f) => f.slice('compliance.'.length));

const oldestCurrent = (v, gone) =>
  (v.sources ?? [])
    .filter((s) => !gone.has(s.field))
    .map((s) => s.verified)
    .sort()[0] ?? v.last_verified;

// Residency and parent company share one evidence link on a profile: keep one that supports what is left.
function sovereigntyWithout(s, sources, gone) {
  const RES = 'sovereignty.data_residency_guarantee';
  const PARENT = 'sovereignty.parent_jurisdiction';
  if (!gone.has(RES) && !gone.has(PARENT)) return s;
  const out = {
    ...s,
    ...(gone.has(RES) && { data_residency_guarantee: 'unknown' }),
    ...(gone.has(PARENT) && { parent_jurisdiction: 'unknown' }),
  };
  const left = (sources ?? []).filter(
    (x) => [RES, PARENT].includes(x.field) && !gone.has(x.field),
  );
  const link = left.find((x) => x.url === s.evidence_url) ?? left[0];
  delete out.evidence_url;
  delete out.verified;
  if (link) {
    out.evidence_url = link.url;
    out.verified = left
      .filter((x) => x.url === link.url)
      .map((x) => x.verified)
      .sort()[0];
  }
  return out;
}

const without = (v, late) => {
  const gone = new Set(late.map((l) => l.field));
  const list = (field) => (gone.has(field) ? [] : v[field]);
  return {
    gone,
    shared: {
      deployment_models: list('deployment_models'),
      regions: list('regions'),
      compliance: (v.compliance ?? []).filter(
        (c) => !gone.has(`compliance.${c.cert}`),
      ),
      sovereign_for: (v.sovereign_for ?? []).filter(
        (j) => !gone.has(`sovereign_for.${j}`),
      ),
      ...(gone.has('category') && { category: 'unknown' }),
      last_verified: oldestCurrent(v, gone),
      being_rechecked: late,
    },
  };
};

/** A vendor (src/schemas/vendor.mjs) as the site may show it on `today`. The input is never changed. */
export function withoutLate(v, today) {
  const late = lateAnswers(v, today);
  return late.length ? hide(v, late) : { ...v, being_rechecked: [] };
}

/**
 * Answers the readers couldn't settle in two tries about a week apart (data/unsettled.yaml; Simon, 2 Jan 2027) read "Not verified",
 * with the question to ask the vendor, until both readers agree. `rows`: [{ vendor, field }]. What rests on one goes with it.
 */
export function withoutUnsettled(v, rows) {
  const fields = rows.filter((r) => r.vendor === v.slug).map((r) => r.field);
  if (!fields.length) return v;
  const resting = SOVEREIGN_RESTS_ON.some((f) => fields.includes(f))
    ? (v.sovereign_for ?? []).map((j) => `sovereign_for.${j}`)
    : [];
  const gone = [...fields, ...resting];
  const { being_rechecked: _, ...out } = hide(
    v,
    gone.map((field) => ({ field })),
  );
  return {
    ...out,
    sources: (v.sources ?? []).filter((s) => !gone.includes(s.field)),
  };
}

function hide(v, late) {
  const { gone, shared } = without(v, late);
  const out = { ...v, ...shared };
  if (gone.has('pricing'))
    out.pricing = { model: 'unknown', public: 'unknown' };
  if (gone.has('isolation')) out.isolation = { level: 'unknown' };
  out.sovereignty = sovereigntyWithout(v.sovereignty, v.sources, gone);
  if (gone.has('tagline')) out.tagline = `${v.name}: summary being re-checked.`;
  if (gone.has('notes')) delete out.notes;
  if (gone.has('renamed')) delete out.renamed;
  return out;
}

const NO_EVIDENCE = { evidence_url: null, verified: null };

/** The same for a record of the published dataset (src/lib/dataset.mjs), for the browser and the Worker. */
export function recordWithoutLate(r, today) {
  const late = lateAnswers(r, today);
  if (!late.length) return r;
  const { gone, shared } = without(r, late);
  const out = { ...r, ...shared };
  if (gone.has('pricing'))
    out.pricing = { model: 'unknown', public: 'unknown', ...NO_EVIDENCE };
  if (gone.has('isolation'))
    out.isolation = { level: 'unknown', ...NO_EVIDENCE };
  if (gone.has('sovereignty.parent_jurisdiction')) {
    out.parent_jurisdiction = 'unknown';
    delete out.company;
  }
  if (gone.has('sovereignty.data_residency_guarantee'))
    out.data_residency = { level: 'unknown', ...NO_EVIDENCE };
  if (gone.has('renamed')) delete out.renamed;
  return out;
}
export const datasetWithoutLate = (dataset, today) => ({
  ...dataset,
  vendors: dataset.vendors.map((r) => recordWithoutLate(r, today)),
});

/** The day the first of these answers goes late, for data-late-from (src/scripts/late.ts). */
export const lateFrom = (v, ...fields) => {
  const dates = answerDates(v);
  const own = fields
    .flatMap((f) =>
      f.endsWith('.*')
        ? [...dates].filter(([k]) => k.startsWith(f.slice(0, -1)))
        : [[f, dates.get(f)]],
    )
    .filter(([f, d]) => d && !isRechecking(v, f))
    .map(([, d]) => d)
    .sort();
  return own[0] && lateOn(own[0]);
};

/**
 * Every answer we publish and how it stands on `today`. A price sheet is one answer: it is read and dated as a whole.
 * @param {{ vendors: any[], pricing?: any[], today: string }} data vendors and sheets as the files have them
 */
export function lateState({ vendors, pricing = [], today }) {
  const all = [
    ...vendors.flatMap((v) => {
      const late = new Map(
        lateAnswers(v, today).map((l) => [l.field, l.last_checked]),
      );
      return [...answerDates(v)].map(([field, d]) => ({
        vendor: v.slug,
        name: v.name,
        field,
        last_checked: late.get(field) ?? d,
      }));
    }),
    ...pricing.map((p) => ({
      vendor: p.vendor,
      name: vendors.find((v) => v.slug === p.vendor)?.name ?? p.vendor,
      field: 'price list',
      last_checked: p.checked,
    })),
  ].sort(
    (a, b) =>
      a.last_checked.localeCompare(b.last_checked) ||
      a.vendor.localeCompare(b.vendor),
  );
  const late = all.filter((a) => isLate(a.last_checked, today));
  const soon = all.filter(
    (a) =>
      !isLate(a.last_checked, today) &&
      ageOn(a.last_checked, today) >= LATE_DAYS - WARN_DAYS,
  );
  return {
    total: all.length,
    answers: all,
    late,
    soon,
    broken: all.length > 0 && late.length / all.length > LATE_LIMIT,
    limit: Math.floor(all.length * LATE_LIMIT),
  };
}
