import { site } from '@/data/site';
import { has } from '@/lib/pending';

const { clinic } = site;

export const phoneHref = has(clinic.phone) ? `tel:${clinic.phone.replace(/[^\d+]/g, '')}` : null;

export const whatsappHref = has(clinic.whatsapp)
  ? `https://wa.me/${clinic.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
      'Hello, I would like to book a consultation with Dr. Y. Murali.',
    )}`
  : null;

export const emailHref = has(clinic.email) ? `mailto:${clinic.email}` : null;

export const directionsHref = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(clinic.mapQuery)}`;

export const mapEmbedSrc = `https://www.google.com/maps?q=${encodeURIComponent(clinic.mapQuery)}&output=embed`;

export function addressLines(): string[] {
  const a = clinic.address;
  return [a.building, a.street, `${a.area} / ${a.locality}`, has(a.postalCode) ? `${a.city} ${a.postalCode}` : a.city, a.region];
}

export const bookHref = '/contact#book';
