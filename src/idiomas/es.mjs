/** El juego en español: sus textos y sus empresas, para la página y para la partida. */
import CIFRAS from '../data/cifras.json';
import TEXTOS from '../../datos/es.json';
import UNIVERSO from '../../datos/universo.json';
import { juntaEmpresas } from '../lib/juego.mjs';

export { default as t } from '../textos/es.mjs';
export const empresas = juntaEmpresas(UNIVERSO, CIFRAS, TEXTOS);
