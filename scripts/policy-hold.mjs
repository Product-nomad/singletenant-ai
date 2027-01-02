// node scripts/policy-hold.mjs   Sets the required "policy-hold" check on the latest commit of every open pull
// request. Run from main by .github/workflows/policy-hold.yml, on each push to a pull request and every half hour, so
// a hold ends by itself. No check means no merge, so a failed run holds. With --dry it only prints.
import {
  HOLD_CHECK,
  heldFiles,
  holdState,
  movedOnMain,
  shownSince,
  wording,
} from '../src/lib/policy-hold.mjs';

const DRY = process.argv.includes('--dry');

const repo = process.env.GITHUB_REPOSITORY;
const api = async (path, method = 'GET', body = undefined) => {
  const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
    },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status}`);
  return res.json();
};

const tree = async (sha) => {
  const t = await api(`git/trees/${sha}?recursive=1`);
  if (t.truncated) throw new Error(`the file list of ${sha} is cut short`);
  return new Map(t.tree.map((f) => [f.path, f.sha]));
};
const read = async (sha) =>
  Buffer.from((await api(`git/blobs/${sha}`)).content, 'base64').toString();
const holds = async (sha) => {
  const { check_runs: all } = await api(
    `commits/${sha}/check-runs?check_name=${HOLD_CHECK}&filter=all&per_page=100`,
  );
  return all.filter((r) => r.app.slug === 'github-actions');
};
const firstSeen = (runs) => runs.map((r) => r.started_at).sort()[0] ?? null;

// The pull request's own commits, newest first: each one's first parent, as far as they aren't on main.
function ownCommits(head, commits) {
  const by = new Map(commits.map((c) => [c.sha, c]));
  const out = [];
  for (let c = by.get(head); c; c = by.get(c.parents[0]?.sha)) out.push(c.sha);
  return out;
}

async function check(pr) {
  const sha = pr.head.sha;
  const now = new Date().toISOString();
  // Against main, whatever the pull request's base, so a stacked one can't hide a rule change.
  const diff = await api(`compare/main...${sha}`);
  const { files } = diff;
  const runs = await holds(sha);
  let seenAt = firstSeen(runs) ?? now;
  let moved = [];
  const held = heldFiles(files);
  if (held.length) {
    const head = await tree(sha);
    moved = movedOnMain(
      held,
      await tree(diff.merge_base_commit.sha),
      await tree(diff.base_commit.sha),
      head,
    );
    const words = await wording(head, held, read);
    const chain = [{ words, seenAt }];
    for (const old of ownCommits(sha, diff.commits).slice(1)) {
      const was = await wording(await tree(old), held, read);
      if (was !== words) break;
      chain.push({ words: was, seenAt: firstSeen(await holds(old)) });
    }
    seenAt = shownSince(chain);
  }
  const state = holdState({
    files,
    openedAt: pr.created_at,
    seenAt,
    now,
    moved,
  });
  const conclusion = state.pass ? 'success' : 'action_required';
  console.log(`#${pr.number} ${sha.slice(0, 7)} ${conclusion}: ${state.title}`);
  if (DRY) return;
  const latest = runs.sort((a, b) => b.id - a.id)[0];
  if (latest?.conclusion === conclusion && latest.output.title === state.title)
    return;
  const run = {
    status: 'completed',
    conclusion,
    output: {
      title: state.title,
      summary:
        "Changes to the pages that set out the site's rules wait 48 hours in public. Nobody has to approve them. The clock restarts if a single word of them changes. See https://singletenant.ai/editorial-policy/#how-made",
    },
  };
  if (latest) await api(`check-runs/${latest.id}`, 'PATCH', run);
  else
    await api('check-runs', 'POST', {
      name: HOLD_CHECK,
      head_sha: sha,
      started_at: now,
      ...run,
    });
}

let failed = 0;
for (const pr of await api('pulls?state=open&per_page=100')) {
  try {
    await check(pr);
  } catch (e) {
    failed++;
    console.error(`#${pr.number}: ${e.message}`);
  }
}
process.exit(failed ? 1 : 0);
