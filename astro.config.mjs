// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Deployed to GitHub Pages under /css-repair-cafe/. Override with BASE_PATH=/ for other hosts.
export default defineConfig({
  site: 'https://afshinhaghighat.github.io',
  base: process.env.BASE_PATH ?? '/css-repair-cafe',
  integrations: [react()],
  devToolbar: { enabled: false },
});
