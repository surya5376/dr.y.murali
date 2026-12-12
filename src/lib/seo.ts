import { site } from '@/data/site';
import { place } from '@/lib/contact';

/** Longer titles are cut off in Google results. */
export const MAX_TITLE = 60;

export const DEFAULT_TITLE = `Pulmonologist in ${place} | ${site.doctor.displayName}`;

/** "Page | UrLungDoctor". The brand is left off when it would push the title past MAX_TITLE. */
export function pageTitle(title?: string): string {
  if (!title) return DEFAULT_TITLE;
  const branded = `${title} | ${site.brand}`;
  return branded.length <= MAX_TITLE ? branded : title;
}

const seenTitles = new Map<string, string>();
/** Prints a build warning for a title that is too long or already used on another page. */
export function checkTitle(title: string, path: string): void {
  if (title.length > MAX_TITLE) console.warn(`[seo] Title over ${MAX_TITLE} characters (${title.length}) on ${path}: ${title}`);
  const other = seenTitles.get(title);
  if (other && other !== path) console.warn(`[seo] Duplicate title on ${other} and ${path}: ${title}`);
  seenTitles.set(title, path);
}

/** Path used for the generated OpenGraph image of a route. */
export function ogPathFor(pathname: string): string {
  const slug = pathname.replace(/^\/|\/$/g, '').replace(/\//g, '--') || 'home';
  return `/og/${slug}.png`;
}
