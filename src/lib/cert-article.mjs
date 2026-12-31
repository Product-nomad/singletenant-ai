// The certification article gives counts worked out from the vendor data. scripts/cert-figures.mjs holds its text to the
// whole data; while one of those answers is being re-checked, the page shows the counts without it (src/lib/late.mjs).
import { ARTICLE, CONTRACTS, certScopeCounts } from './cert-scope.mjs';
import { CERT_LABELS } from './labels.mjs';
import { recheckedCerts } from './late.mjs';

export const CERT_ARTICLE = ARTICLE.split('/').at(-1).replace(/\.md$/, '');
const SCOPES = ['product', 'service', 'company', 'unclear'];
const ROWS = {
  'ISO 27001': 'ISO27001',
  'SOC 2 Type II': 'SOC2_TYPE2',
  'SOC 3': 'SOC3',
  'BSI C5': 'C5',
  FedRAMP: 'FEDRAMP',
  SecNumCloud: 'SecNumCloud',
};
const FIRST_TABLE = {
  'The product': 'product',
  'The service it is part of': 'service',
  'The company or platform': 'company',
  Unclear: 'unclear',
};
const isAre = (n) => (n === 1 ? 'is' : 'are');

/** @param {any[]} vendors as shown today */
const lateOnes = (vendors) =>
  vendors.flatMap((v) =>
    recheckedCerts(v).map((c) => ({ slug: v.slug, name: v.name, cert: c })),
  );

/** @param {string} description @param {any[]} vendors as shown today */
export function certDescription(description, vendors) {
  if (!lateOnes(vendors).length) return description;
  const c = certScopeCounts(vendors);
  return description.replace(
    /^Of \d+ (.*?), \d+ name (.*?)\. What the other \d+ name/,
    `Of ${c.total} $1, ${c.scopes.product} name $2. What the other ${c.total - c.scopes.product} name`,
  );
}

/**
 * The article's built HTML with today's counts, a vendor without a counted certificate left taken off the two lists, and a
 * line saying what is out. Unchanged when nothing is late.
 * @param {string} html @param {any[]} vendors as shown today
 */
export function certArticle(html, vendors) {
  const late = lateOnes(vendors);
  if (!late.length) return html;
  const c = certScopeCounts(vendors);
  const s = c.scopes;
  const cells = (tr) => [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)];
  const withCells = (tr, values) => {
    let i = 0;
    return tr.replace(/(<td[^>]*>)([\s\S]*?)(<\/td>)/g, (all, a, _b, z) => {
      const v = values[i++];
      return v === undefined ? all : `${a}${v}${z}`;
    });
  };
  let out = html.replace(/<tr>[\s\S]*?<\/tr>/g, (tr) => {
    const label = cells(tr)[0]?.[1]
      .replace(/<[^>]*>/g, '')
      .trim();
    if (FIRST_TABLE[label])
      return withCells(tr, [label, s[FIRST_TABLE[label]]]);
    const row = label === 'All' ? s : ROWS[label] && c.certs[ROWS[label]];
    if (label !== 'All' && !ROWS[label]) return tr;
    if (!row) return ''; // every certificate of this kind is being re-checked
    const counts = SCOPES.map((k) => row[k]);
    return withCells(tr, [label, counts.reduce((a, b) => a + b, 0), ...counts]);
  });
  out = out.replace(
    /Of the \d+ (certifications and audit reports[\s\S]*?), \d+ name the\s+product, \d+ name the service it is part of, \d+ cover the company and \d+ are\s+unclear\./,
    `Of the ${c.total} $1, ${s.product} name the product, ${s.service} name the service it is part of, ${s.company} cover the company and ${s.unclear} ${isAre(s.unclear)} unclear.`,
  );
  out = out.replace(
    /We left out \d+ contracts/,
    `We left out ${c.contracts} contracts`,
  );
  // The two lists name one vendor each per point, by a link or in bold.
  const drop = (heading, keep) => {
    const at = out.indexOf(`>${heading}</h2>`);
    if (at < 0) return;
    const end = out.indexOf('<h2', at + 1);
    const part = out.slice(at, end < 0 ? undefined : end);
    const next = part.replace(/<li>[\s\S]*?<\/li>/g, (li) => {
      const gone = late.find(
        (l) =>
          !keep.includes(l.slug) &&
          (li.includes(`/vendors/${l.slug}/`) ||
            li.includes(`<strong>${l.name}.</strong>`)),
      );
      return gone ? '' : li;
    });
    out = out.slice(0, at) + next + (end < 0 ? '' : out.slice(end));
  };
  drop('The ones that name the product', c.named);
  drop('Where the public page leaves it unclear', c.unclear);
  const names = late
    .filter((l) => !CONTRACTS.includes(l.cert))
    .map((l) => `${l.name} (${CERT_LABELS[l.cert]})`);
  const note = names.length
    ? `<p><strong>Being re-checked, so left out of the figures here:</strong> ${names.join(', ')}.</p>\n`
    : '';
  return note + out;
}
