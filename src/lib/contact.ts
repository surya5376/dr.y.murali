import { site } from '@/data/site';
import { has } from '@/lib/pending';

const { clinic, doctor } = site;

/** E.164, e.g. +918179293235 */
export const phoneE164 = has(clinic.phone) ? clinic.phone.replace(/[^\d+]/g, '') : null;

export const phoneHref = phoneE164 && `tel:${phoneE164}`;

export const whatsappHref = has(clinic.whatsapp)
  ? `https://wa.me/${clinic.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
      `Hello, I would like to book a consultation with ${doctor.displayName}.`,
    )}`
  : null;

export const emailHref = has(clinic.email) ? `mailto:${clinic.email}` : null;

export const directionsHref = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(clinic.mapQuery)}`;

export const mapEmbedSrc = `https://www.google.com/maps?q=${encodeURIComponent(clinic.mapQuery)}&output=embed`;

/** "Madeenaguda, Hyderabad" */
export const place = `${clinic.address.locality}, ${clinic.address.city}`;

export function addressLines(): string[] {
  const a = clinic.address;
  return [a.building, a.street, `${a.area} / ${a.locality}`, has(a.postalCode) ? `${a.city} ${a.postalCode}` : a.city, a.region];
}

export const bookHref = '/contact#book';
