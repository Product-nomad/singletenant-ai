// The shape of data/companies.yaml: who a customer signs with, and who owns that company.
import { z } from 'astro/zod';

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const country = z.union([
  z.literal('not stated'),
  z.string().regex(/^[A-Z]{2}$/),
]);
export const companiesSchema = z.array(
  z
    .strictObject({
      vendor: z.string(),
      checked: day,
      signs_with: z
        .array(
          z.strictObject({
            for: z.string().optional(),
            name: z.string(),
            country,
            basis: z.enum(['registered', 'register', 'address', 'not stated']),
            url: z.url(),
            quote: z.string().min(10),
          }),
        )
        .min(1),
      owner: z
        .strictObject({
          name: z.string(),
          country,
          through: z.string().optional(),
          url: z.url(),
          quote: z.string().min(10),
          register: z.url().optional(),
        })
        .nullable(),
      looked: z
        .array(z.strictObject({ what: z.string(), url: z.url() }))
        .min(2)
        .optional(),
      note: z.string().optional(),
    })
    .refine((r) => !!r.owner !== !!r.looked, {
      message: 'an owner, or the places we looked for one',
    })
    .refine(
      (r) => r.signs_with.length === 1 || r.signs_with.every((s) => s.for),
      { message: 'more than one company: say whom each is for' },
    ),
);
