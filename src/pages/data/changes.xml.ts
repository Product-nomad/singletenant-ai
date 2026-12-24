// /data/changes.xml: RSS feed of the structured change log, newest 100 rows.
import { getCollection } from 'astro:content';
import { loadChanges } from '../../lib/change-log.mjs';
import { changesRss } from '../../lib/changes.mjs';
import { loadRetired } from '../../lib/retired.mjs';

export async function GET() {
  const names = new Map([
    ...loadRetired().map((r) => [r.slug, r.name] as [string, string]),
    ...(await getCollection('vendors')).map(
      (v) => [v.data.slug, v.data.name] as [string, string],
    ),
  ]);
  return new Response(changesRss(loadChanges(), names), {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
