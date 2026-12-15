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
 * queda con los datos que ya tenía. Sin datos anteriores de esa empresa, el
 * script falla en vez de dejar el hueco.
 *
 * La conversión está en src/lib/datos.mjs.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { PAR, cambioDe, empresaDesde } from '../src/lib/datos.mjs';

const YAHOO = 'https://query1.finance.yahoo.com';
const UNIVERSO = new URL('../datos/universo.json', import.meta.url);
const SALIDA = new URL('../src/data/empresas.json', import.meta.url);
const PAUSA = 400; // ms entre peticiones
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** Pide con reintentos y cada vez más espera: Yahoo contesta 429 si se le pide seguido. */
async function pide(ruta, intentos = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`${YAHOO}${ruta}`, { headers: { 'user-agent': 'cotizadle-datos/1.0' }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      return await res.json();
    } catch (e) {
      if (i >= intentos) throw new Error(`${ruta.split('?')[0]}: ${e.message}`);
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
  try { anteriores = new Map(JSON.parse(await readFile(SALIDA, 'utf8')).empresas.map((e) => [e.ticker, e])); } catch { /* primera vez */ }

  const cambios = {};
  for (const par of new Set(Object.values(PAR))) cambios[par] = cambioDe(await grafico(`${par}=X`));

  /* Con tickers en la línea de órdenes, solo se piden esos. */
  const solo = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const empresas = [], fallos = [];
  for (const u of universo) {
    if (solo.length && !solo.includes(u.ticker) && anteriores.has(u.ticker)) { empresas.push(anteriores.get(u.ticker)); continue; }
    try {
      const g = await grafico(u.simbolo);
      const e = empresaDesde(u, g, u.acciones ? null : await acciones(u.simbolo), cambios);
      empresas.push(e);
      console.log(`  ${u.simbolo.padEnd(10)} ${String(e.cap).padStart(7)} mM€  ${e.div.toFixed(2).padStart(5)} %  ${e.desde} a ${e.hasta}`);
    } catch (e) {
      const anterior = anteriores.get(u.ticker);
      fallos.push(`${e.message}${anterior ? ' (se queda con los datos anteriores)' : ''}`);
      if (anterior) empresas.push(anterior);
    }
  }
  fallos.forEach((f) => console.error(`  ✗ ${f}`));
  if (empresas.length < universo.length) throw new Error(`faltan ${universo.length - empresas.length} empresas y no hay datos anteriores de ellas`);

  const salida = { generado: new Date().toISOString(), fuente: 'Yahoo Finance', cambios, empresas };
  await writeFile(SALIDA, `${JSON.stringify(salida)}\n`, 'utf8');
  console.log(`\n${empresas.length} empresas en src/data/empresas.json (${Math.round(JSON.stringify(salida).length / 1024)} KB), ${fallos.length} con los datos anteriores`);
}

/** El gráfico de este fichero termina el día que se generó: pasado un mes, avisa. */
async function verifica() {
  const { generado } = JSON.parse(await readFile(SALIDA, 'utf8'));
  const dias = (Date.now() - Date.parse(generado)) / 864e5;
  console.log(`generado hace ${dias.toFixed(1)} días (${generado})`);
  if (dias > 30) {
    console.error('Tiene más de 30 días. Corre `npm run datos`.');
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal().catch((e) => { console.error(`✗ ${e.message}`); process.exit(1); });
}
