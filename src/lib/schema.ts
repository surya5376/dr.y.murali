/**
 * JSON-LD generated from src/data/site.ts. Pending (TODO_) values are omitted,
 * never emitted as placeholders.
 */
import { getImage } from 'astro:assets';
import { site } from '@/data/site';
import { has } from '@/lib/pending';
import { phoneE164, place } from '@/lib/contact';
import { galleryPhotos, photo } from '@/lib/content';
import { visibleDiagnostics } from '@/lib/diagnostics';
import { ogPathFor } from '@/lib/seo';

const { doctor, clinic } = site;
const url = (path = '/') => new URL(path, site.url).href.replace(/\/$/, '');
const CLINIC_ID = `${site.url}/#clinic`;
const PHYSICIAN_ID = `${site.url}/#physician`;
const WEBSITE_ID = `${site.url}/#website`;

/** Drop keys whose value is pending / empty. */
function compact<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? true : has(v)))) as Partial<T>;
}

const DAY_MAP: Record<string, string[]> = {
  Mon: ['Monday'], Tue: ['Tuesday'], Wed: ['Wednesday'], Thu: ['Thursday'], Fri: ['Friday'], Sat: ['Saturday'], Sun: ['Sunday'],
};
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** "Mon–Sat" / "Mon, Wed" / "Sun" → schema.org day names */
export function expandDays(days: string): string[] {
  return days.split(/,\s*/).flatMap((part) => {
    const [a, b] = part.split(/\s*[–-]\s*/).map((d) => d.slice(0, 3));
    if (!b) return DAY_MAP[a] ?? [];
    const i = WEEK.indexOf(a), j = WEEK.indexOf(b);
    if (i < 0 || j < 0) return [];
    const range = i <= j ? WEEK.slice(i, j + 1) : [...WEEK.slice(i), ...WEEK.slice(0, j + 1)]; // "Sat–Mon" wraps
    return range.flatMap((d) => DAY_MAP[d]);
  });
}

/** Public URL of a real photo, or null. getImage() makes sure the file is part of the build. */
async function photoUrl(p: { file: string; pending: boolean } | undefined): Promise<string | null> {
  if (!p || p.pending) return null;
  const src = photo(p.file);
  return url((await getImage({ src, format: 'jpg', width: Math.min(src.width, 1200), quality: 80 })).src);
}
const mapUrl = () => {
  if (has(site.social.googleBusinessProfile)) return site.social.googleBusinessProfile;
  const { lat, lng } = clinic.geo;
  const query = has(lat) && has(lng) ? `${lat},${lng}` : clinic.mapQuery;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

function postalAddress() {
  const a = clinic.address;
  return compact({
    '@type': 'PostalAddress',
    streetAddress: `${a.building}, ${a.street}, ${a.area}, ${a.locality}`,
    addressLocality: a.city,
    addressRegion: a.region,
    postalCode: a.postalCode,
    addressCountry: a.country,
  });
}

export async function clinicSchema() {
  return compact({
    '@type': ['MedicalClinic', 'LocalBusiness'],
    '@id': CLINIC_ID,
    name: `${site.brand}, ${doctor.displayName}`,
    url: site.url,
    image: await photoUrl(galleryPhotos()[0] ?? site.photos.portrait),
    logo: url('/logo.png'),
    telephone: phoneE164,
    email: clinic.email,
    address: postalAddress(),
    geo: has(clinic.geo.lat) && has(clinic.geo.lng) ? { '@type': 'GeoCoordinates', latitude: clinic.geo.lat, longitude: clinic.geo.lng } : null,
    medicalSpecialty: 'Pulmonary',
    hasMap: mapUrl(),
    openingHoursSpecification: clinic.hours.length
      ? clinic.hours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: expandDays(h.days), opens: h.open, closes: h.close }))
      : null,
    areaServed: site.serviceAreas.map((name) => ({ '@type': 'Place', name })),
    employee: { '@id': PHYSICIAN_ID },
<<<<<<< HEAD
    sameAs: (() => {
      const links = Object.values(site.social).filter((u): u is string => has(u));
      return links.length ? links : null;
    })(),
=======
    sameAs: Object.values(site.social).filter(has),
>>>>>>> 3aafbe5e0b7a03325f73b5c637d6d03c8ebd0d8e
  });
}

export async function physicianSchema() {
  return compact({
    '@type': 'Physician',
    '@id': PHYSICIAN_ID,
    name: doctor.displayName,
    alternateName: has(doctor.fullName) ? `Dr. ${doctor.fullName}` : null,
    url: url('/about'),
    image: await photoUrl(site.photos.portrait),
    medicalSpecialty: 'Pulmonary',
    description: `${doctor.displayName} is a ${doctor.role.toLowerCase()} at ${clinic.hospital}, ${place}.`,
    hasCredential: doctor.qualifications.map((q) =>
      compact({ '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: q.degree, recognizedBy: has(q.institution) ? { '@type': 'CollegeOrUniversity', name: q.institution } : null }),
    ),
    knowsLanguage: doctor.languages.length ? doctor.languages : null,
    address: postalAddress(),
    telephone: phoneE164,
    workLocation: { '@id': CLINIC_ID },
    worksFor: { '@id': CLINIC_ID },
    hospitalAffiliation: { '@type': 'Hospital', name: clinic.hospital, address: postalAddress() },
    availableService: visibleDiagnostics()
      .filter((d) => d.confirmed)
      .map((d) => ({ '@type': 'MedicalProcedure', name: d.name, description: d.summary })),
  });
}

export function faqSchema(items: readonly { q: string; a: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })),
  };
}

export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...trail].map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: url(c.path),
    })),
  };
}

export function articleSchema(a: { title: string; description: string; path: string; published: Date; updated?: Date }) {
  return {
    '@type': 'Article',
    headline: a.title,
    description: a.description,
    url: url(a.path),
    mainEntityOfPage: url(a.path),
    image: url(ogPathFor(a.path)),
    datePublished: a.published.toISOString(),
    dateModified: (a.updated ?? a.published).toISOString(),
    author: { '@id': PHYSICIAN_ID },
    publisher: { '@id': CLINIC_ID },
    isPartOf: { '@id': WEBSITE_ID },
    inLanguage: site.locale,
  };
}

export function websiteSchema() {
  return { '@type': 'WebSite', '@id': WEBSITE_ID, url: site.url, name: site.brand, inLanguage: site.locale, publisher: { '@id': CLINIC_ID } };
}

/** The page itself. Extra fields override the defaults, e.g. { '@type': 'ContactPage' }. */
export function webPageSchema({ path, name, description, ...extra }: { path: string; name: string; description: string } & Record<string, unknown>) {
  return compact({
    '@type': 'WebPage',
    '@id': new URL(`${path}#webpage`, site.url).href,
    url: url(path),
    name,
    description,
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': CLINIC_ID },
    inLanguage: site.locale,
    ...extra,
  });
}

/** Reference to the doctor / clinic entry from another entry. */
export const physicianRef = { '@id': PHYSICIAN_ID };
export const clinicRef = { '@id': CLINIC_ID };

export const homeSchema = async () => [await clinicSchema(), await physicianSchema(), faqSchema(site.faq.items)];
