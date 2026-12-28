// The certification article's figures (src/content/articles/what-ai-hosting-certifications-cover.md), recomputed from the
// vendor data at every build (Simon, 24 Dec 2026). The build stops if the text and the data disagree:
// scripts/cert-figures.mjs. Contracts (HIPAA BAA, GDPR DPA) are never counted as certifications.
import { CERT_SCOPES, CERTS } from '../schemas/enums.mjs';

export const CONTRACTS = ['HIPAA_BAA', 'GDPR_DPA'];
export const ARTICLE =
  'src/content/articles/what-ai-hosting-certifications-cover.md';

/** @param {any[]} vendors vendor data @returns {{ total: number, contracts: number, scopes: Record<string, number>, certs: Record<string, Record<string, number>>, named: string[], unclear: string[] }} */
export function certScopeCounts(vendors) {
  const all = vendors.flatMap((v) =>
    (v.compliance ?? []).map((c) => ({ ...c, vendor: v.slug })),
  );
  const certs = all.filter((c) => !CONTRACTS.includes(c.cert));
  const by = (list) =>
    Object.fromEntries(
      CERT_SCOPES.map((s) => [s, list.filter((c) => c.scope === s).length]),
    );
  const slugs = (scope) =>
    [
      ...new Set(certs.filter((c) => c.scope === scope).map((c) => c.vendor)),
    ].sort();
  return {
    total: certs.length,
    contracts: all.length - certs.length,
    scopes: by(certs),
    certs: Object.fromEntries(
      CERTS.filter((c) => certs.some((x) => x.cert === c)).map((c) => [
        c,
        by(certs.filter((x) => x.cert === c)),
      ]),
    ),
    named: slugs('product'),
    unclear: slugs('unclear'),
  };
}

const ROW_LABELS = {
  ISO27001: 'ISO 27001',
  SOC2_TYPE2: 'SOC 2 Type II',
  SOC3: 'SOC 3',
  C5: 'BSI C5',
  FEDRAMP: 'FedRAMP',
  SecNumCloud: 'SecNumCloud',
};
const plain = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
const cells = (line) =>
  plain(line)
    .split('|')
    .slice(1, -1)
    .map((c) => c.trim());

/**
 * What the article must say, and where it doesn't. Every "N of M" about certifications in the title, description and
 * text is checked too, so a figure repeated elsewhere can't go stale on its own.
 * @param {string} text the article @param {any[]} vendors
 * @returns {string[]} problems, each naming the text to use
 */
export function certFigureIssues(text, vendors) {
  const c = certScopeCounts(vendors);
  const s = c.scopes;
  const flat = plain(text).replace(/\s+/g, ' ');
  const issues = [];
  const need = (sentence) => {
    if (!flat.includes(sentence)) issues.push(`should say: "${sentence}"`);
  };
  need(
    `Of the ${c.total} certifications and audit reports in our data, ${s.product} name the product, ${s.service} name the service it is part of, ${s.company} cover the company and ${s.unclear} are unclear.`,
  );
  need(
    `We left out ${c.contracts} contracts (HIPAA business associate agreements and GDPR data processing agreements)`,
  );
  const lines = text.split('\n').filter((l) => /^\s*\|/.test(l));
  const rows = new Map(lines.map((l) => [cells(l)[0], cells(l)]));
  const row = (label, r) => {
    const want = [
      label,
      Object.values(r).reduce((a, b) => a + b, 0),
      ...CERT_SCOPES.map((k) => r[k]),
    ].map(String);
    const got = rows.get(label)?.slice(0, want.length);
    if (got?.join('|') !== want.join('|'))
      issues.push(`table row should be: | ${want.join(' | ')} |`);
  };
  for (const [cert, r] of Object.entries(c.certs)) row(ROW_LABELS[cert], r);
  row('All', s);
  for (const [scope, label] of Object.entries({
    product: 'The product',
    service: 'The service it is part of',
    company: 'The company or platform',
    unclear: 'Unclear',
  }))
    if (rows.get(label)?.[1] !== String(s[scope]))
      issues.push(`table row should start: | ${label} | ${s[scope]} |`);
  for (const [cert, label] of Object.entries(ROW_LABELS))
    if (!c.certs[cert] && rows.has(label))
      issues.push(`table row to remove: ${label}`);
  // The vendors the article discusses by name are the ones the data has.
  // Each profile is linked once per article, so a vendor in both lists is linked in one and in bold in the other.
  const linkedAs = new Map(
    [...text.matchAll(/\[([^\]]+)\]\(\/vendors\/([a-z0-9-]+)\/\)/g)].map(
      (m) => [m[1], m[2]],
    ),
  );
  const listed = (heading) => {
    const part = text.split(/^## /m).find((p) => p.startsWith(heading)) ?? '';
    return [
      ...new Set([
        ...[...part.matchAll(/\(\/vendors\/([a-z0-9-]+)\/\)/g)].map(
          (m) => m[1],
        ),
        ...[...part.matchAll(/^- \*\*([^*[\]]+)\.\*\*/gm)].map(
          (m) => linkedAs.get(m[1]) ?? `unlinked ${m[1]}`,
        ),
      ]),
    ].sort();
  };
  for (const [heading, want] of [
    ['The ones that name the product', c.named],
    ['Where the public page leaves it unclear', c.unclear],
  ])
    if (listed(heading).join() !== want.join())
      issues.push(
        `"${heading}" should name these vendors (each linked once in the article) and no others: ${want.join(', ') || 'none'}`,
      );
  const allowed = new Set(Object.values(s).map((n) => `${n} of ${c.total}`));
  const front = text.match(/^description: "(.*)"$/m)?.[1] ?? '';
  const lead = `Of ${c.total} certifications and audit reports we track, ${s.product} name the AI hosting product itself. What the other ${c.total - s.product} name`;
  if (!front.startsWith(lead))
    issues.push(`description should start: "${lead}"`);
  for (const m of flat.matchAll(/\b(\d+) (?:of|out of|in) (?:the )?(\d+)\b/g))
    if (!allowed.has(`${m[1]} of ${m[2]}`))
      issues.push(`"${m[0]}" isn't one of the figures in the data`);
  return issues;
}
