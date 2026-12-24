// /vendors/<slug>.md: the profile as markdown for agents, from the same YAML (src/lib/markdown.mjs).
import { getCollection } from 'astro:content';
import type { APIRoute, GetStaticPaths } from 'astro';
import { loadArchives } from '../../lib/change-log.mjs';
import { vendorMarkdown } from '../../lib/markdown.mjs';
import { loadPricingSheets } from '../../lib/pricing.mjs';

export const getStaticPaths = (async () =>
  (await getCollection('vendors')).map((v) => ({
    params: { slug: v.data.slug },
    props: { data: v.data },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(
    vendorMarkdown(props.data, {
      sheet: loadPricingSheets().get(props.data.slug),
      archives: loadArchives(),
    }),
    { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } },
  );
