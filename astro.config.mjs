// @ts-check
import { defineConfig } from 'astro/config';

/** Un sitio estático en GitHub Pages: https://quique-such.github.io/cotizadle/ */
export default defineConfig({
  site: 'https://quique-such.github.io',
  base: '/cotizadle',
  devToolbar: { enabled: false },
});
