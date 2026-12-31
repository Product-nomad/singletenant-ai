// Build gates on the published data (/methodology/#last-verified). Pure: the
// caller passes the parsed data and today's date (Europe/London). Returns one
// issue per problem; the build fails on any.
//   unsourced  a populated fact, or a price, with no source URL
//   future     a check or change date after today
//   late       more than a third of all answers are 60 days old or more (src/lib/late.mjs). Up to there a late answer is only
//              taken off its own page, and every other change still goes out.
//   unscoped   a certification with no scope, or an unclear scope with no quote (/methodology/#cert-scope)
import { CERT_SCOPES } from '../schemas/enums.mjs';
import { LATE_DAYS, lateState } from './late.mjs';

const DAY_MS = 86_400_000;
const day = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / DAY_MS);

const vendorFacts = (v) => [
  ...(v.sources ?? []).map((s) => ({
    field: s.field,
    url: s.url,
    verified: s.verified,
    block: false,
  })),
  ...(v.compliance ?? []).map((c) => ({
    field: `compliance.${c.cert}`,
    url: c.evidence_url,
    verified: c.verified,
    block: true,
  })),
  ...[
    [
      'pricing',
      v.pricing,
      (p) => p.model !== 'unknown' || p.public !== 'unknown',
    ],
    [
      'sovereignty',
      v.sovereignty,
      (s) =>
        (s.data_residency_guarantee ?? 'unknown') !== 'unknown' ||
        (s.parent_jurisdiction ?? 'unknown') !== 'unknown',
    ],
    ['isolation', v.isolation, (i) => i.level !== 'unknown'],
  ]
    .filter(([, b, populated]) => b && populated(b))
    .map(([field, b]) => ({
      field,
      url: b.evidence_url,
      verified: b.verified,
      block: true,
    })),
];

/**
 * @param {{ vendors: object[], pricing?: object[], dated?: {where: string, date: string}[], today: string, lateBefore?: number | null }} input
 *   lateBefore: how many answers were late before this change, when that is known
 * @returns {{ kind: 'unsourced'|'future'|'late'|'unscoped', where: string, detail: string }[]}
 */
export function dataGateIssues({
  vendors,
  pricing = [],
  dated = [],
  today,
  lateBefore = null,
}) {
  const issues = [];
  const add = (kind, where, detail) => issues.push({ kind, where, detail });
  const checkDate = (where, label, iso) => {
    if (!iso) return;
    if (day(iso) > day(today))
      add('future', where, `${label} is dated ${iso}, after today (${today})`);
  };

  for (const v of vendors) {
    for (const f of vendorFacts(v)) {
      if (!f.url) add('unsourced', v.slug, `${f.field} has no source URL`);
      if (!f.verified) add('unsourced', v.slug, `${f.field} has no check date`);
      // A fact block repeats its source's date (the schema checks they match), so date it once.
      if (
        !f.block ||
        !(v.sources ?? []).some(
          (s) => s.url === f.url && s.verified === f.verified,
        )
      )
        checkDate(v.slug, f.field, f.verified);
    }
  }
  for (const v of vendors)
    for (const c of v.compliance ?? []) {
      if (!CERT_SCOPES.includes(c.scope))
        add(
          'unscoped',
          v.slug,
          `compliance.${c.cert} has no scope (${CERT_SCOPES.join(', ')})`,
        );
      else if (c.scope === 'unclear' && !c.scope_note)
        add(
          'unscoped',
          v.slug,
          `compliance.${c.cert} has an unclear scope with no scope_note`,
        );
    }
  for (const sheet of pricing) {
    const where = `data/pricing/${sheet.vendor}.yaml`;
    checkDate(where, 'price sheet', sheet.checked);
    for (const o of sheet.offers ?? [])
      if (!o.source)
        add('unsourced', where, `${o.gpu} price has no source URL`);
  }
  for (const d of dated) {
    if (day(d.date.length === 7 ? `${d.date}-01` : d.date) > day(today))
      add('future', d.where, `dated ${d.date}, after today (${today})`);
  }
  // Past the limit nothing goes out except a change that brings the number down: that is the way back.
  const state = lateState({ vendors, pricing, today });
  if (state.broken && !(lateBefore !== null && state.late.length < lateBefore))
    add(
      'late',
      'the whole site',
      `${state.late.length} of ${state.total} answers were last checked ${LATE_DAYS} days ago or more (limit: ${state.limit}), oldest ${state.late[0].last_checked}. The daily check has stopped working: fix that, not the dates`,
    );
  return issues;
}
