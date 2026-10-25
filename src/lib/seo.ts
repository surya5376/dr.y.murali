import { site } from '@/data/site';

export const DEFAULT_TITLE = `Pulmonologist in Madeenaguda, Hyderabad | ${site.doctor.displayName} | ${site.brand}`;

export const DEFAULT_DESCRIPTION =
  'Dr. Y. Murali, pulmonologist at Srikara Hospital, Madeenaguda, Hyderabad. Care for asthma, COPD, cough, sleep apnea and TB. Book a consultation online.';

/** "Page | UrLungDoctor", keeping the brand suffix consistent. */
export function pageTitle(title?: string): string {
  return title ? `${title} | ${site.brand}` : DEFAULT_TITLE;
}

/** Path used for the generated OpenGraph image of a route. */
export function ogPathFor(pathname: string): string {
  const slug = pathname.replace(/^\/|\/$/g, '').replace(/\//g, '--') || 'home';
  return `/og/${slug}.png`;
}
