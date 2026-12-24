// Finds anything in a built page that the content security policy (public/_headers) would block.
/** @param {string} html */
export const cspProblems = (html) => {
  const page = html.replace(/<!--[\s\S]*?-->/g, '');
  const problems = [];
  for (const [, attrs, body] of page.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    // JSON-LD is data, not script, so the policy doesn't apply to it.
    if (/type="application\/ld\+json"/i.test(attrs)) continue;
    const src = /\bsrc="([^"]*)"/i.exec(attrs)?.[1];
    if (!src) problems.push(`inline script: ${body.trim().slice(0, 60)}`);
    else if (!isOwn(src)) problems.push(`outside script: ${src}`);
  }
  if (/<style\b/i.test(page)) problems.push('inline <style> block');
  if (/<[a-z][^>]*\son[a-z]+\s*=/i.test(page))
    problems.push('inline event handler');
  if (/\b(href|action)="javascript:/i.test(page))
    problems.push('javascript: link');
  for (const [tag] of page.matchAll(
    /<(img|iframe|video|audio|source|object|embed|form)\b[^>]*>/gi,
  )) {
    const url = /\b(?:src|data|action)="([^"]*)"/i.exec(tag)?.[1];
    if (/^<(iframe|video|audio|object|embed)/i.test(tag))
      problems.push(`not allowed: ${tag.slice(0, 80)}`);
    else if (url && !isOwn(url)) problems.push(`outside address: ${url}`);
  }
  for (const [tag] of page.matchAll(/<link\b[^>]*>/gi)) {
    if (!/rel="(stylesheet|preload|icon|modulepreload|prefetch)"/i.test(tag))
      continue;
    const href = /\bhref="([^"]*)"/i.exec(tag)?.[1] ?? '';
    if (!isOwn(href)) problems.push(`outside file: ${href}`);
  }
  return problems;
};

const isOwn = (url) =>
  /^(\/(?!\/)|\.|#)/.test(url) || url.startsWith('https://singletenant.ai/');
