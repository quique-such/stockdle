/**
 * Trae de Yahoo Finance lo que cambia de cada empresa del universo
 * (datos/universo.json) y escribe `src/data/empresas.json`, lo que va dentro
 * de la página.
 *
 *   node scripts/traer-datos.mjs              # trae todo
 *   node scripts/traer-datos.mjs ITX SAN      # solo esas; el resto se queda como estaba
 *   node scripts/traer-datos.mjs --verificar  # ¿está el fichero fresco?
 *
 * Yahoo no publica estas direcciones como una API: pueden cambiar o dejar de
 * contestar. Por eso va despacio y de una en una, y una empresa que falla se
 * queda con los datos que ya tenía. Sin datos anteriores de esa empresa, o si
 * fallan varias seguidas, el script falla sin escribir nada. Si falla alguna
 * suelta, escribe el resto y termina con error, para que se note.
 *
 * La conversión está en src/lib/datos.mjs.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { PAR, cambioDe, empresaDesde } from '../src/lib/datos.mjs';
import { empresaValida } from '../src/lib/juego.mjs';

const YAHOO = 'https://query1.finance.yahoo.com';
const UNIVERSO = new URL('../datos/universo.json', import.meta.url);
const SALIDA = new URL('../src/data/empresas.json', import.meta.url);
const PAUSA = 400; // ms entre peticiones
const FALLOS_SEGUIDOS = 5; // con tantas empresas seguidas sin datos, es Yahoo el que no contesta
const DIAS_FRESCO = 30;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** Pide con reintentos y cada vez más espera: Yahoo contesta 429 si se le pide seguido. Un 404 no se reintenta: volverá a ser un 404. */
async function pide(ruta, intentos = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`${YAHOO}${ruta}`, { headers: { 'user-agent': 'stockdle-datos/1.0' }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw Object.assign(new Error(`${res.status} ${res.statusText}`), { definitivo: res.status !== 429 && res.status < 500 });
      return await res.json();
    } catch (e) {
      if (e.definitivo || i >= intentos) throw new Error(`${ruta.split('?')[0]}: ${e.message}`);
      await espera(5000 * i);
    } finally {
      await espera(PAUSA);
    }
  }
}

const grafico = (simbolo) => pide(`/v8/finance/chart/${encodeURIComponent(simbolo)}?range=5y&interval=1wk&events=div`);
function acciones(simbolo) {
  const ahora = Math.floor(Date.now() / 1000), s = encodeURIComponent(simbolo);
  return pide(`/ws/fundamentals-timeseries/v1/finance/timeseries/${s}?symbol=${s}&type=quarterlyOrdinarySharesNumber,annualOrdinarySharesNumber&period1=${ahora - 800 * 86400}&period2=${ahora}`);
}

async function principal() {
  if (process.argv.includes('--verificar')) return verifica();
  const { empresas: universo } = JSON.parse(await readFile(UNIVERSO, 'utf8'));
  let anteriores = new Map();
  try { anteriores = new Map(JSON.parse(await readFile(SALIDA, 'utf8')).empresas.map((e) => [e.ticker, e])); } catch (e) { if (e.code !== 'ENOENT') throw e; } // solo si aún no existe

  const cambios = {};
  for (const par of new Set(Object.values(PAR))) cambios[par] = cambioDe(await grafico(`${par}=X`));

  /* Con tickers en la línea de órdenes, solo se piden esos. */
  const solo = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const empresas = [], fallos = [], avisos = [];
  let seguidos = 0;
  for (const u of universo) {
    if (solo.length && !solo.includes(u.ticker) && anteriores.has(u.ticker)) { empresas.push(anteriores.get(u.ticker)); continue; }
    try {
      const g = await grafico(u.simbolo);
      const e = empresaDesde(u, g, u.acciones ? null : await acciones(u.simbolo), cambios, new Date(), (a) => avisos.push(a));
      empresas.push(e);
      console.log(`  ${u.simbolo.padEnd(10)} ${String(e.cap).padStart(7)} mM€  ${e.div.toFixed(2).padStart(5)} %  ${e.desde} a ${e.hasta}`);
      seguidos = 0;
    } catch (e) {
      if (++seguidos >= FALLOS_SEGUIDOS) throw new Error(`${FALLOS_SEGUIDOS} empresas seguidas sin datos (la última: ${e.message}). No se escribe nada`);
      const anterior = anteriores.get(u.ticker);
      fallos.push(`${e.message}${anterior ? ' (se queda con los datos anteriores)' : ''}`);
      if (anterior) empresas.push(anterior);
    }
  }
  avisos.forEach((a) => console.warn(`  ! ${a}`));
  /* En GitHub, también en la página de la ejecución. Juntos, porque solo enseña diez por paso. */
  if (process.env.GITHUB_ACTIONS && avisos.length) console.log(`::warning title=Dividendos por revisar::${avisos.join('%0A')}`);
  fallos.forEach((f) => console.error(`  ✗ ${f}`));
  if (empresas.length < universo.length) throw new Error(`faltan ${universo.length - empresas.length} empresas y no hay datos anteriores de ellas`);
  const rotas = empresas.filter((e) => !empresaValida(e)).map((e) => e.ticker);
  if (rotas.length) throw new Error(`empresas con datos que la página no puede pintar: ${rotas.join(', ')}`);

  const salida = { generado: new Date().toISOString(), fuente: 'Yahoo Finance', cambios, empresas };
  await writeFile(SALIDA, `${JSON.stringify(salida)}\n`, 'utf8');
  console.log(`\n${empresas.length} empresas en src/data/empresas.json (${Math.round(JSON.stringify(salida).length / 1024)} KB), ${fallos.length} con los datos anteriores`);
  frescura(empresas);
  if (fallos.length) process.exitCode = 1; // lo bueno ya está escrito, pero hay algo que mirar
}

/** El «hoy» de cada gráfico es su último cierre. Dice cuál es el más viejo y devuelve si pasa de un mes. */
function frescura(empresas) {
  const vieja = empresas.reduce((a, e) => (e.hasta < a.hasta ? e : a));
  const dias = Math.floor((Date.now() - Date.parse(vieja.hasta)) / 864e5);
  console.log(`El gráfico más viejo es el de ${vieja.nombre}: acaba el ${vieja.hasta}, hace ${dias} días`);
  return dias > DIAS_FRESCO;
}

async function verifica() {
  if (frescura(JSON.parse(await readFile(SALIDA, 'utf8')).empresas)) {
    console.error(`Tiene más de ${DIAS_FRESCO} días. Corre \`npm run datos\`.`);
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal().catch((e) => { console.error(`✗ ${e.message}`); process.exit(1); });
}
