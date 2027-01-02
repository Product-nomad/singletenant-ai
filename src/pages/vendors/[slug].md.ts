// /vendors/<slug>.md: the profile as markdown for agents, from the same YAML (src/lib/markdown.mjs).
import type { APIRoute, GetStaticPaths } from 'astro';
import { blogStatementsOn } from '../../lib/blog-statements.mjs';
import { loadArchives, loadBlogStatements } from '../../lib/change-log.mjs';
import { vendorMarkdown } from '../../lib/markdown.mjs';
import { loadPricingSheets } from '../../lib/pricing.mjs';
import { loadSharedParts } from '../../lib/shared-parts.mjs';
import { unreadPages, vendorQuestions } from '../../lib/vendor-questions.mjs';
import { getVendors } from '../../lib/vendors';

export const getStaticPaths = (async () =>
  (await getVendors()).map((v) => ({
    params: { slug: v.data.slug },
    props: { data: v.data },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(
    vendorMarkdown(props.data, {
      sheet: loadPricingSheets().get(props.data.slug),
      archives: loadArchives(),
      sharedParts: loadSharedParts().get(props.data.slug),
      questions: vendorQuestions(props.data),
      unread: unreadPages(props.data.slug),
      onBlog: blogStatementsOn(loadBlogStatements(), props.data),
    }),
    { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } },
  );
