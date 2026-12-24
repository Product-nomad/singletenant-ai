// node scripts/policy-hold.mjs   Sets the required "policy-hold" check on the latest commit of every open pull
// request. Run from main by .github/workflows/policy-hold.yml, on each push to a pull request and every half hour, so
// a hold ends by itself. No check means no merge, so a failed run holds.
import { HOLD_CHECK, holdState } from '../src/lib/policy-hold.mjs';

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

async function check(pr) {
  const sha = pr.head.sha;
  const now = new Date().toISOString();
  // Against main, whatever the pull request's base, so a stacked one can't hide a rule change.
  const { files } = await api(`compare/main...${sha}`);
  const { check_runs: all } = await api(
    `commits/${sha}/check-runs?check_name=${HOLD_CHECK}&filter=all&per_page=100`,
  );
  const runs = all.filter((r) => r.app.slug === 'github-actions');
  const seenAt = runs.map((r) => r.started_at).sort()[0] ?? now;
  const state = holdState({ files, openedAt: pr.created_at, seenAt, now });
  const conclusion = state.pass ? 'success' : 'action_required';
  console.log(`#${pr.number} ${sha.slice(0, 7)} ${conclusion}: ${state.title}`);
  const latest = runs.sort((a, b) => b.id - a.id)[0];
  if (latest?.conclusion === conclusion && latest.output.title === state.title)
    return;
  const run = {
    status: 'completed',
    conclusion,
    output: {
      title: state.title,
      summary:
        "Changes to the pages that set out the site's rules wait 48 hours in public. Nobody has to approve them. Pushing again restarts the clock. See https://singletenant.ai/editorial-policy/#how-made",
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
