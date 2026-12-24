// GPU pricing sheet (data/pricing/<vendor>.yaml), the first slice of the
// pricing tracker (Simon, 19 Dec 2026). Each offer is stored exactly as the
// vendor publishes it (price per second, minute or hour, per instance of
// `gpus` GPUs) and cites one of the sheet's sources; src/lib/pricing.mjs
// derives the comparable per-GPU-hour figure. A sheet is dated as a whole:
// `checked` is the day every offer on it was read at its source.
import { z } from 'astro/zod';
import { isoDate } from './vendor.mjs';

export const DEPLOYMENTS = /** @type {const} */ ([
  'dedicated',
  'serverless',
  'spot',
  'reserved',
]);
export const UNITS = /** @type {const} */ (['second', 'minute', 'hour']);

const offerSchema = z
  .object({
    gpu: z.string().min(1),
    vram: z.string().min(1).optional(), // as published, e.g. "80 GB" or "80 GiB"
    deployment: z.enum(DEPLOYMENTS),
    gpus: z.number().int().positive().default(1),
    price: z.number().positive(),
    per: z.enum(UNITS),
    source: z.string().url(),
    note: z.string().max(160).optional(),
  })
  .strict();

export const pricingSheetSchema = z
  .object({
    vendor: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    checked: isoDate,
    currency: z.literal('USD'),
    sources: z
      .array(
        z.object({ url: z.string().url(), covers: z.string().min(1) }).strict(),
      )
      .min(1),
    notes: z.array(z.string().max(300)).default([]),
    offers: z.array(offerSchema).min(1),
  })
  .strict()
  .refine(
    (s) => s.offers.every((o) => s.sources.some((src) => src.url === o.source)),
    'every offer must cite one of the sheet sources',
  );
