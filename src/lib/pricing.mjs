// Loads and validates data/pricing/*.yaml at build time (schema:
// src/schemas/pricing.mjs). A malformed sheet fails the build.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { pricingSheetSchema } from '../schemas/pricing.mjs';

// From the working directory, as in changelog.mjs (Astro moves import.meta.url).
const dir = join(process.cwd(), 'data/pricing');

const SECONDS = { second: 3600, minute: 60, hour: 1 };

/** @param {{ price: number, per: 'second' | 'minute' | 'hour', gpus: number }} offer */
export const perGpuHour = (offer) =>
  Math.round(((offer.price * SECONDS[offer.per]) / offer.gpus) * 100) / 100;

// A rate as published: hourly prices read as money (two decimals); per-second and per-minute rates keep every digit
// the vendor publishes. Shared by the HTML sheet and the markdown twin.
/** @param {{ price: number, per: 'second' | 'minute' | 'hour', gpus: number }} offer */
export const publishedPrice = (offer) =>
  `$${offer.per === 'hour' ? offer.price.toFixed(2) : String(offer.price)} per ${
    offer.gpus > 1 ? `${offer.gpus}-GPU instance per ${offer.per}` : offer.per
  }`;

/** @returns {Map<string, import('zod').infer<typeof pricingSheetSchema>>} */
export function loadPricingSheets() {
  const sheets = new Map();
  for (const f of readdirSync(dir)
    .filter((n) => n.endsWith('.yaml'))
    .sort()) {
    const sheet = pricingSheetSchema.parse(
      parse(readFileSync(join(dir, f), 'utf8')),
    );
    if (`${sheet.vendor}.yaml` !== f)
      throw new Error(`${f}: vendor is ${sheet.vendor}`);
    sheets.set(sheet.vendor, sheet);
  }
  return sheets;
}
