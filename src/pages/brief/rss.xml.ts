// RSS 2.0 feed for the weekly brief (spec 3.3). The XML is built by
// briefRss in src/lib/brief.mjs, which node --test covers.
import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { briefRss } from '../../lib/brief.mjs';

export const GET: APIRoute = async () =>
  new Response(
    briefRss(await getCollection('briefs'), 'https://singletenant.ai'),
    {
      headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    },
  );
