import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '@/data/site';
import { REVIEW_MODE } from '@/lib/env';

export const isPublished = (status: 'draft' | 'approved') => status === 'approved' || REVIEW_MODE;

/** All conditions in site.conditionOrder, with a `published` flag for linking. */
export async function getConditions() {
  const all = await getCollection('conditions');
  const order: readonly string[] = site.conditionOrder;
  return all
    .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    .map((entry) => ({ entry, published: isPublished(entry.data.status) }));
}

export async function getPublishedPosts(): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection('blog', (p) => isPublished(p.data.status));
  return posts.sort((a, b) => b.data.publishDate.valueOf() - a.data.publishDate.valueOf());
}
