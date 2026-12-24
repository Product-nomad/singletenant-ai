// /guides/<slug>.md: a published guide as markdown, from its source file (src/lib/markdown.mjs). Stubs get none.
import { getCollection } from 'astro:content';
import type { APIRoute, GetStaticPaths } from 'astro';
import { guideMarkdown } from '../../lib/markdown.mjs';

export const getStaticPaths = (async () =>
  (
    await getCollection('guides', ({ data }) => data.status === 'published')
  ).map((g) => ({
    params: { slug: g.id },
    props: { guide: g },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(guideMarkdown(props.guide), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
