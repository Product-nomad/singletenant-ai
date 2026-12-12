// The commit a build comes from, for /version.txt. Cloudflare Workers Builds sets WORKERS_CI_COMMIT_SHA; other builds
// ask git. Anything that isn't a full SHA becomes "unknown", so the autopilot never matches a partial value.
const FULL_SHA = /^[0-9a-f]{40}$/;

export function buildCommit(env, gitHead) {
  if (FULL_SHA.test(env.WORKERS_CI_COMMIT_SHA ?? ''))
    return env.WORKERS_CI_COMMIT_SHA;
  try {
    const head = String(gitHead()).trim();
    if (FULL_SHA.test(head)) return head;
  } catch {
    // no git in this build environment
  }
  return 'unknown';
}
