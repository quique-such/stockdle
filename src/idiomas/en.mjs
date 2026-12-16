/** El juego en inglés: sus textos y sus empresas, para la página y para la partida. */
import CIFRAS from '../data/cifras.json';
import INGLES from '../../datos/ingles.json';
import UNIVERSO from '../../datos/universo.json';
import { juntaEmpresas } from '../lib/juego.mjs';

export { default as t } from '../textos/en.mjs';
export const empresas = juntaEmpresas(UNIVERSO, CIFRAS, INGLES);
