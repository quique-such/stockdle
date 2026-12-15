// @ts-check
import { defineConfig } from 'astro/config';

/** Un sitio estático en GitHub Pages: https://quique-such.github.io/stockdle/ */
export default defineConfig({
  site: 'https://quique-such.github.io',
  base: '/stockdle',
  devToolbar: { enabled: false },
});
