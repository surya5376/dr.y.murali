import type { APIRoute } from 'astro';
import { REVIEW_MODE } from '@/lib/env';

// Preview deploys are never indexed.
export const GET: APIRoute = ({ site }) =>
  new Response(
    REVIEW_MODE
      ? 'User-agent: *\nDisallow: /\n'
      : `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /thanks\n\nSitemap: ${new URL('/sitemap-index.xml', site).href}\n`,
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
