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

/** The same for a whole record, late answers left out of it too. @param {any} d */
export const blogStatementsOn = (rows, d) =>
  blogStatementsFor(rows, d.slug, [
    ...d.compliance,
    ...(d.being_rechecked ?? [])
      .filter((r) => r.field.startsWith('compliance.'))
      .map((r) => ({ cert: r.field.slice('compliance.'.length) })),
  ]);

export const BLOG_ONLY = "Stated on the vendor's blog";
const DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
export const blogDate = (r) => DATE.format(new Date(r.dated));
const list = (b) => b.leaves_out.join('; ');
/** What the profile shows, word for word, for its text version too. @param {any} b @param {string} cert its full name */
export const blogWords = (b, cert) => ({
  what: `${cert}: ${BLOG_ONLY}`,
  rest: `, ${blogDate(b)}. Not a contract term, and not counted as an answer on this site.`,
  leavesOut: `The post says the agreement leaves out: ${list(b)}.`,
  ask: "ask for the agreement's text, and what it covers today, before you send any health data.",
});
export const blogMarkdown = (b, cert) => {
  const w = blogWords(b, cert);
  return [
    `**${w.what}**${w.rest} Source: ${b.url}`,
    '',
    `> ${b.quote}`,
    '',
    `${w.leavesOut}${b.since ? ` ${b.since.says} (${b.since.url})` : ''}`,
    '',
    `**Get it in writing:** ${w.ask}`,
  ];
};
/** For an open question: the blog says it, and nothing that can prove it does. */
export const blogNote = (r) =>
  `${BLOG_ONLY} (${blogDate(r)}), not in its terms, documentation or trust centre. Get it in writing.`;
