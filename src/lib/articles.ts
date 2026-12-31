// Published articles as shown today: a description that quotes our counts leaves out answers being re-checked.
import { type CollectionEntry, getCollection } from 'astro:content';
import { CERT_ARTICLE, certDescription } from './cert-article.mjs';
import { getVendors } from './vendors';

export const getArticles = async (): Promise<CollectionEntry<'articles'>[]> => {
  const vendors = (await getVendors()).map((v) => v.data);
  return (await getCollection('articles', ({ data }) => !data.draft)).map(
    (a) =>
      a.id === CERT_ARTICLE
        ? {
            ...a,
            data: {
              ...a.data,
              description: certDescription(a.data.description, vendors),
            },
          }
        : a,
  );
};
