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

/** Semanas con cierre mínimas, por si a la serie le faltan muchas por el medio. */
const MINIMO_SEMANAS = 240;

/** Entre qué años tiene que cubrir la serie: el gráfico es de cinco, y uno más corto se vería distinto. */
export const ANOS = [4.9, 5.1];

/** Los años que hay entre dos fechas (aaaa-mm-dd). */
export const anosEntre = (desde, hasta) => (Date.parse(hasta) - Date.parse(desde)) / (365.25 * 864e5);

/**
 * Si la última semana del gráfico empezó hace más que esto, la serie está
 * parada y el «hoy» del gráfico mentiría. Cada punto lleva la fecha del lunes
 * de su semana, y la semana en curso a veces tarda en llegar: son los 7 días
 * de esa semana y 10 de margen.
 */
const DIAS_SIN_COTIZAR = 17;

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

/** `n` puntos repartidos a lo largo de la serie, el primero y el último incluidos, en base 1 y con tres decimales (en 200 px de alto, el cuarto no se ve). */
export function reduce(serie, n = PUNTOS) {
  const base = serie[0].precio;
  return Array.from({ length: n }, (_, i) => Math.round((serie[Math.round((i * (serie.length - 1)) / (n - 1))].precio / base) * 1e3) / 1e3);
}

const DIA = 864e5;

/**
 * Un año de dividendos son los pagos de los 300 días que acaban en el último
 * pago. Caben cuatro trimestrales (el más viejo, a unos 273 días) y se queda
 * fuera el mismo pago del año anterior aunque este año se haya adelantado dos
 * meses. No vale para quien pague cada mes: en el juego no hay ninguna.
 */
const ANO_DE_PAGOS = 300;

/** Si el último pago es más viejo que esto, la empresa ha dejado de repartir. Hasta el doble se avisa: puede que solo falte el dato. */
const DIVIDENDO_CADUCADO = 400;

/** Días que puede retrasarse un pago sobre lo habitual sin que haya que avisar. */
const MARGEN_DE_PAGO = 45;

/** Los pagos del año que acaba en el pago `ultimo`. */
const anoHasta = (pagos, ultimo) => (ultimo ? pagos.filter((p) => p.t <= ultimo.t && p.t > ultimo.t - ANO_DE_PAGOS * DIA) : []);

/**
 * Lo repartido en el último año, en la unidad en la que cotiza, y la
 * `diferencia` de pagos con el año anterior. Con menos pagos, puede que a
 * Yahoo le falte alguno y la rentabilidad salga baja; con más, que haya uno
 * extraordinario o que algo se cuente dos veces. Las dos cosas hay que mirarlas.
 * `caducado`: repartía hasta hace poco y ya no hay pagos recientes.
 * `atrasado`: el siguiente pago ya tendría que haber llegado; se sigue contando
 * el último año, pero puede que haya dejado de repartir.
 */
export function dividendoAnual(grafico, ahora = new Date()) {
  const pagos = Object.values(grafico?.chart?.result?.[0]?.events?.dividends ?? {})
    .filter((p) => p.amount > 0).map((p) => ({ t: p.date * 1000, importe: p.amount })).sort((a, b) => a.t - b.t);
  const ultimo = pagos.at(-1);
  const sinPagar = ultimo ? (ahora - ultimo.t) / DIA : Infinity;
  if (sinPagar > DIVIDENDO_CADUCADO) return { importe: 0, diferencia: 0, caducado: sinPagar <= 2 * DIVIDENDO_CADUCADO };
  const este = anoHasta(pagos, ultimo), anterior = anoHasta(pagos, pagos.findLast((p) => p.t <= ultimo.t - ANO_DE_PAGOS * DIA));
  /* Lo normal entre dos pagos, por los últimos: si del último hace bastante más, puede que haya dejado de repartir. */
  const huecos = pagos.slice(-5).map((p, i, v) => (i ? (p.t - v[i - 1].t) / DIA : 0)).slice(1).sort((a, b) => a - b);
  const atrasado = huecos.length > 0 && sinPagar > huecos[Math.floor(huecos.length / 2)] + MARGEN_DE_PAGO;
  return { importe: este.reduce((s, p) => s + p.importe, 0), diferencia: anterior.length ? este.length - anterior.length : 0, atrasado };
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
 * una casilla calculada con un dato inventado da una pista falsa. Lo dudoso
 * pero publicable se lo dice a `avisa`.
 */
export function empresaDesde(u, grafico, series, cambios, ahora = new Date(), avisa = () => {}) {
  const fallo = (m) => { throw new Error(`${u.simbolo}: ${m}`); };
  if (!SECTORES.includes(u.sector)) fallo(`sector desconocido «${u.sector}» (añádelo a SECTORES en src/lib/juego.mjs)`);
  if (!PAISES[u.pais]) fallo(`país desconocido «${u.pais}» (añádelo a PAISES en src/lib/juego.mjs y su nombre a src/textos/)`);
  const serie = serieDe(grafico);
  if (serie.length < MINIMO_SEMANAS) fallo(`solo ${serie.length} semanas de cotización`);
  const ultimo = serie.at(-1), anos = anosEntre(fecha(serie[0].t), fecha(ultimo.t));
  if (anos < ANOS[0] || anos > ANOS[1]) fallo(`la serie es de ${anos.toFixed(1)} años y el gráfico es de cinco`);
  if ((ahora - ultimo.t) / DIA > DIAS_SIN_COTIZAR) fallo(`la última semana es la del ${fecha(ultimo.t)}: la serie está parada`);

  /* Londres cotiza en peniques (GBp): el dividendo también, así que su cociente no cambia; la capitalización sí. */
  const divisa = grafico.chart.result[0].meta.currency;
  const peniques = divisa === 'GBp', moneda = peniques ? 'GBP' : divisa;
  const par = moneda === 'EUR' ? null : PAR[moneda] ?? fallo(`divisa sin cambio «${divisa}»`);
  if (par && !(cambios[par] > 0)) fallo(`sin el cambio ${par}`);

  const acciones = u.acciones ?? accionesDe(series);
  if (!(acciones > 0)) fallo('sin acciones en circulación (ponlas a mano en «acciones»)');
  const capEur = (acciones * ultimo.precio) / (peniques ? 100 : 1) / (par ? cambios[par] : 1);

  const { importe, diferencia, caducado, atrasado } = u.dividendo == null ? dividendoAnual(grafico, ahora) : { importe: u.dividendo, diferencia: 0 };
  if (atrasado) avisa(`${u.simbolo}: lleva más de lo habitual sin repartir dividendo y se le cuenta el del último año; si ha dejado de repartir, pon «dividendo»: 0`);
  if (caducado) avisa(`${u.simbolo}: su último dividendo tiene más de ${DIVIDENDO_CADUCADO} días y sale con un 0 %; si sigue repartiendo, pon el importe anual a mano en «dividendo»`);
  const n = Math.abs(diferencia), pagos = `${n} pago${n > 1 ? 's' : ''} de dividendo`;
  if (diferencia < 0) avisa(`${u.simbolo}: ${pagos} menos que el año anterior; si a Yahoo le falta alguno, pon el importe anual a mano en «dividendo»`);
  if (diferencia > 0) avisa(`${u.simbolo}: ${pagos} más que el año anterior; si no es un pago extraordinario, pon el importe anual a mano en «dividendo»`);
  const div = (importe / ultimo.precio) * 100;
  if (div > DIVIDENDO_MAXIMO) fallo(`rentabilidad por dividendo de ${div.toFixed(1)} %: revisa el dato`);

  return {
    nombre: u.nombre, ticker: u.ticker, sector: u.sector, pais: u.pais,
    cap: Math.round(capEur / 1e8) / 10, // miles de millones de euros, con un decimal
    div: Math.round(div * 100) / 100,   // %
    salida: u.salida, sede: u.sede, hace: u.hace, historia: u.historia, ...(u.alias ? { alias: u.alias } : {}),
    desde: fecha(serie[0].t), hasta: fecha(ultimo.t),
    serie: reduce(serie),
  };
}

const fecha = (t) => new Date(t).toISOString().slice(0, 10);
