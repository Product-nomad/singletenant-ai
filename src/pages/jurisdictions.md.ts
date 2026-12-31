// /jurisdictions.md: the jurisdictions page as markdown, from the same grouping (src/lib/jurisdictions.mjs).

import { getArticles } from '../lib/articles';
import { groupByJurisdiction } from '../lib/jurisdictions.mjs';
import { jurisdictionsMarkdown } from '../lib/markdown.mjs';
import { getVendors } from '../lib/vendors';

export async function GET() {
  const vendors = (await getVendors()).map((v) => v.data);
  const articles = await getArticles();
  return new Response(
    jurisdictionsMarkdown(groupByJurisdiction(vendors, articles)),
    {
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    },
  );
}
