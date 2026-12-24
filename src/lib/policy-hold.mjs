// The 48-hour hold on rule changes (/editorial-policy/#how-made). A pull request that changes a page setting out the
// site's rules can't merge until its current commit has been public for 48 hours; pushing again restarts the clock.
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

/**
 * @param {{ files: { filename: string, previous_filename?: string }[], openedAt: string, seenAt: string, now: string }} input
 *   seenAt: when this check first saw the pull request's current commit
 * @returns {{ pass: boolean, title: string, until?: string }}
 */
export function holdState({ files, openedAt, seenAt, now }) {
  const held = heldFiles(files);
  const cut = files.length >= MAX_FILES;
  if (!held.length && !cut)
    return { pass: true, title: 'No rule pages changed; no hold' };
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
