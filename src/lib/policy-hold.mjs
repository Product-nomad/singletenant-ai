// The 48-hour hold on rule changes (/editorial-policy/#how-made). A pull request that changes a page setting out the
// site's rules can't merge until the wording it would publish has been public for 48 hours. A new commit restarts the
// clock unless every word of those pages is the same as before it (Simon, 1 Jan 2027).
// Pure logic; scripts/policy-hold.mjs talks to GitHub and .github/workflows/policy-hold.yml runs it from main.
export const HOLD_HOURS = 48;
export const HOLD_CHECK = 'policy-hold';

const HOUR_MS = 3_600_000;
// The rule pages, and the hold itself, so it can't be loosened without a hold.
const HELD =
  /^(src\/pages\/(editorial-policy|methodology|disclosure|corrections|privacy|terms)(\.|\/).*|src\/lib\/policy-hold\.mjs|scripts\/policy-hold\.mjs|\.github\/workflows\/policy-hold\.yml)$/;
// GitHub's compare API lists at most 300 files, so a longer list may be cut short.
const MAX_FILES = 300;

/** @param {{ filename: string, previous_filename?: string }[]} files */
export const heldFiles = (files) => [
  ...new Set(
    files
      .flatMap((f) => [f.filename, f.previous_filename])
      .filter((p) => p && HELD.test(p)),
  ),
];

// Words a page prints from elsewhere: the files it imports, except packages and the frame every page shares, and the
// titles and descriptions search engines show.
const TITLES = 'data/search-overrides.yaml';
const IMPORT = /\bfrom\s+['"](\.{1,2}\/[^'"]+)['"]/g;

/**
 * One string that is the same only if every word of these rule pages is the same.
 * @param {Map<string, string>} tree path -> blob sha of one commit
 * @param {string[]} held
 * @param {(sha: string) => Promise<string>} read
 */
export async function wording(tree, held, read) {
  const todo = [...held, TITLES];
  const seen = new Map();
  while (todo.length) {
    const path = todo.pop();
    if (seen.has(path)) continue;
    const sha = tree.get(path);
    seen.set(path, sha ?? 'absent');
    if (!sha || !path.startsWith('src/')) continue;
    for (const [, spec] of (await read(sha)).matchAll(IMPORT)) {
      const to = new URL(spec, `file:///${path}`).pathname.slice(1);
      if (!to.startsWith('src/layouts/')) todo.push(to);
    }
  }
  return JSON.stringify([...seen].sort());
}

/**
 * When the newest commit's wording went on show, unbroken since.
 * @param {{ words: string | null, seenAt: string | null }[]} chain newest first; words null: unreadable; seenAt null:
 *   never the latest commit when this check ran
 */
export function shownSince(chain) {
  const [head, ...older] = chain;
  let since = head.seenAt;
  for (const c of older) {
    if (!head.words || c.words !== head.words) break;
    since = c.seenAt ?? since;
  }
  return since;
}

/** Held pages whose live copy changed since the branch left main: merging would publish words nobody was shown. */
export const movedOnMain = (held, base, main, head) =>
  held.filter(
    (p) => main.get(p) !== base.get(p) && main.get(p) !== head.get(p),
  );

/**
 * @param {{ files: { filename: string, previous_filename?: string }[], openedAt: string, seenAt: string, now: string, moved?: string[] }} input
 *   seenAt: when this check first saw the wording of the pull request's current commit; moved: see movedOnMain
 * @returns {{ pass: boolean, title: string, until?: string }}
 */
export function holdState({ files, openedAt, seenAt, now, moved = [] }) {
  const held = heldFiles(files);
  const cut = files.length >= MAX_FILES;
  if (!held.length && !cut)
    return { pass: true, title: 'No rule pages changed; no hold' };
  if (moved.length)
    return {
      pass: false,
      title: `Held: ${moved.join(', ')} changed on the live site; combine with main first`,
    };
  const end =
    Math.max(Date.parse(openedAt), Date.parse(seenAt)) + HOLD_HOURS * HOUR_MS;
  // An unreadable date must hold, never release.
  if (Number.isNaN(end)) return { pass: false, title: 'Held: no valid date' };
  const until = new Date(end).toISOString();
  const what = held.length ? held.join(', ') : 'too many files to check';
  return Date.parse(now) >= end
    ? { pass: true, title: `48-hour hold ended ${until}`, until }
    : { pass: false, title: `Held until ${until}: ${what}`, until };
}
