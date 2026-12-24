// npm run csp-check   After a build: fails if any page holds something the content security policy would block, or the
// security headers or security.txt are missing. See public/_headers.
import { readdirSync, readFileSync } from 'node:fs';
import { cspProblems } from '../src/lib/csp.mjs';

const pages = readdirSync('dist', { recursive: true }).filter((f) =>
  String(f).endsWith('.html'),
);
let failed = 0;
const fail = (msg) => {
  failed++;
  console.log(`✗ ${msg}`);
};
for (const f of pages)
  for (const p of cspProblems(readFileSync(`dist/${f}`, 'utf8')))
    fail(`${f}: ${p}`);

const headers = readFileSync('dist/_headers', 'utf8');
for (const h of ['Strict-Transport-Security', 'Content-Security-Policy'])
  if (!headers.includes(`${h}: `)) fail(`_headers has no ${h}`);

const txt = readFileSync('dist/.well-known/security.txt', 'utf8');
const expires = Date.parse(/^Expires: (.+)$/m.exec(txt)?.[1] ?? '');
if (!(expires > Date.now())) fail('security.txt has expired or has no Expires');

if (!pages.length) fail('no built pages');
console.log(`${pages.length} pages checked, ${failed} problem(s)`);
process.exit(failed ? 1 : 0);
