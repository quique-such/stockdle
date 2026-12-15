/**
 * Cómo se convierte lo que da Yahoo Finance en una empresa del juego. Sin red:
 * lo usan scripts/traer-datos.mjs y los tests.
 *
 * Por empresa, dos respuestas:
 *   · el gráfico semanal de cinco años, con sus dividendos (`chart`)
 *   · las acciones en circulación (`timeseries`), para la capitalización
 * y, una vez por ejecución, los cambios del euro.
 *
 * Lo que no cambia de un día para otro (sector, país, sede…) va escrito a
 * mano en datos/universo.json.
 */
import { PAISES, SECTORES } from './juego.mjs';

/** Puntos del gráfico: uno cada dos semanas. Más no se distingue en 560 px. */
export const PUNTOS = 130;

/** Semanas de cotización mínimas: el gráfico es de cinco años, y uno más corto se vería distinto. */
const MINIMO_SEMANAS = 240;

/** Si el último cierre es más viejo que esto, la serie está parada y el «hoy» del gráfico mentiría. */
const DIAS_SIN_COTIZAR = 10;

/** Por encima de esto, la rentabilidad por dividendo es casi seguro un dato roto. */
export const DIVIDENDO_MAXIMO = 20;

/** La divisa en la que cotiza → el par que la pasa a euros. */
export const PAR = { USD: 'EURUSD', CHF: 'EURCHF', DKK: 'EURDKK', GBP: 'EURGBP' };

/** Los cierres semanales de un `chart` de Yahoo, de viejo a nuevo y sin puntos rotos. */
export function serieDe(grafico) {
  const r = grafico?.chart?.result?.[0], cierres = r?.indicators?.quote?.[0]?.close;
  if (!Array.isArray(r?.timestamp) || !Array.isArray(cierres)) throw new Error('el gráfico no trae cierres');
  return r.timestamp
    .map((t, i) => ({ t: t * 1000, precio: cierres[i] }))
    .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.precio) && p.precio > 0)
    .sort((a, b) => a.t - b.t);
}

/** `n` puntos repartidos a lo largo de la serie, el primero y el último incluidos, en base 1. */
export function reduce(serie, n = PUNTOS) {
  const base = serie[0].precio;
  return Array.from({ length: n }, (_, i) => Math.round((serie[Math.round((i * (serie.length - 1)) / (n - 1))].precio / base) * 1e4) / 1e4);
}

/** Lo repartido en los últimos 365 días, en la unidad en la que cotiza. */
export function dividendoAnual(grafico, ahora = new Date()) {
  const pagos = Object.values(grafico?.chart?.result?.[0]?.events?.dividends ?? {});
  const desde = ahora.getTime() - 365 * 864e5;
  return pagos.filter((p) => p.date * 1000 > desde && p.amount > 0).reduce((s, p) => s + p.amount, 0);
}

/** Las acciones en circulación más recientes de un `timeseries` de Yahoo, o null. */
export function accionesDe(series) {
  const filas = (series?.timeseries?.result ?? []).flatMap((r) => r[r.meta?.type?.[0]] ?? []).filter((f) => f?.reportedValue?.raw > 0);
  filas.sort((a, b) => a.asOfDate.localeCompare(b.asOfDate));
  return filas.at(-1)?.reportedValue.raw ?? null;
}

/** El último precio de un par de divisas (`EURUSD=X`): unidades de la divisa por euro. */
export function cambioDe(grafico) {
  const precio = grafico?.chart?.result?.[0]?.meta?.regularMarketPrice;
  if (!(precio > 0)) throw new Error('sin cambio');
  return precio;
}

/**
 * La empresa del juego a partir de su entrada del universo (lo escrito a mano)
 * y lo que devuelve Yahoo. LANZA si falta algo o algo no se puede comparar:
 * una casilla calculada con un dato inventado da una pista falsa.
 */
export function empresaDesde(u, grafico, series, cambios, ahora = new Date()) {
  const fallo = (m) => { throw new Error(`${u.simbolo}: ${m}`); };
  if (!SECTORES.includes(u.sector)) fallo(`sector desconocido «${u.sector}» (añádelo a SECTORES en src/lib/juego.mjs)`);
  if (!PAISES[u.pais]) fallo(`país sin nombre «${u.pais}» (añádelo a PAISES en src/lib/juego.mjs)`);
  const serie = serieDe(grafico);
  if (serie.length < MINIMO_SEMANAS) fallo(`solo ${serie.length} semanas de cotización`);
  const ultimo = serie.at(-1);
  if ((ahora - ultimo.t) / 864e5 > DIAS_SIN_COTIZAR) fallo(`el último cierre es del ${fecha(ultimo.t)}: la serie está parada`);

  /* Londres cotiza en peniques (GBp): el dividendo también, así que su cociente no cambia; la capitalización sí. */
  const divisa = grafico.chart.result[0].meta.currency;
  const peniques = divisa === 'GBp', moneda = peniques ? 'GBP' : divisa;
  const par = moneda === 'EUR' ? null : PAR[moneda] ?? fallo(`divisa sin cambio «${divisa}»`);
  if (par && !(cambios[par] > 0)) fallo(`sin el cambio ${par}`);

  const acciones = u.acciones ?? accionesDe(series);
  if (!(acciones > 0)) fallo('sin acciones en circulación (ponlas a mano en «acciones»)');
  const capEur = (acciones * ultimo.precio) / (peniques ? 100 : 1) / (par ? cambios[par] : 1);

  const div = (dividendoAnual(grafico, ahora) / ultimo.precio) * 100;
  if (div > DIVIDENDO_MAXIMO) fallo(`rentabilidad por dividendo de ${div.toFixed(1)} %: revisa el dato`);

  return {
    nombre: u.nombre, ticker: u.ticker, sector: u.sector, pais: u.pais,
    cap: Math.round(capEur / 1e8) / 10, // miles de millones de euros, con un decimal
    div: Math.round(div * 100) / 100,   // %
    salida: u.salida, empleados: u.empleados, sede: u.sede, historia: u.historia,
    desde: fecha(serie[0].t), hasta: fecha(ultimo.t),
    serie: reduce(serie),
  };
}

const fecha = (t) => new Date(t).toISOString().slice(0, 10);
