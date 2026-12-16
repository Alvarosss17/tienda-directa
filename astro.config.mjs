// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import vercel from '@astrojs/vercel';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://tienda-directa-pink.vercel.app',
  output: 'server',
  adapter: vercel({
    functionRuntime: 'nodejs22.x',
  }),
  integrations: [sitemap()],
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Geist',
      cssVariable: '--font-geist',
      weights: [400, 500, 600],
    },
    {
      provider: fontProviders.google(),
      name: 'Geist Mono',
      cssVariable: '--font-geist-mono',
      weights: [400],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});