// Parity between each HTML page and its markdown twin (scripts/md-parity.mjs runs it on dist/ after the build).
// A twin fails when a fact, its source URL or its check date that the HTML page shows is missing or different, or
// (for converted pages) when its text differs from the page's.
import { sourceFieldLabel } from './labels.mjs';
import { vendorFacts } from './markdown.mjs';

const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ENT = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  '#39': "'",
  apos: "'",
  nbsp: ' ',
};
/** Visible text of an HTML fragment, whitespace collapsed. */
export const htmlText = (html) =>
  html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]{0,2000}>/g, ' ')
    .replace(/&(#\d{1,7}|#x[0-9a-f]{1,6}|[a-z0-9]{1,8});/gi, (m, e) =>
      e[0] === '#'
        ? String.fromCodePoint(
            e[1] === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)),
          )
        : (ENT[e] ?? m),
    )
    .replace(/\s+/g, ' ')
    .trim();

/** Visible text of markdown: links reduced to their text, markup removed. */
export const markdownText = (md) =>
  md
    .replace(/<a id="[^"]*"><\/a>/g, ' ')
    .replace(/\[([^\]]*)\]\([^)\s]*\)/g, '$1')
    .replace(/^#{1,6} /gm, '')
    .replace(/^\s*(?:-|\d+\.) /gm, '')
    .replace(/\*\*|`|(?<=\s|^)_|_(?=\s|$|[.,;:])/g, '')
    .replace(/\\\|/g, '|')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Every vendor fact the profile shows, with its evidence, must be in both the page and the twin.
 * @param {any} vendor vendor data after the schema
 * @param {string} html built /vendors/<slug>/index.html
 * @param {string} md built /vendors/<slug>.md
 * @returns {string[]} problems
 */
export const vendorParity = (vendor, html, md) => {
  const problems = [];
  const page = htmlText(html);
  for (const f of vendorFacts(vendor)) {
    const row = `${f.label}: ${f.value}`;
    // The HTML cell: the label (perhaps with a parenthetical link such as "(levels)") followed by the value.
    if (
      // A tag boundary reads as a space, so "Stated , with" in the page text matches "Stated, with".
      !new RegExp(
        `${esc(f.label)}(?: \\([^)]{1,40}\\))? ${esc(f.value).replace(/,/g, ' ?,')}`,
      ).test(page)
    )
      problems.push(`HTML lacks ${row}`);
    const mdRow = md.split('\n').find((l) => l.startsWith(`| ${f.label} |`));
    if (!mdRow) problems.push(`twin lacks the ${f.label} row`);
    else {
      const cells = mdRow
        .split(/(?<!\\)\|/)
        .map((c) => c.trim().replace(/\\\|/g, '|'));
      if (cells[2] !== f.value)
        problems.push(
          `twin says ${f.label}: ${cells[2]}, HTML says ${f.value}`,
        );
      if (f.url && !mdRow.includes(`(${f.url})`))
        problems.push(`twin lacks the source for ${f.label}`);
      if (f.url && !html.includes(`href="${f.url.replace(/&/g, '&amp;')}"`))
        problems.push(`HTML lacks the source for ${f.label}`);
      if (f.verified && cells[4] !== f.verified)
        problems.push(
          `twin dates ${f.label} ${cells[4]}, data says ${f.verified}`,
        );
      if (f.verified && !html.includes(`datetime="${f.verified}"`))
        problems.push(`HTML lacks the ${f.verified} date for ${f.label}`);
    }
  }
  for (const s of vendor.sources) {
    const row = `| ${sourceFieldLabel(s.field)} | ${s.url} | ${s.verified} |`;
    if (!md.includes(row))
      problems.push(`twin lacks source ${s.field} ${s.url} (${s.verified})`);
    if (!html.includes(s.url.replace(/&/g, '&amp;')))
      problems.push(`HTML lacks source ${s.url}`);
  }
  if (!md.includes(`Last verified: ${vendor.last_verified} `))
    problems.push('twin lacks Last verified');
  if (!html.includes(`datetime="${vendor.last_verified}"`))
    problems.push('HTML lacks Last verified');
  return problems;
};

/**
 * A converted page's twin must carry the same text as the page's <main>.
 * @param {string} html built page
 * @param {string} md its twin
 */
export const textParity = (html, md) => {
  const main = html.slice(html.indexOf('<main>'), html.indexOf('</main>'));
  const rawA = htmlText(
    main.replace(/<p class="eyebrow[^"]*">[\s\S]*?<\/p>/, ''),
  );
  const rawB = markdownText(md.slice(0, md.lastIndexOf('\n---\n')));
  // Tags become spaces in htmlText, so "</strong>." reads " ."; compare without space before punctuation.
  const tight = (t) =>
    t.replace(/\s+([.,;:)!?'"’])/g, '$1').replace(/([("‘“])\s+/g, '$1');
  const a = tight(rawA);
  const b = tight(rawB);
  if (a === b) return [];
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return [
    `text differs at ${i}: HTML "${a.slice(i, i + 60)}" vs twin "${b.slice(i, i + 60)}"`,
  ];
};

/**
 * A guide twin carries the guide's sources with their dates, which the page also lists.
 * @param {{ data: { sources: { url: string, verified: string }[], last_verified: string } }} guide
 */
export const guideParity = (guide, html, md) => {
  const problems = [];
  for (const s of guide.data.sources) {
    if (!md.includes(`| ${s.url} | ${s.verified} |`))
      problems.push(`twin lacks source ${s.url}`);
    if (!html.includes(s.url.replace(/&/g, '&amp;')))
      problems.push(`HTML lacks source ${s.url}`);
  }
  if (!md.includes(`Last verified: ${guide.data.last_verified} `))
    problems.push('twin lacks Last verified');
  return problems;
};
