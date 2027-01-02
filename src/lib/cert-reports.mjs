// Can a buyer see the report behind a certificate, and have we? (data/cert-reports.yaml; Simon, 2 Jan 2027; /methodology/#evidence-levels)
import { z } from 'astro/zod';
import { CERTS } from '../schemas/enums.mjs';

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Agreements are signed, not reported on, so they have no row here. */
const AGREEMENTS = ['HIPAA_BAA', 'GDPR_DPA'];
export const reportsSchema = z.array(
  z
    .strictObject({
      vendor: z.string(),
      cert: z.enum(CERTS.filter((c) => !AGREEMENTS.includes(c))),
      access: z.enum(['seen', 'request']),
      how: z.string().optional(),
      note: z.string().optional(),
      type: z.string().optional(),
      dated: z.string().optional(),
      url: z.url(),
      quote: z.string().min(10),
      checked: day,
    })
    .refine((r) => (r.access === 'request') === !!r.how, {
      message: 'say how to get a report on request, and only then',
    }),
);

/** The level a buyer is shown. Between "stated" and "contractual": someone else's report, which we couldn't read. */
export const ON_REQUEST = 'on_request';

/**
 * A record with each certificate at the level a buyer is shown. The record keeps the level the readers gave; without a row that says
 * where the report is, a certificate counts only as the vendor's word.
 * @template {{ slug: string, compliance: any[] }} D @param {D} d @param {any[]} rows @returns {D}
 */
export const withReports = (d, rows) => ({
  ...d,
  compliance: d.compliance.map((c) => {
    if (c.level !== 'contractual' || AGREEMENTS.includes(c.cert)) return c;
    const r = rows.find((x) => x.vendor === d.slug && x.cert === c.cert);
    if (!r) return { ...c, level: 'stated' };
    const { vendor: _v, cert: _c, quote: _q, ...report } = r;
    return {
      ...c,
      level: r.access === 'seen' ? 'contractual' : ON_REQUEST,
      report,
    };
  }),
});
