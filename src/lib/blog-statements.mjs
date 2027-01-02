// Agreements a vendor names only on its own blog (data/blog-statements.yaml; Simon, 2 Jan 2027). Shown, dated, and never counted.
import { z } from 'astro/zod';
import { CERTS } from '../schemas/enums.mjs';
import { isMarketingPage } from './source-kind.mjs';

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const blogStatementsSchema = z.array(
  z.strictObject({
    vendor: z.string(),
    cert: z.enum(CERTS),
    url: z
      .url()
      .refine(
        isMarketingPage,
        'a page that can prove it belongs in the record',
      ),
    dated: day,
    looked: day,
    quote: z.string().min(10),
    condition: z.string().optional(),
    leaves_out: z.array(z.string()).min(1),
    since: z.strictObject({ url: z.url(), says: z.string() }).optional(),
  }),
);

/**
 * A vendor's rows, without those its record now answers from a page that can prove it.
 * @param {import('astro/zod').z.infer<typeof blogStatementsSchema>} rows @param {string} slug @param {{ cert: string }[]} compliance
 */
export const blogStatementsFor = (rows, slug, compliance) =>
  rows.filter(
    (r) => r.vendor === slug && !compliance.some((c) => c.cert === r.cert),
  );

export const BLOG_ONLY = "Stated on the vendor's blog";
const DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
export const blogDate = (r) => DATE.format(new Date(r.dated));
/** For an open question: the blog says it, and nothing that can prove it does. */
export const blogNote = (r) =>
  `${BLOG_ONLY} (${blogDate(r)}), not in its terms, documentation or trust centre. Get it in writing.`;
