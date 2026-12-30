// Pilot (Simon, 30 Dec 2026): which parts of a "single tenant" service only the customer uses, and which are shared.
// One file per vendor in data/shared-parts/, CoreWeave only for now. Kept out of the vendor schema, the dataset and the
// MCP tools until the pilot is judged. `checked` is the day every source in the file was read.
import { z } from 'astro/zod';
import { isMarketingPage } from '../lib/source-kind.mjs';
import { isoDate, sourceUrl } from './vendor.mjs';

export const PARTS = /** @type {const} */ ([
  'gpu',
  'host-server',
  'network',
  'storage',
  'control-plane',
  'logs',
  'prompt-caching',
  'staff-access',
]);
export const ANSWERS = /** @type {const} */ ([
  'dedicated',
  'shared',
  'customer-choice',
  'no-evidence',
]);

const partSchema = z
  .object({
    part: z.enum(PARTS),
    answer: z.enum(ANSWERS),
    applies_to: z.string().min(1).max(60), // the product the sources name
    summary: z.string().min(1).max(260),
    // `quote`: the page's own words. For no-evidence, the pages read that don't say.
    sources: z
      .array(
        z
          .object({
            url: sourceUrl.refine((u) => !isMarketingPage(u), {
              message: "a blog, news or sales page can't be the evidence",
            }),
            quote: z.string().min(1).max(160).optional(),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()
  .refine(
    (p) =>
      p.sources.every((s) =>
        p.answer === 'no-evidence' ? !s.quote : !!s.quote,
      ),
    'an answer needs a quote from every source; no-evidence takes none',
  );

export const sharedPartsSchema = z
  .object({
    vendor: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    checked: isoDate,
    parts: z.array(partSchema),
  })
  .strict()
  .refine(
    (d) => d.parts.map((p) => p.part).join() === PARTS.join(),
    'every part once, in the order of PARTS',
  );
