import { getViteConfig } from 'astro/config';

// Astro's own Vite setup, so tests can use the @/ alias, astro:content and image imports.
export default getViteConfig({});
