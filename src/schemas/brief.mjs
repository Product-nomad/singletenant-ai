// Weekly brief schema (spec 3.3): one Markdown file per ISO week at
// src/content/briefs/<yyyy-ww>.md, shared by the collection and node --test.
import { z } from 'astro/zod';
import { isWeek, weekRange } from '../lib/brief.mjs';
import { sourceUrl } from './vendor.mjs';

export const briefSchema = z
  .object({
    title: z.string().min(1),
    description: z.string().min(1).max(180),
    week: z.string().refine(isWeek, 'an ISO week written "yyyy-ww"'),
    pub_date: z.coerce.date(),
    sources: z
      .array(sourceUrl)
      .default([])
      .describe(
        'Primary sources beyond the changelog, such as a regulator notice',
      ),
  })
  .strict()
  .refine(
    (b) =>
      !isWeek(b.week) ||
      b.pub_date.toISOString().slice(0, 10) >= weekRange(b.week).start,
    { message: 'pub_date is before the week it reports', path: ['pub_date'] },
  );
