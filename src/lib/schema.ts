/**
 * JSON-LD generated from src/data/site.ts. Pending (TODO_) values are omitted,
 * never emitted as placeholders.
 */
import { site } from '@/data/site';
import { has } from '@/lib/pending';
import { phoneHref } from '@/lib/contact';
import { visibleDiagnostics } from '@/lib/diagnostics';
import { ogPathFor } from '@/lib/seo';

const { doctor, clinic } = site;
const url = (path = '/') => new URL(path, site.url).href.replace(/\/$/, '');
const CLINIC_ID = `${site.url}/#clinic`;
const PHYSICIAN_ID = `${site.url}/#physician`;

/** Drop keys whose value is pending / empty. */
function compact<T extends Record<string, unknown>>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? true : has(v)))) as Partial<T>;
}

const DAY_MAP: Record<string, string[]> = {
  Mon: ['Monday'], Tue: ['Tuesday'], Wed: ['Wednesday'], Thu: ['Thursday'], Fri: ['Friday'], Sat: ['Saturday'], Sun: ['Sunday'],
};
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** "Mon–Sat" / "Mon, Wed" / "Sun" → schema.org day names */
function expandDays(days: string): string[] {
  return days.split(/,\s*/).flatMap((part) => {
    const [a, b] = part.split(/\s*[–-]\s*/).map((d) => d.slice(0, 3));
    if (!b) return DAY_MAP[a] ?? [];
    const i = WEEK.indexOf(a), j = WEEK.indexOf(b);
    return i < 0 || j < 0 ? [] : WEEK.slice(i, j + 1).flatMap((d) => DAY_MAP[d]);
  });
}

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

export function clinicSchema() {
  return compact({
    '@type': ['MedicalClinic', 'LocalBusiness'],
    '@id': CLINIC_ID,
    name: `${site.brand}, ${doctor.displayName}`,
    url: site.url,
    image: url('/og/home.png'),
    logo: url('/logo.png'),
    telephone: phoneHref ? clinic.phone : null,
    email: clinic.email,
    address: postalAddress(),
    geo: clinic.geo.lat && clinic.geo.lng ? { '@type': 'GeoCoordinates', latitude: clinic.geo.lat, longitude: clinic.geo.lng } : null,
    medicalSpecialty: 'Pulmonary',
    hasMap: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clinic.mapQuery)}`,
    openingHoursSpecification: clinic.hours.length
      ? clinic.hours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: expandDays(h.days), opens: h.open, closes: h.close }))
      : null,
    areaServed: ['Madeenaguda', 'Miyapur', 'Chanda Nagar', 'Hitec City', 'Gachibowli', 'Hyderabad'].map((name) => ({ '@type': 'Place', name })),
    employee: { '@id': PHYSICIAN_ID },
    sameAs: (() => {
      const links = Object.values(site.social).filter((u): u is string => has(u));
      return links.length ? links : null;
    })(),
  });
}

export function physicianSchema() {
  return compact({
    '@type': 'Physician',
    '@id': PHYSICIAN_ID,
    name: doctor.displayName,
    alternateName: has(doctor.fullName) ? `Dr. ${doctor.fullName}` : null,
    url: url('/about'),
    image: url('/og/about.png'),
    medicalSpecialty: 'Pulmonary',
    description: `${doctor.displayName} is a ${doctor.role.toLowerCase()} at ${clinic.hospital}, ${clinic.address.locality}, Hyderabad.`,
    hasCredential: doctor.qualifications.map((q) =>
      compact({ '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: q.degree, recognizedBy: has(q.institution) ? { '@type': 'CollegeOrUniversity', name: q.institution } : null }),
    ),
    knowsLanguage: doctor.languages.length ? doctor.languages : null,
    address: postalAddress(),
    telephone: phoneHref ? clinic.phone : null,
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
    inLanguage: 'en-IN',
  };
}

export function websiteSchema() {
  return { '@type': 'WebSite', '@id': `${site.url}/#website`, url: site.url, name: site.brand, inLanguage: 'en-IN', publisher: { '@id': CLINIC_ID } };
}

export const homeSchema = () => [websiteSchema(), clinicSchema(), physicianSchema(), faqSchema(site.faq.items)];
