// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import vercel from '@astrojs/vercel';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://tienda-directa-pink.vercel.app',
  adapter: vercel(),
  integrations: [sitemap()],
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Geist',
      cssVariable: '--font-geist',
      options: {
        variants: [{ weight: 400 }, { weight: 500 }, { weight: 600 }],
      },
    },
    {
      provider: fontProviders.google(),
      name: 'Geist Mono',
      cssVariable: '--font-geist-mono',
      options: {
        variants: [{ weight: 400 }],
      },
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});