// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import vercel from '@astrojs/vercel';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://tienda-directa-pink.vercel.app',
  output: 'server',
  adapter: vercel(),
  integrations: [sitemap({ filter: (page) => !['/checkout/', '/carrito/'].some((p) => page.includes(p)) })],
  vite: {
    plugins: [tailwindcss()],
  },
});