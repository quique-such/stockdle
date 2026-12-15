/**
 * Escribe `datos/calendario.json`: qué empresa toca cada día.
 *
 *   node scripts/ampliar-calendario.mjs             # hasta dentro de 400 días
 *   node scripts/ampliar-calendario.mjs 2028-12-31  # hasta esa fecha
 *
 * Nunca lo acorta: si ya llega más lejos, se queda con lo que tiene.
 *
 * Por qué un fichero y no una fórmula
 * ═══════════════════════════════════
 * Con una fórmula sobre la lista de empresas, añadir o quitar una cambia la
 * empresa de los días ya jugados: lo guardado en cada navegador y los retos
 * ya compartidos se juzgarían contra otra empresa.
 *
 * Las reglas
 * ══════════
 *   · Los días ya servidos, y los de la semana que viene, NO se tocan nunca
 *     (`congelado`). El resto se rehace en cada ejecución: así una empresa
 *     nueva entra sin descuadrar nada.
 *   · Una empresa no vuelve a salir hasta pasados `separacion` días.
 *   · Mismo resultado en cualquier máquina: el azar va con semilla por día.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { numeroDelDia } from '../src/lib/juego.mjs';

/** Días por delante de hoy que tampoco se tocan: entre rehacer el calendario y publicarlo pueden pasar unos días. */
const MARGEN = 7;

/** Sin fecha en la línea de órdenes, hasta dónde llega el calendario contando desde hoy. */
const POR_DELANTE = 400;

/** Días mínimos entre dos apariciones de la misma empresa: el universo menos un margen para poder elegir. */
export const separacion = (n) => Math.max(1, n - 8);

const UNIVERSO = new URL('../datos/universo.json', import.meta.url);
const CALENDARIO = new URL('../datos/calendario.json', import.meta.url);

/** Generador con semilla: el mismo calendario sale igual en cualquier máquina. */
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Los `hasta` primeros días: los `congelados` primeros de `dias` tal cual, y
 * el resto elegidos día a día entre las empresas que no han salido en los
 * últimos `separacion` días.
 */
export function amplia(dias, tickers, hasta, { congelados = 0 } = {}) {
  const fijos = dias.slice(0, congelados);
  const fuera = [...new Set(fijos)].filter((t) => !tickers.includes(t));
  if (fuera.length) throw new Error(`el calendario nombra tickers que ya no están en el universo: ${fuera.join(', ')}`);
  const sep = separacion(tickers.length);
  const nuevos = [...fijos];
  for (let no = nuevos.length + 1; no <= hasta; no++) {
    const recientes = new Set(nuevos.slice(-sep));
    let posibles = tickers.filter((t) => !recientes.has(t));
    if (!posibles.length) posibles = tickers.filter((t) => t !== nuevos.at(-1)); // no debería pasar
    nuevos.push(posibles[Math.floor(azar(no)() * posibles.length)]);
  }
  return nuevos;
}

async function principal() {
  const hasta = process.argv[2] ? numeroDelDia(new Date(`${process.argv[2]}T12:00:00Z`)) : numeroDelDia() + POR_DELANTE;
  const { empresas } = JSON.parse(await readFile(UNIVERSO, 'utf8'));
  let actual = { dias: [], congelado: 0 };
  /* Solo si no existe: con un fichero roto (un merge a medias) hay que parar, no rehacer los días ya jugados. */
  try { actual = JSON.parse(await readFile(CALENDARIO, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  /* Lo que ya estaba congelado, más lo que se haya servido desde entonces y lo que se servirá antes de que esto se publique. */
  const servidos = numeroDelDia() + MARGEN;
  const congelados = Math.min(actual.dias.length, Math.max(actual.congelado ?? 0, servidos));
  const dias = amplia(actual.dias, empresas.map((e) => e.ticker), Math.max(hasta, actual.dias.length), { congelados });
  const congelado = Math.max(congelados, Math.min(dias.length, servidos));
  await writeFile(CALENDARIO, `${JSON.stringify({
    _leeme: 'dias[0] es la partida nº 1 (1-dic-2026). Lo escribe scripts/ampliar-calendario.mjs: los «congelado» primeros días ya se han servido y no cambian nunca; el resto se puede rehacer.',
    congelado,
    dias,
  })}\n`);
  console.log(`✓ datos/calendario.json: ${dias.length} días, ${congelado} congelados`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal().catch((e) => { console.error(`✗ ${e.message}`); process.exit(1); });
}
