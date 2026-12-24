// Vendor YAML as the site sees it: parsed through the schema, so derived
// fields (last_verified) are filled in for scripts that run outside Astro.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { vendorSchema } from '../schemas/vendor.mjs';

export const VENDOR_DIR = 'src/content/vendors';

/** @returns {object[]} every vendor record, schema-parsed; throws on an invalid file */
export const readVendors = (dir = VENDOR_DIR) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.yaml'))
    .sort()
    .map((f) => {
      const res = vendorSchema.safeParse(
        parse(readFileSync(join(dir, f), 'utf8')),
      );
      if (!res.success)
        throw new Error(`${f}: ${res.error.issues[0]?.message ?? 'invalid'}`);
      return res.data;
    });
