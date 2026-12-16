/** La raíz del sitio (`base`, en astro.config.mjs), sin la barra final. */
export const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** La ruta de la página de un idioma, a partir de sus textos: `/stockdle/` o `/stockdle/en/`. */
export const rutaDe = (t) => `${BASE}/${t.ruta}`;
