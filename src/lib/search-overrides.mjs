// Hand-written search titles and meta descriptions for pages whose generated
// ones don't match the queries they rank for (data/search-overrides.yaml).
// BaseLayout applies them by path; everything else keeps titles.mjs output.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { parse } from 'yaml';

export const overridesSchema = z
  .array(
    z
      .object({
        path: z.string().regex(/^\/[a-z0-9/-]*\/$/),
        title: z.string().min(1).max(60),
        description: z.string().min(1).max(160),
        queries: z
          .array(z.string().min(1))
          .min(1)
          .describe('Search Console queries the rewrite answers'),
      })
      .strict(),
  )
  .superRefine((list, ctx) => {
    const seen = new Set();
    for (const [i, { path }] of list.entries()) {
      if (seen.has(path))
        ctx.addIssue({
          code: 'custom',
          path: [i, 'path'],
          message: 'listed twice',
        });
      seen.add(path);
    }
  });

/** @returns {z.infer<typeof overridesSchema>} */
export const loadSearchOverrides = () =>
  overridesSchema.parse(
    parse(
      readFileSync(join(process.cwd(), 'data/search-overrides.yaml'), 'utf8'),
    ) ?? [],
  );

/**
 * @template {{ path: string }} T
 * @param {T[]} overrides
 * @param {string} path
 * @returns {T | undefined}
 */
export const searchOverride = (overrides, path) =>
  overrides.find((o) => o.path === path);
