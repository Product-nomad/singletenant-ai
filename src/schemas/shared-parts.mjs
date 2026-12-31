// Pilot (Simon, 30 Dec 2026): which parts of a "single tenant" product only the customer uses, and which are shared.
// One file per vendor in data/shared-parts/. Kept out of the vendor schema, the dataset and the MCP tools until the pilot
// is judged. `checked` is the day every source in the file was read.
// `product` is the vendor's managed dedicated inference, so vendors compare like with like. A vendor's other dedicated
// product can follow as `second_view`.
// Only evidence about the product counts as an answer: the page names it, or its own words cover every customer or all of
// the vendor's production systems. Anything else goes in `notes` and leaves the part an open question.
// scripts/shared-parts-check.mjs re-reads every source monthly and flags an answer whose source changed or went away.
// To clear a flag: read the pages again, fix the answer, and set the part's own `checked` to that day.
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
// What a buyer gets without asking for anything special.
export const ANSWERS = /** @type {const} */ ([
  'dedicated',
  'shared',
  'shared-kept-apart', // shared, with controls that separate customers: `kept_apart_by` names them
  'default-not-stated', // both kinds are documented, and no page says which one you get
  'staff-limited', // staff access only: `limit` is the limit the vendor states
  'prompts-not-kept', // logs only: prompts and outputs aren't stored by default, so there is nothing of theirs to share
  'no-evidence',
]);

const evidenceUrl = sourceUrl.refine((u) => !isMarketingPage(u), {
  message: "a home page, blog, news or sales page can't be the evidence",
});
const quote = z.string().min(1).max(160);
const text = z.string().min(1).max(260);

const partSchema = z
  .object({
    part: z.enum(PARTS),
    answer: z.enum(ANSWERS),
    summary: text,
    limit: z.string().min(1).max(80).optional(),
    kept_apart_by: text.optional(),
    if_you_ask: text.optional(), // what changes, and how
    // The page's own words. For no-evidence, the pages read that don't say.
    sources: z
      .array(z.object({ url: evidenceUrl, quote: quote.optional() }).strict())
      .min(1),
    notes: z
      .array(z.object({ text, url: evidenceUrl, quote }).strict())
      .default([]),
    checked: isoDate.optional(), // when this part was re-read after the file
    first_looked: isoDate.optional(), // no-evidence: the day we first recorded the gap; never moves
  })
  .strict()
  .refine(
    (p) =>
      p.sources.every((s) =>
        p.answer === 'no-evidence' ? !s.quote : !!s.quote,
      ),
    'an answer needs a quote from every source; no-evidence takes none',
  )
  .refine(
    (p) => (p.answer === 'no-evidence') === !!p.first_looked,
    'no-evidence, and only no-evidence, needs first_looked',
  )
  .refine(
    (p) => p.answer !== 'shared-kept-apart' || !!p.kept_apart_by,
    'shared-kept-apart must say by what',
  )
  .refine(
    (p) => p.answer !== 'default-not-stated' || !!p.if_you_ask,
    'default-not-stated must say what can be asked for',
  )
  .refine(
    (p) =>
      (p.answer === 'staff-limited') === !!p.limit &&
      (!p.limit || p.part === 'staff-access'),
    'staff-limited is for staff access and must say the limit',
  )
  .refine(
    (p) => p.answer !== 'prompts-not-kept' || p.part === 'logs',
    'prompts-not-kept is for logs',
  );

const parts = z
  .array(partSchema)
  .refine(
    (ps) => ps.map((p) => p.part).join() === PARTS.join(),
    'every part once, in the order of PARTS',
  );

export const sharedPartsSchema = z
  .object({
    vendor: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    product: z.string().min(1).max(60), // the dedicated product a buyer would choose
    // What a buyer must know about the product itself, such as a beta or which version is the default.
    product_note: z
      .object({ text, url: evidenceUrl, quote })
      .strict()
      .optional(),
    checked: isoDate,
    parts,
    second_view: z
      .object({
        id: z.string().regex(/^[a-z0-9]+$/),
        product: z.string().min(1).max(60),
        why: text,
        parts,
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine(
    (d) =>
      [...d.parts, ...(d.second_view?.parts ?? [])].every(
        (p) =>
          (!p.first_looked || p.first_looked <= (p.checked ?? d.checked)) &&
          (!p.checked || p.checked >= d.checked),
      ),
    "first_looked can't be after checked, nor a part's check before the file's",
  );
