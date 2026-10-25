/**
 * OpenGraph / Twitter card images, generated per page at build time.
 * /og/home.png, /og/about.png, /og/conditions--asthma.png, /og/blog--<slug>.png …
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { site } from '@/data/site';
import { getConditions, getPublishedPosts } from '@/lib/content';

type Card = { title: string; eyebrow: string };

export const getStaticPaths = (async () => {
  const pages: Record<string, Card> = {
    home: { title: site.hero.headline.join(' '), eyebrow: 'Pulmonologist · Madeenaguda, Hyderabad' },
    about: { title: `${site.doctor.displayName}, ${site.doctor.role}`, eyebrow: 'About the doctor' },
    services: { title: 'Consultations and lung tests', eyebrow: 'Services' },
    contact: { title: `${site.clinic.hospital}, ${site.clinic.address.locality}`, eyebrow: 'Contact and directions' },
    blog: { title: 'Plain-language guides to lung health', eyebrow: 'Patient education' },
    privacy: { title: 'Privacy notice', eyebrow: site.brand },
    disclaimer: { title: 'Medical disclaimer', eyebrow: site.brand },
    thanks: { title: 'Request received', eyebrow: site.brand },
    '404': { title: 'Page not found', eyebrow: site.brand },
  };
  for (const { entry, published } of await getConditions()) {
    if (published) pages[`conditions--${entry.id}`] = { title: entry.data.title, eyebrow: 'Conditions we treat' };
  }
  for (const post of await getPublishedPosts()) {
    pages[`blog--${post.id}`] = { title: post.data.title, eyebrow: 'Patient education' };
  }
  return Object.entries(pages).map(([route, card]) => ({ params: { route }, props: card }));
}) satisfies GetStaticPaths;

const fontDir = join(process.cwd(), 'node_modules/@fontsource');
let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 500 | 600; style: 'normal' }[]> | undefined;
const loadFonts = () =>
  (fonts ??= Promise.all([
    readFile(join(fontDir, 'fraunces/files/fraunces-latin-400-normal.woff')).then((data) => ({ name: 'Fraunces', data, weight: 400 as const, style: 'normal' as const })),
    readFile(join(fontDir, 'inter/files/inter-latin-400-normal.woff')).then((data) => ({ name: 'Inter', data, weight: 400 as const, style: 'normal' as const })),
    readFile(join(fontDir, 'inter/files/inter-latin-600-normal.woff')).then((data) => ({ name: 'Inter', data, weight: 600 as const, style: 'normal' as const })),
  ]));

// Same strokes as the BreathLine component.
const motif = (stroke: string, width: number) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">
      <path d="M120 6V62"/><path d="M120 62C120 76 112 84 100 92M120 62C120 76 128 84 140 92"/>
      <path d="M104 58C96 40 80 32 66 40C46 52 32 86 28 122C25 150 34 172 56 174C78 176 98 166 106 146C112 130 110 108 104 96"/>
      <path d="M136 58C144 40 160 32 174 40C194 52 208 86 212 122C215 150 206 172 184 174C162 176 142 166 134 146C128 130 130 108 136 96"/>
      <path d="M100 92C88 100 80 112 72 130M140 92C152 100 160 112 168 130"/><path d="M88 101C78 98 66 98 56 104M152 101C162 98 174 98 184 104"/>
    </svg>`,
  ).toString('base64')}`;

const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}) => ({
  type,
  props: { style, children, ...extra },
});

export const GET: APIRoute = async ({ props }) => {
  const { title, eyebrow } = props as Card;
  const size = title.length > 60 ? 56 : title.length > 36 ? 66 : 78;

  const svg = await satori(
    h('div', { width: 1200, height: 630, display: 'flex', position: 'relative', background: '#F7F4EE', fontFamily: 'Inter', color: '#16201F' }, [
      h('img', { position: 'absolute', right: -40, top: 90, width: 560, height: 420, opacity: 0.16 }, undefined, { src: motif('#0F3D3E', 2), width: 560, height: 420 }),
      h('div', { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 80px', width: '100%' }, [
        h('div', { display: 'flex', alignItems: 'center', gap: 14 }, [
          h('img', { width: 44, height: 33 }, undefined, { src: motif('#0F3D3E', 9), width: 44, height: 33 }),
          h('div', { fontFamily: 'Fraunces', fontSize: 34, color: '#0F3D3E', letterSpacing: -0.5 }, site.brand),
        ]),
        h('div', { display: 'flex', flexDirection: 'column', maxWidth: 860 }, [
          h('div', { fontSize: 22, fontWeight: 600, letterSpacing: 3, textTransform: 'uppercase', color: '#48524F' }, eyebrow),
          h('div', { fontFamily: 'Fraunces', fontSize: size, lineHeight: 1.06, color: '#0A2C2D', marginTop: 20, letterSpacing: -1.5 }, title),
        ]),
        h('div', { display: 'flex', alignItems: 'center', gap: 20, paddingTop: 24, borderTop: '1px solid rgba(22,32,31,0.18)', fontSize: 24, color: '#48524F' }, [
          h('div', { width: 10, height: 10, borderRadius: 10, background: '#C9A97A' }),
          h('div', {}, `${site.doctor.displayName} · ${site.clinic.hospital}, ${site.clinic.address.locality} · urlungdoctor.in`),
        ]),
      ]),
    ]) as never,
    { width: 1200, height: 630, fonts: await loadFonts() },
  );

  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' } });
};
