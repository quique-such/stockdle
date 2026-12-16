// @ts-check
import { readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';

/**
 * Las páginas de los dos idiomas comparten casi todo su JavaScript, que va en
 * un fichero aparte. El navegador no sabría de él hasta leer el script de la
 * página: con esto lo pide desde el principio, y la partida sale antes.
 */
const precarga = {
  name: 'precarga',
  hooks: {
    /** @param {{ dir: URL, pages: { pathname: string }[] }} _ */
    'astro:build:done': async ({ dir, pages }) => {
      for (const { pathname } of pages) {
        const pagina = new URL(`${pathname}index.html`, dir), html = await readFile(pagina, 'utf8');
        const script = html.match(/<script type="module" src="[^"]*\/_astro\/([^"]+)"/)?.[1];
        const comunes = script ? [...(await readFile(new URL(`_astro/${script}`, dir), 'utf8')).matchAll(/from\s*"\.\/([^"]+\.js)"/g)].map((m) => m[1]) : [];
        if (!comunes.length) throw new Error(`precarga: no encuentro el JavaScript común de /${pathname}`);
        const enlaces = comunes.map((c) => `<link rel="modulepreload" href="/stockdle/_astro/${c}">`).join('');
        await writeFile(pagina, html.replace('</head>', `${enlaces}</head>`));
      }
    },
  },
};

/** Un sitio estático en GitHub Pages: https://quique-such.github.io/stockdle/ */
export default defineConfig({
  site: 'https://quique-such.github.io',
  base: '/stockdle',
  devToolbar: { enabled: false },
  integrations: [precarga],
});
