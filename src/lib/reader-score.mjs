// How good the readers are, measured on real past cases whose right answer is settled (Simon, 2 Jan 2027). Kinds of mistake are
// counted apart and never added up into one score: saying too much misleads a buyer, missing a fact only leaves a gap.
// The cases, with the pages as they were, are kept in the private box repository (a third of them hidden from whoever writes prompts).
import { ISOLATION_LEVELS } from '../schemas/enums.mjs';
import { answerOf, isGap, vendorFacts } from './answers.mjs';
import { judge } from './verify-desk.mjs';

/** right | missed (said less than the pages do) | over (said more) | type (the wrong kind of answer, neither more nor less). */
export const KINDS = ['missed', 'over', 'type'];
const LADDER = ['contractual', 'stated']; // strongest first
const levelRank = (l) =>
  LADDER.includes(l) ? LADDER.length - LADDER.indexOf(l) : 0;

/** @param {string} field @param {string} truth @param {string} got @param {string[]} [accept] other answers that are as right */
export function grade(field, truth, got, accept = []) {
  if (got === truth || accept.includes(got)) return 'right';
  if (isGap(truth) && isGap(got)) return 'right';
  if (isGap(truth)) return 'over';
  if (isGap(got)) return 'missed';
  const by = (rank) =>
    rank(got) > rank(truth)
      ? 'over'
      : rank(got) < rank(truth)
        ? 'missed'
        : 'type';
  if (field === 'regions') {
    const want = new Set(truth.split(','));
    const have = new Set(got.split(','));
    if ([...have].some((c) => !want.has(c))) return 'over';
    return 'missed';
  }
  if (field.startsWith('compliance.'))
    return by((a) => levelRank(a.split('/')[0]));
  if (field === 'sovereignty.data_residency_guarantee') return by(levelRank);
  if (field === 'isolation') return by((a) => ISOLATION_LEVELS.indexOf(a));
  if (field === 'pricing') return by((a) => ['false', 'true'].indexOf(a));
  return 'type';
}

/** The day the first reader would be given: one answer of ours per case, or a gap to fill. */
export function planOf(cases, fileOf) {
  const pages = new Map();
  const pageFor = (url) => {
    if (!pages.has(url))
      pages.set(url, { n: pages.size + 1, url, text_file: fileOf(url) });
    return pages.get(url);
  };
  const units = cases
    .filter((c) => c.published !== null)
    .map((c) => ({
      key: c.id,
      kind: 'vendor',
      pages: c.urls.map(pageFor),
      claims: [
        {
          id: c.id,
          file: c.id,
          vendor: c.vendor,
          name: c.name,
          field: c.field,
          urls: c.urls,
          value: c.published,
        },
      ],
    }));
  const open = cases.filter((c) => c.published === null);
  const gaps = open.map((c) => ({
    id: c.id,
    vendor: c.vendor,
    field: c.field,
    urls: c.urls,
  }));
  // A gap is only ever asked about pages that are open for something else, so its pages come as a unit without a claim.
  for (const c of open)
    units.push({
      key: c.id,
      kind: 'vendor',
      pages: c.urls.map(pageFor),
      claims: [],
    });
  return { units, gaps, pages: [...pages.values()] };
}

const none = (field) =>
  field.startsWith('compliance.') ? 'absent' : 'unknown';

/** What the first reader's reply amounts to for each case, by the same rules as the daily check. */
export function firstAnswers(cases, plan, rows, pageOf) {
  const asked = plan.units.flatMap((u) => u.claims.map((c) => c.id));
  const results = rows.map((r) => ({
    ...r,
    id: /^g\d+$/.test(r?.id)
      ? plan.gaps[Number(r.id.slice(1)) - 1]?.id
      : asked[Number(r?.id) - 1],
  }));
  const report = judge(plan, results, pageOf);
  const ok = new Set(report.confirmed);
  const to = new Map([
    ...report.proposals.map((p) => [p.id, p.to]),
    ...report.found.map((g) => [g.id, g.answer]),
  ]);
  return new Map(
    cases.map((c) => [
      c.id,
      ok.has(c.id)
        ? answerOf(c.field, c.published)
        : (to.get(c.id) ?? none(c.field)),
    ]),
  );
}

/** @param {any[]} cases @param {Map<string, string>[]} runs one map of answers a run */
export function tally(cases, runs) {
  const count = (kind, list) =>
    runs.map(
      (answers) =>
        list.filter(
          (c) =>
            grade(
              c.field,
              c.truth,
              answers.get(c.id) ?? none(c.field),
              c.accept,
            ) === kind,
        ).length,
    );
  return {
    missed: {
      each: count('missed', cases),
      of: cases.filter((c) => !isGap(c.truth)).length,
    },
    over: { each: count('over', cases), of: cases.length },
    type: { each: count('type', cases), of: cases.length },
  };
}

/** Cases where both readers gave the same wrong answer in the same run: what no second look would catch. */
export const agreedWrong = (cases, first, second) => ({
  each: first.map(
    (a, i) =>
      cases.filter((c) => {
        const x = a.get(c.id);
        return (
          x === second[i]?.get(c.id) &&
          grade(c.field, c.truth, x ?? none(c.field), c.accept) !== 'right'
        );
      }).length,
  ),
  of: cases.length,
});

const sum = (l) => l.reduce((a, b) => a + b, 0);
export const mean = (l) => (l.length ? sum(l) / l.length : 0);

/** Does `next` say too much more often: in either reader, in what both agree on, or in the hidden cases alone? */
export function saysMore(live, next) {
  const over = (s) =>
    [s.first.over, s.second.over, s.agreed_over, s.hidden?.over].map((x) =>
      mean(x?.each ?? []),
    );
  const was = over(live);
  return over(next).some((x, i) => x > was[i] + 1e-9);
}

/** May the weekly release switch to `next`? Both are scored on the same cases. Never when it says too much more often, and only
 * when something got better. */
export function mayGoLive(live, next) {
  if (saysMore(live, next))
    return { ok: false, why: 'it says too much more often' };
  const rest = (s) =>
    sum([s.first, s.second].flatMap((r) => KINDS.map((k) => mean(r[k].each)))) +
    mean(s.agreed.each);
  return rest(next) < rest(live) - 1e-9
    ? { ok: true, why: 'fewer mistakes, and it says too much no more often' }
    : { ok: false, why: 'nothing got better' };
}

export const agreedOver = (cases, first, second) => ({
  each: first.map(
    (a, i) =>
      cases.filter((c) => {
        const x = a.get(c.id);
        return (
          x === second[i]?.get(c.id) &&
          grade(c.field, c.truth, x ?? none(c.field), c.accept) === 'over'
        );
      }).length,
  ),
  of: cases.length,
});

/** Everything in counts. Nothing here names a case, so it may be published. */
export function scorecard(cases, first, second) {
  const hidden = cases.filter((c) => c.hidden);
  const both = (list) =>
    Object.fromEntries(
      KINDS.map((k) => {
        const a = tally(list, first)[k];
        const b = tally(list, second)[k];
        return [
          k,
          { each: a.each.map((n, i) => n + (b.each[i] ?? 0)), of: a.of + b.of },
        ];
      }),
    );
  return {
    cases: cases.length,
    hidden_cases: hidden.length,
    runs: first.length,
    first: tally(cases, first),
    second: tally(cases, second),
    agreed: agreedWrong(cases, first, second),
    agreed_over: agreedOver(cases, first, second),
    ...(hidden.length && { hidden: both(hidden) }),
  };
}

/** Which kind of answer goes wrong most, over both readers: [{ field, kind, n }], worst first. Open cases only. */
export function causes(cases, runs) {
  const n = new Map();
  for (const c of cases.filter((x) => !x.hidden))
    for (const answers of runs) {
      const kind = grade(
        c.field,
        c.truth,
        answers.get(c.id) ?? none(c.field),
        c.accept,
      );
      if (kind === 'right') continue;
      const k = `${c.topic ?? c.field}\t${kind}`;
      n.set(k, (n.get(k) ?? 0) + 1);
    }
  return [...n]
    .map(([k, v]) => ({
      topic: k.split('\t')[0],
      kind: k.split('\t')[1],
      n: v,
    }))
    .sort((a, b) => b.n - a.n);
}

// ---------- every confirmed correction becomes a case (Simon, 2 Jan 2027) ----------
/** An old value as the change log prints it, in the form the readers are given; undefined when it is in our own words. */
export function loggedValue(field, old) {
  if (old === null || old === 'unknown' || old === false) return null;
  if (field.startsWith('compliance.')) {
    const level = /^(contractual|stated)\b/.exec(String(old))?.[1];
    const scope = /scope: (product|service|company|unclear)$/.exec(
      String(old),
    )?.[1];
    return level && scope ? { cert: field.slice(11), level, scope } : undefined;
  }
  if (field === 'regions') return Array.isArray(old) ? old : undefined;
  if (field === 'isolation')
    return typeof old === 'string' ? { level: old } : undefined;
  if (field === 'pricing')
    return typeof old?.public === 'boolean'
      ? { public: old.public }
      : undefined;
  if (/^sovereignty\./.test(field) || field === 'category')
    return typeof old === 'string' ? old : undefined;
  return undefined;
}

/**
 * New cases from the change log: every correction of an answer of ours that went live after `since`, newest first. Each one was
 * confirmed by both readers or by a vendor or reader's report before it went live. known: the cases we have.
 */
export function newCases(changes, vendors, known, since, looked = []) {
  const out = [];
  const seen = new Set();
  for (const c of changes) {
    const key = `${c.vendor}#${c.field}`;
    if (c.date < since || seen.has(key)) continue;
    seen.add(key); // only an answer's latest change is the truth
    const v = vendors.find((x) => x.slug === c.vendor);
    const published = loggedValue(c.field, c.old);
    if (c.cause !== 'record' || !v || published === undefined) continue;
    const truth = vendorFacts(v).get(c.field)?.answer;
    if (!truth || truth === (answerOf(c.field, published ?? undefined) ?? ''))
      continue;
    if (
      known.some(
        (k) =>
          k.vendor === c.vendor && k.field === c.field && k.truth === truth,
      )
    )
      continue;
    const cited = (v.sources ?? [])
      .filter((s) => s.field === c.field)
      .map((s) => s.url);
    const urls = cited.length
      ? cited
      : isGap(truth) && c.field.startsWith('compliance.')
        ? (looked.find(
            (l) => l.vendor === c.vendor && l.cert === c.field.slice(11),
          )?.where ?? [])
        : [];
    if (!urls.length) continue;
    out.push({
      id: `${c.vendor}:${c.field.split('.').at(-1)}:${c.date}`,
      kind: 'correction',
      vendor: c.vendor,
      name: v.name,
      field: c.field,
      truth,
      accept: [],
      published,
      urls: [...new Set(urls)],
      from: `change of ${c.date}`,
    });
  }
  return out;
}

/** Names a set, so scores on two different sets are never compared. */
export const setId = (cases) =>
  cases
    .map((c) => `${c.id}=${c.truth}`)
    .sort()
    .join(';');
