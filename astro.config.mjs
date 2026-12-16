// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import vercel from '@astrojs/vercel';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://tienda-directa-pink.vercel.app',
  output: 'server',
  adapter: vercel(),
  integrations: [sitemap()],
  fonts: [
    {
      provider: 'google',
      name: 'Geist',
      cssVariable: '--font-geist',
      weights: [400, 500, 600],
    },
    {
      provider: 'google',
      name: 'Geist Mono',
      cssVariable: '--font-geist-mono',
      weights: [400],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});