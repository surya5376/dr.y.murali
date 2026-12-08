import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '@/data/site';
import { nav } from '@/data/nav';
import { REVIEW_MODE } from '@/lib/env';
import { has } from '@/lib/pending';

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

/** Conditions index once a condition is published; until then, the homepage section. */
export async function getConditionsHref(): Promise<string> {
  return (await getConditions()).some((c) => c.published) ? '/conditions' : '/#conditions';
}

/** Main navigation without links to empty sections. */
export async function getNav() {
  const hasPosts = (await getPublishedPosts()).length > 0;
  const conditionsHref = await getConditionsHref();
  return nav
    .filter((item) => item.href !== '/blog' || hasPosts)
    .map((item) => (item.href === '/conditions' ? { ...item, href: conditionsHref } : item));
}

/** Text on each generated OpenGraph card, keyed by route ('home', 'about', 'conditions--asthma'). */
export async function getOgCards(): Promise<Record<string, { title: string; eyebrow: string }>> {
  const { brand, clinic, doctor, hero } = site;
  const cards: Record<string, { title: string; eyebrow: string }> = {
    home: { title: hero.headline.join(' '), eyebrow: hero.eyebrow },
    about: { title: `${doctor.displayName}, ${doctor.role}`, eyebrow: 'About the doctor' },
    services: { title: 'Consultations and lung tests', eyebrow: 'Services' },
    contact: { title: `${clinic.hospital}, ${clinic.address.locality}`, eyebrow: 'Contact and directions' },
    conditions: { title: 'Common lung and breathing problems', eyebrow: 'Conditions we treat' },
    blog: { title: 'Plain-language guides to lung health', eyebrow: 'Patient education' },
    privacy: { title: 'Privacy notice', eyebrow: brand },
    disclaimer: { title: 'Medical disclaimer', eyebrow: brand },
    thanks: { title: 'Request received', eyebrow: brand },
    '404': { title: 'Page not found', eyebrow: brand },
  };
  for (const { entry, published } of await getConditions()) {
    if (published) cards[`conditions--${entry.id}`] = { title: entry.data.title, eyebrow: 'Conditions we treat' };
  }
  for (const post of await getPublishedPosts()) {
    cards[`blog--${post.id}`] = { title: post.data.title, eyebrow: 'Patient education' };
  }
  return cards;
}

const photos = import.meta.glob<{ default: ImageMetadata }>('/src/assets/photos/*.{jpg,jpeg,png,webp}', { eager: true });
/** Image from src/assets/photos. */
export function photo(file: string): ImageMetadata {
  const src = photos[`/src/assets/photos/${file}`]?.default;
  if (!src) throw new Error(`Photo not found: src/assets/photos/${file}`);
  return src;
}

/** Clinic photos that are real and described. Placeholders are never shown. */
export const galleryPhotos = () => site.gallery.filter((p) => !p.pending && has(p.alt));
