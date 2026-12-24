// Build gates on the published data (/methodology/#last-verified). Pure: the
// caller passes the parsed data and today's date (Europe/London). Returns one
// issue per problem; the build fails on any.
//   unsourced  a populated fact, or a price, with no source URL
//   future     a check or change date after today
//   overdue    a fact last checked more than lineDays ago
//   unscoped   a certification with no scope, or an unclear scope with no quote (/methodology/#cert-scope)
import { CERT_SCOPES } from '../schemas/enums.mjs';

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
 * @param {{ vendors: object[], pricing?: object[], dated?: {where: string, date: string}[], today: string, lineDays?: number }} input
 * @returns {{ kind: 'unsourced'|'future'|'overdue'|'unscoped', where: string, detail: string }[]}
 */
export function dataGateIssues({
  vendors,
  pricing = [],
  dated = [],
  today,
  lineDays = 60,
}) {
  const issues = [];
  const add = (kind, where, detail) => issues.push({ kind, where, detail });
  const checkDate = (where, label, iso) => {
    if (!iso) return;
    const age = day(today) - day(iso);
    if (age < 0)
      add('future', where, `${label} is dated ${iso}, after today (${today})`);
    else if (age > lineDays)
      add(
        'overdue',
        where,
        `${label} last checked ${iso}, ${age} days ago (line: ${lineDays})`,
      );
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
  return issues;
}
