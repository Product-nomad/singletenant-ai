// /llms.txt: src/llms-base.txt plus the generated list of markdown twins (src/lib/markdown.mjs llmsTxt).

import { getCollection } from 'astro:content';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { llmsTxt } from '../lib/markdown.mjs';
import { getVendors } from '../lib/vendors';

export async function GET() {
  const base = readFileSync(join(process.cwd(), 'src/llms-base.txt'), 'utf8');
  const vendors = (await getVendors()).map((v) => v.data);
  const guides = (
    await getCollection('guides', ({ data }) => data.status === 'published')
  )
    .sort((a, b) => a.data.order - b.data.order)
    .map((g) => ({ id: g.id, title: g.data.title }));
  return new Response(llmsTxt(base, { vendors, guides }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
