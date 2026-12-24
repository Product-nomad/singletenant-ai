// /jurisdictions.md: the jurisdictions page as markdown, from the same grouping (src/lib/jurisdictions.mjs).
import { getCollection } from 'astro:content';
import { groupByJurisdiction } from '../lib/jurisdictions.mjs';
import { jurisdictionsMarkdown } from '../lib/markdown.mjs';

export async function GET() {
  const vendors = (await getCollection('vendors')).map((v) => v.data);
  const articles = await getCollection('articles', ({ data }) => !data.draft);
  return new Response(
    jurisdictionsMarkdown(groupByJurisdiction(vendors, articles)),
    {
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    },
  );
}
