// Which HTML pages have a markdown twin, and where it lives. No imports: the Worker (worker/index.mjs) bundles it.

/** HTML path of a page with a markdown twin -> the twin's path; null when the page has none. */
export const markdownPath = (pathname) => {
  const m = /^\/(vendors|guides)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/$/.exec(pathname);
  if (m) return `/${m[1]}/${m[2]}.md`;
  if (
    ['/methodology/', '/jurisdictions/', '/dedicated-or-shared/'].includes(
      pathname,
    )
  )
    return `${pathname.slice(0, -1)}.md`;
  return null;
};

/** Quality of a media type in an Accept header, by the most specific matching range (RFC 9110 12.5.1). */
export const acceptQuality = (accept, type) => {
  const [major] = type.split('/');
  let best = { specificity: -1, q: 0 };
  for (const part of String(accept ?? '')
    .slice(0, 2000)
    .split(',')) {
    const [range, ...params] = part.trim().toLowerCase().split(';');
    const r = range.trim();
    const specificity =
      r === type ? 2 : r === `${major}/*` ? 1 : r === '*/*' ? 0 : -1;
    if (specificity < 0 || specificity < best.specificity) continue;
    const qp = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const q = qp ? Number(qp.slice(2)) : 1;
    if (!Number.isFinite(q) || q < 0 || q > 1) continue;
    if (specificity > best.specificity) best = { specificity, q };
  }
  return best.q;
};

/** Markdown only when the client asks for it by name and ranks it above HTML; ties and wildcards get HTML. */
export const prefersMarkdown = (accept) => {
  const header = String(accept ?? '').toLowerCase();
  if (!header.includes('text/markdown')) return false;
  const md = acceptQuality(header, 'text/markdown');
  return md > 0 && md > acceptQuality(header, 'text/html');
};
