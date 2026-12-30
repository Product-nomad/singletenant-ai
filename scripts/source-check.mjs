// npm run source-check -- <base-ref>
// For every vendor YAML changed since <base-ref> (default origin/main), fail if
// a field changed without a new or re-dated source for it. Used by CI on PRs.
import { execFileSync } from 'node:child_process';
import { parse } from 'yaml';
import { unsourcedChanges } from '../src/lib/source-check.mjs';
import {
  addedUrls,
  aiGeneratedNotice,
  isAiGeneratedHost,
} from '../src/lib/source-kind.mjs';

const baseRef = process.argv[2] || 'origin/main';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });

const changed = git(
  'diff',
  '--name-only',
  `${baseRef}...HEAD`,
  '--',
  'src/content/vendors/',
)
  .split('\n')
  .filter((p) => p.endsWith('.yaml'));

const show = (ref, path) => {
  try {
    return parse(git('show', `${ref}:${path}`));
  } catch {
    return null;
  }
};

// Today in Europe/London (en-CA formats as YYYY-MM-DD), the site's date for checks.
const today = new Date().toLocaleDateString('en-CA', {
  timeZone: 'Europe/London',
});
let failed = 0;
for (const path of changed) {
  const head = show('HEAD', path);
  if (!head) continue; // vendor removed: covered by review, not by sourcing
  const base = show(git('merge-base', baseRef, 'HEAD').trim(), path);
  const findings = unsourcedChanges(base, head, today);
  if (findings.length) {
    failed++;
    console.error(
      `✗ ${path}: changed without a new or re-dated source: ${findings.join(', ')}`,
    );
  } else {
    console.log(`✓ ${path}`);
  }
}
console.log(`${changed.length} changed vendor file(s), ${failed} failing`);

// Every address this branch adds to the content is read: a page that says it is AI-generated can't be a source.
const urls = addedUrls(
  git(
    'diff',
    '--unified=0',
    `${baseRef}...HEAD`,
    '--',
    'src/content/',
    'data/shared-parts/',
  ),
).filter((u) => !u.startsWith('https://singletenant.ai'));
const plain = (html) =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ');
const readPage = async (url) => {
  if (isAiGeneratedHost(url)) return { url, notice: 'known AI-generated site' };
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(12_000),
      headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140' },
    });
    const text = plain(await res.text());
    return res.ok && text.trim().length > 200
      ? { url, notice: aiGeneratedNotice(text) }
      : { url, unread: `HTTP ${res.status}` };
  } catch (e) {
    return { url, unread: e.name };
  }
};
for (let i = 0; i < urls.length; i += 8)
  for (const r of await Promise.all(urls.slice(i, i + 8).map(readPage))) {
    if (r.notice) {
      failed++;
      console.error(
        `✗ ${r.url}: AI-generated, can't be a source (${r.notice})`,
      );
    } else if (r.unread)
      console.warn(
        `! ${r.url}: not read here (${r.unread}); check it with scripts/render-text.mjs`,
      );
  }
console.log(`${urls.length} new address(es) checked for AI-generated content`);
process.exit(failed ? 1 : 0);
