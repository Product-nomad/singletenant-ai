// Protected pages (Simon, 20 Dec 2026): the retrofit desk must source these, never merge, retire or redirect them.
// A page is protected if data/protected-pages.yaml lists it or the live homepage (nav included) links to it.
import { existsSync } from 'node:fs';

const CONTENT =
  /(?:https:\/\/singletenant\.ai)?(\/(?:blog|guides)\/[a-z0-9-]+\/)/g;

/** Article and guide paths an HTML page links to; the /blog/ and /guides/ hubs are not content. */
export function linkedContentPaths(html) {
  const out = new Set();
  for (const m of html.matchAll(/href="([^"]+)"/g))
    for (const c of m[1].matchAll(CONTENT))
      if (m[1].endsWith(c[1])) out.add(c[1]);
  return [...out].sort();
}

/** @param {{path: string}[]} explicit @param {string} homepageHtml */
export function protectedPages(explicit, homepageHtml) {
  return [
    ...new Set([
      ...explicit.map((p) => p.path),
      ...linkedContentPaths(homepageHtml),
    ]),
  ].sort();
}

/** /blog/x/ -> src/content/articles/x.md(x); /guides/x/ -> src/content/guides/x.md */
export function contentFile(path, root = '.') {
  const m = path.match(/^\/(blog|guides)\/([a-z0-9-]+)\/$/);
  if (!m) return null;
  const dir = m[1] === 'blog' ? 'articles' : 'guides';
  for (const ext of ['md', 'mdx']) {
    const f = `${root}/src/content/${dir}/${m[2]}.${ext}`.replace(/^\.\//, '');
    if (existsSync(f)) return f;
  }
  return `src/content/${dir}/${m[2]}.md`;
}
