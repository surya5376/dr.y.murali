// @ts-check
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

/** Built HTML of a page, so the sitemap follows what each page itself declares. */
const builtHtml = (/** @type {string} */ url) => {
  const file = new URL(`./dist/client${new URL(url).pathname.replace(/\/?$/, '/')}index.html`, import.meta.url);
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
};

export default defineConfig({
  site: 'https://urlungdoctor.in',
  output: 'static',
  adapter: vercel(),
  trailingSlash: 'never',
  devToolbar: { enabled: false },
  build: { format: 'file', inlineStylesheets: 'auto' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  integrations: [
    sitemap({
      filter: (page) => /<meta name="robots" content="index/.test(builtHtml(page)),
      // Only articles carry a dateModified (updatedDate ?? publishDate) in their structured data.
      serialize: (item) => ({ ...item, lastmod: builtHtml(item.url).match(/"dateModified":"([^"]+)"/)?.[1] }),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Never inline scripts: the CSP in vercel.json only allows script files.
    build: { assetsInlineLimit: (file) => (file.endsWith('.js') ? false : undefined) },
  },
});
