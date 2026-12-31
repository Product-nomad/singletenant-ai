// /dedicated-or-shared.md: the overview as markdown, from the same data (src/lib/shared-parts.mjs).
import {
  loadSharedParts,
  overview,
  overviewMarkdown,
} from '../lib/shared-parts.mjs';
import { getVendors } from '../lib/vendors';

export async function GET() {
  const names = new Map(
    (await getVendors()).map((v) => [v.data.slug, v.data.name]),
  );
  return new Response(
    overviewMarkdown(overview([...loadSharedParts().values()], names), names),
    { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } },
  );
}
