// The vendors as the site may show them today: every page, count and file gets them from here, never straight from the
// collection, so a late answer can't slip through (src/lib/late.mjs; tests/late.test.mjs checks that nothing else reads it).
import { type CollectionEntry, getCollection } from 'astro:content';
import { buildDay } from './build-day.mjs';
import { loadUnsettled } from './change-log.mjs';
import { withoutLate, withoutUnsettled } from './late.mjs';

type Data = Omit<CollectionEntry<'vendors'>['data'], 'category'> & {
  category: CollectionEntry<'vendors'>['data']['category'] | 'unknown';
  being_rechecked: { field: string; last_checked: string }[];
};
export type Vendor = Omit<CollectionEntry<'vendors'>, 'data'> & {
  data: Data;
  /** The whole record, late answers included: only for decisions about pages (is it indexed?), never to show or count. */
  full: CollectionEntry<'vendors'>['data'];
};

export const getVendors = async (): Promise<Vendor[]> =>
  (await getCollection('vendors')).map((v) => ({
    ...v,
    data: withoutLate(
      withoutUnsettled(v.data, loadUnsettled()),
      buildDay(),
    ) as Data,
    full: v.data,
  }));
