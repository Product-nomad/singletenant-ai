// The commit this build came from. The autopilot reads it (cache-busted) after a merge to confirm the new build is
// live before it smoke-tests the site. public/_headers marks it no-store.
import { execFileSync } from 'node:child_process';
import type { APIRoute } from 'astro';
import { buildCommit } from '../lib/build-version.mjs';

export const GET: APIRoute = () =>
  new Response(
    `${buildCommit(process.env, () => execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }))}\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
