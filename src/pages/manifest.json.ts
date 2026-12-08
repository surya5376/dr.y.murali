import type { APIRoute } from 'astro';
import { site } from '@/data/site';

/** Web app manifest (install name and icons). There is no service worker. */
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: `${site.brand}, ${site.doctor.displayName}`,
      short_name: site.brand,
      start_url: '/',
      display: 'standalone',
      background_color: '#F7F4EE',
      theme_color: '#F7F4EE',
      lang: site.locale,
      icons: [
        { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
