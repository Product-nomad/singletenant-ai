// What a page may be used to prove (Simon, 28 Dec 2026). No imports, so the schemas, scripts and tests share it.
// 1. A page that says its content is AI-generated proves nothing: it can't be a source for anything.
// 2. A home page, blog post, marketing article, press release or sales page can't be the evidence for a certificate or contract:
//    that has to be the vendor's terms, documentation, trust centre or security and compliance pages.

// Sites that say so on every page. Others are caught by their own notice (aiGeneratedNotice).
export const AI_GENERATED_HOSTS = ['perspectives.nvidia.com'];

const parsed = (url) => {
  try {
    return new URL(url);
  } catch {
    return null;
  }
};

export const isAiGeneratedHost = (url) => {
  const host = parsed(url)?.hostname;
  return (
    !!host &&
    AI_GENERATED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))
  );
};

const SUBJECT =
  '\\b(?:this|the|our|all|some)\\s+(?:web\\s?)?(?:site|page|article|post|content|answer|faq|guide|document|text|information)s?\\b';
const NOTICES = [
  new RegExp(
    `${SUBJECT}[^.\\n]{0,60}\\b(?:AI|artificial intelligence|machine)[- ](?:generated|written|authored|created|produced)\\b[^.\\n]{0,80}`,
    'i',
  ),
  new RegExp(
    `${SUBJECT}[^.\\n]{0,40}\\b(?:generated|written|created|produced|drafted|authored)\\s+(?:in part\\s+|partly\\s+|entirely\\s+)?(?:by|with|using)\\s+(?:the help of\\s+)?(?:generative\\s+)?(?:AI|artificial intelligence|a large language model)\\b[^.\\n]{0,80}`,
    'i',
  ),
];
/** The words in which a page says its content is AI-generated, or null. @param {string} text */
export function aiGeneratedNotice(text) {
  const t = String(text ?? '').replace(/[ \t\r\f\v\u00a0]+/g, ' ');
  for (const re of NOTICES) {
    const m = t.match(re);
    if (m) return m[0].trim();
  }
  return null;
}

const MARKETING =
  /^(blogs?|articles?|resources?|press|press-releases?|news|newsroom|customers?|case-studies|stories|solutions|use-cases?|campaigns?|webinars?|events?|landing|lp|enterprise|perspectives)$/;
// Documentation, trust centres and contracts on their own subdomain are never sales pages, whatever the path says
// (docs.databricks.com/aws/en/resources/...).
const REFERENCE =
  /^(docs?|trust|security|compliance|legal|developers?|support|help|learn|status|api)\./;
// A vendor's home page is a sales page (Simon, 30 Dec 2026): it sums up, and leaves the conditions to other pages.
const HOME = /^\/([a-z]{2}([-_][a-z]{2})?\/?)?(index\.html?|home\/?)?$/i;
// The contract itself, as a PDF, whatever folder it is stored in (Hugging Face keeps its data processing agreement under
// /landing/assets/). The file's own name must say what it is.
const CONTRACT_FILE = /(agreement|addendum|terms)[^/]*\.pdf$/i;
/** Blog posts, articles, press releases, home pages and sales pages. @param {string} url */
export const isMarketingPage = (url) => {
  const u = parsed(url);
  if (!u || REFERENCE.test(u.hostname) || CONTRACT_FILE.test(u.pathname))
    return false;
  return (
    HOME.test(u.pathname) ||
    /^(blog|news|press|perspectives|resources)\./.test(u.hostname) ||
    u.pathname
      .toLowerCase()
      .split('/')
      .some((s) => MARKETING.test(s))
  );
};

/** Addresses a diff adds that it doesn't also remove. @param {string} diff output of git diff --unified=0 */
export function addedUrls(diff) {
  const of = (sign) =>
    new Set(
      diff
        .split('\n')
        .filter((l) => l.startsWith(sign) && !l.startsWith(sign.repeat(3)))
        .flatMap((l) => l.match(/https?:\/\/[^\s)"'>\]}]+/g) ?? []),
    );
  const gone = of('-');
  return [...of('+')].filter((u) => !gone.has(u));
}
