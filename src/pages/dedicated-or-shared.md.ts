// /dedicated-or-shared.md: the overview as markdown, from the same data (src/lib/shared-parts.mjs).
import { getCollection } from 'astro:content';
import {
  loadSharedParts,
  overview,
  overviewMarkdown,
} from '../lib/shared-parts.mjs';

export async function GET() {
  const names = new Map(
    (await getCollection('vendors')).map((v) => [v.data.slug, v.data.name]),
  );
  return new Response(
    overviewMarkdown(overview([...loadSharedParts().values()], names), names),
    { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } },
  );
}
