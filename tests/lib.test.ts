import { readFileSync, readdirSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONCERNS, PHONE_PATTERN, PHONE_REGEX } from '@/lib/booking';
import * as contact from '@/lib/contact';
import { has, isPast, isPending, showRow } from '@/lib/pending';
import { articleSchema, breadcrumbSchema, clinicSchema, expandDays, homeSchema, physicianSchema, webPageSchema } from '@/lib/schema';
import { DEFAULT_TITLE, MAX_TITLE, checkTitle, ogPathFor, pageTitle } from '@/lib/seo';

// Test what production shows, not review mode.
vi.mock('@/lib/env', () => ({ REVIEW_MODE: false }));

describe('pending', () => {
  it.each([null, undefined, '', '  ', 'TODO_EMAIL', [], ['TODO_A', null]])('treats %j as pending', (value) => {
    expect(isPending(value)).toBe(true);
    expect(has(value)).toBe(false);
    expect(showRow(value)).toBe(false);
  });

  it.each(['x', 0, false, ['a', 'TODO_B'], { a: 1 }])('treats %j as filled in', (value) => {
    expect(isPending(value)).toBe(false);
    expect(showRow(value)).toBe(true);
  });

  it('compares end dates in India time', () => {
    expect(isPast(null)).toBe(false);
    expect(isPast('2026-12-31', new Date('2026-12-31T18:00:00Z'))).toBe(false); // 23:30 IST, same day
    expect(isPast('2026-12-31', new Date('2026-12-31T19:00:00Z'))).toBe(true); // 00:30 IST, next day
  });
});

describe('contact', () => {
  it('builds phone and WhatsApp links from site.ts', () => {
    expect(contact.phoneE164).toMatch(/^\+91[6-9]\d{9}$/);
    expect(contact.phoneHref).toBe(`tel:${contact.phoneE164}`);
    expect(contact.whatsappHref).toMatch(/^https:\/\/wa\.me\/91\d{10}\?text=/);
  });

  it('has no email link while the email is pending', () => {
    expect(contact.emailHref === null || contact.emailHref.startsWith('mailto:')).toBe(true);
    expect(String(contact.emailHref)).not.toContain('TODO_');
  });

  it('never puts a placeholder in the address', () => {
    expect(contact.addressLines().join()).not.toContain('TODO_');
  });
});

describe('booking rules', () => {
  it('accepts Indian mobile numbers only', () => {
    for (const ok of ['9876543210', '98765 43210', '+91 98765 43210', '91-98765-43210']) expect(ok).toMatch(PHONE_REGEX);
    for (const bad of ['12345', '5876543210', '987654321', '98765432100', '+1 9876543210', 'call me']) expect(bad).not.toMatch(PHONE_REGEX);
  });

  it('has a pattern browsers can compile (they use the v flag)', () => {
    expect(() => new RegExp(PHONE_PATTERN, 'v')).not.toThrow();
  });

  it('offers every condition page as a concern', () => {
    const dir = 'src/content/conditions';
    const names = readdirSync(dir).map((f) => readFileSync(`${dir}/${f}`, 'utf8').match(/^name: "(.+)"/m)?.[1]);
    expect(CONCERNS).toEqual(expect.arrayContaining(names));
  });
});

describe('schema', () => {
  it.each([
    ['Mon–Wed', ['Monday', 'Tuesday', 'Wednesday']],
    ['Mon-Tue', ['Monday', 'Tuesday']],
    ['Mon, Wed', ['Monday', 'Wednesday']],
    ['Sunday', ['Sunday']],
    ['Mon–Tue, Sat', ['Monday', 'Tuesday', 'Saturday']],
    ['Sat–Mon', ['Saturday', 'Sunday', 'Monday']],
    ['Holidays', []],
  ])('expands %s', (days, expected) => expect(expandDays(days)).toEqual(expected));

  it('never emits placeholders or empty values', async () => {
    const json = JSON.stringify([
      ...(await homeSchema()),
      webPageSchema({ path: '/about', name: 'About', description: 'd' }),
      breadcrumbSchema([{ name: 'About', path: '/about' }]),
      articleSchema({ title: 't', description: 'd', path: '/blog/x', published: new Date(0) }),
    ]);
    expect(json).not.toContain('TODO_');
    expect(json).not.toMatch(/:(null|""|\[\])/);
  });

  it('uses an E.164 phone number and a photo, not a social card', async () => {
    for (const entry of [await clinicSchema(), await physicianSchema()]) {
      expect(entry.telephone).toMatch(/^\+91\d{10}$/);
      expect(entry.image).not.toContain('/og/');
    }
  });

  it('links pages to the website and lets a page set its type', () => {
    expect(webPageSchema({ path: '/contact', name: 'n', description: 'd', '@type': 'ContactPage' })).toMatchObject({
      '@type': 'ContactPage',
      url: 'https://urlungdoctor.in/contact',
      isPartOf: { '@id': 'https://urlungdoctor.in/#website' },
    });
  });

  describe('with clinic data filled in', () => {
    beforeEach(() => {
      vi.resetModules();
      vi.doMock('@/data/site', async (original) => {
        const { site } = await original<typeof import('@/data/site')>();
        return {
          site: {
            ...site,
            clinic: { ...site.clinic, geo: { lat: 17.5, lng: 78.3 }, hours: [{ days: 'Mon–Tue', open: '10:00', close: '14:00' }] },
            // Every profile set explicitly, so the test does not depend on the real links in site.ts.
            social: { googleBusinessProfile: 'https://maps.example/clinic', facebook: null, instagram: null, youtube: 'https://youtube.example/c', x: null },
            photos: { ...site.photos, portrait: { ...site.photos.portrait, pending: true } },
          },
        };
      });
    });
    afterEach(() => {
      vi.doUnmock('@/data/site');
      vi.resetModules();
    });

    it('adds coordinates, map, profiles and hours, and omits a pending photo', async () => {
      const schema = await import('@/lib/schema');
      expect(await schema.clinicSchema()).toMatchObject({
        geo: { latitude: 17.5, longitude: 78.3 },
        hasMap: 'https://maps.example/clinic',
        sameAs: ['https://maps.example/clinic', 'https://youtube.example/c'],
        openingHoursSpecification: [{ dayOfWeek: ['Monday', 'Tuesday'], opens: '10:00', closes: '14:00' }],
      });
      expect(await schema.physicianSchema()).not.toHaveProperty('image');
    });
  });

  it('omits hours and coordinates until they are provided', async () => {
    const { site } = await import('@/data/site');
    if (!has(site.clinic.hours)) expect(await clinicSchema()).not.toHaveProperty('openingHoursSpecification');
    if (!has(site.clinic.geo.lat)) expect(await clinicSchema()).not.toHaveProperty('geo');
  });
});

describe('seo', () => {
  it('adds the brand only when it fits', () => {
    expect(pageTitle('About')).toBe('About | UrLungDoctor');
    const long = 'A cough that lasts more than three weeks: what it can mean';
    expect(pageTitle(long)).toBe(long);
    expect(pageTitle()).toBe(DEFAULT_TITLE);
    expect(DEFAULT_TITLE.length).toBeLessThanOrEqual(MAX_TITLE);
  });

  it('maps routes to card images', () => {
    expect(ogPathFor('/')).toBe('/og/home.png');
    expect(ogPathFor('/conditions/asthma')).toBe('/og/conditions--asthma.png');
  });

  it('warns about long and duplicate titles', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    checkTitle('Fine', '/a');
    checkTitle('Fine', '/a'); // same page again (dev reload)
    expect(warn).not.toHaveBeenCalled();
    checkTitle('Fine', '/b');
    expect(warn).toHaveBeenLastCalledWith(expect.stringContaining('Duplicate'));
    checkTitle('x'.repeat(MAX_TITLE + 1), '/c');
    expect(warn).toHaveBeenLastCalledWith(expect.stringContaining('over 60'));
    warn.mockRestore();
  });
});
