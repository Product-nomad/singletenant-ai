// The vendors as the site may show them today: every page, count and file gets them from here, never straight from the
// collection, so a late answer can't slip through (src/lib/late.mjs; tests/late.test.mjs checks that nothing else reads it).
import { type CollectionEntry, getCollection } from 'astro:content';
import { blogNote, blogStatementsOn } from './blog-statements.mjs';
import { buildDay } from './build-day.mjs';
import {
  loadBlogStatements,
  loadCompanies,
  loadUnsettled,
} from './change-log.mjs';
import { companyFor } from './companies.mjs';
import { withoutLate, withoutUnsettled } from './late.mjs';

type Data = Omit<CollectionEntry<'vendors'>['data'], 'category'> & {
  category: CollectionEntry<'vendors'>['data']['category'] | 'unknown';
  being_rechecked: { field: string; last_checked: string }[];
  /** Who a customer signs with, and who owns that company; null while the record and data/companies.yaml disagree. */
  company: ReturnType<typeof companyFor>;
  /** Agreements only the vendor's own blog names: shown, never counted. */
  on_blog_only: { cert: string; url: string; dated: string; note: string }[];
};
export type Vendor = Omit<CollectionEntry<'vendors'>, 'data'> & {
  data: Data;
  /** The whole record, late answers included: only for decisions about pages (is it indexed?), never to show or count. */
  full: CollectionEntry<'vendors'>['data'];
};

export const getVendors = async (): Promise<Vendor[]> =>
  (await getCollection('vendors')).map((v) => {
    const data = withoutLate(
      withoutUnsettled(v.data, loadUnsettled()),
      buildDay(),
    ) as Data;
    const top = data.sovereignty.parent_jurisdiction;
    return {
      ...v,
      data: {
        ...data,
        company: companyFor(loadCompanies(), data.slug, top),
        on_blog_only: blogStatementsOn(loadBlogStatements(), data).map((b) => ({
          cert: b.cert,
          url: b.url,
          dated: b.dated,
          note: `${blogNote(b)} Leaves out: ${b.leaves_out.join('; ')}.`,
        })),
      },
      full: v.data,
    };
  });
