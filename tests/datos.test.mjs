/**
 * Lo que trae scripts/traer-datos.mjs (src/data/cifras.json) y el universo
 * escrito a mano (datos/universo.json). Sin red: se lee el fichero generado,
 * que es lo que se publica.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAISES, SECTORES, claves, empresaDelDia, empresaValida, juntaEmpresas, normaliza, numeroDelDia } from '../src/lib/juego.mjs';
import { amplia, separacion } from '../scripts/ampliar-calendario.mjs';
import { ANOS, DIVIDENDO_MAXIMO, PUNTOS, anosEntre, accionesDe, cifrasDe, dividendoAnual, reduce, serieDe } from '../src/lib/datos.mjs';

const lee = (r) => JSON.parse(readFileSync(new URL(`../${r}`, import.meta.url), 'utf8'));
const UNIVERSO = lee('datos/universo.json'), CIFRAS = lee('src/data/cifras.json');
const TEXTOS = { es: lee('datos/es.json'), en: lee('datos/en.json') };
const empresas = juntaEmpresas(UNIVERSO, CIFRAS, TEXTOS.es), todas = [...empresas, ...juntaEmpresas(UNIVERSO, CIFRAS, TEXTOS.en)];
const simbolos = UNIVERSO.empresas.map((u) => u.simbolo);

test('cada empresa del universo tiene sus cifras, y no sobra ninguna (si falla: npm run datos)', () => {
  assert.deepEqual(Object.keys(CIFRAS.empresas).sort(), [...simbolos].sort());
  assert.equal(new Set(empresas.map((e) => e.ticker)).size, empresas.length, 'tickers únicos');
  assert.equal(new Set(empresas.map((e) => e.nombre)).size, empresas.length, 'nombres únicos');
});

test('cada empresa trae lo que pintan las casillas y el resultado', () => {
  for (const e of todas) {
    assert.ok(SECTORES.includes(e.sector), `${e.ticker}: sector ${e.sector}`);
    assert.ok(PAISES[e.pais], `${e.ticker}: país ${e.pais}`);
    assert.ok(e.cap > 0, `${e.ticker}: capitalización`);
    assert.ok(e.div >= 0 && e.div <= DIVIDENDO_MAXIMO, `${e.ticker}: dividendo ${e.div}`);
    assert.ok(Number.isInteger(e.salida) && e.salida > 1800 && e.salida <= 2026, `${e.ticker}: salida`);
    assert.ok(e.historia.length > 40, `${e.ticker}: historia`);
    assert.ok(typeof e.sede === 'string' && e.sede.length > 2, `${e.ticker}: sede (pista del intento 3)`);
  }
});

test('la pista de a qué se dedica cabe en un móvil y no desvela el nombre', () => {
  for (const e of todas) {
    assert.ok(typeof e.hace === 'string' && e.hace.length > 5 && e.hace.length <= 60, `${e.ticker}: «${e.hace}»`);
    const k = claves(e), hace = normaliza(e.hace);
    /* «banco» lo dice cualquiera. */
    const dicho = [k.nombre, ...k.alias, ...k.palabras].filter((n) => n !== 'banco' && hace.includes(n));
    assert.deepEqual(dicho, [], `${e.ticker}: «${e.hace}»`);
  }
});

test('cada empresa tiene sus textos en los dos idiomas, y no sobra ninguno', () => {
  for (const [idioma, { empresas: textos }] of Object.entries(TEXTOS)) assert.deepEqual(Object.keys(textos).sort(), [...simbolos].sort(), idioma);
  const es = TEXTOS.es.empresas, en = TEXTOS.en.empresas, ciudades = {};
  for (const s of simbolos) {
    assert.notEqual(es[s].hace, en[s].hace, `${s}: a qué se dedica, sin traducir`);
    assert.notEqual(es[s].historia, en[s].historia, `${s}: historia sin traducir`);
    /* Muchas ciudades se escriben igual: lo que no puede ser es que «Londres» sea «London» en una empresa y «Londres» en otra. */
    assert.equal(en[s].sede, ciudades[es[s].sede] ??= en[s].sede, `${s}: sede`);
  }
});

test('cada gráfico tiene sus puntos, en base 1 y con cinco años de historia', () => {
  for (const e of empresas) {
    assert.equal(e.serie.length, PUNTOS, e.ticker);
    assert.equal(e.serie[0], 1, e.ticker);
    assert.ok(e.serie.every((v) => Number.isFinite(v) && v > 0), e.ticker);
    const anos = anosEntre(e.desde, e.hasta);
    assert.ok(anos >= ANOS[0] && anos <= ANOS[1], `${e.ticker}: ${anos.toFixed(2)} años`);
  }
});

const { dias: calendario, congelado } = lee('datos/calendario.json');

test('el calendario fijo solo nombra empresas del universo', () => {
  const tickers = new Set(empresas.map((e) => e.ticker));
  assert.deepEqual(calendario.filter((t) => !tickers.has(t)), []);
});

test('el calendario fijo llega por lo menos a dentro de 60 días (si falla: npm run calendario)', () => {
  assert.ok(calendario.length >= numeroDelDia() + 60, `acaba en el día ${calendario.length}`);
});

test('en los días aún no congelados del calendario, una empresa no vuelve a salir hasta pasados los días de separación', () => {
  /* Los congelados se sortearon con el universo de entonces, quizá más pequeño: ya no se pueden rehacer ni se les exige la separación de hoy. */
  const sep = separacion(empresas.length), ultima = {};
  calendario.forEach((t, i) => {
    if (t in ultima && i >= congelado) assert.ok(i - ultima[t] >= sep, `${t}: días ${ultima[t] + 1} y ${i + 1}`);
    ultima[t] = i;
  });
});

test('ampliar no toca los días congelados, y una empresa nueva entra en los demás', () => {
  const tickers = empresas.map((e) => e.ticker);
  const congelados = 10;
  const otro = amplia(calendario, [...tickers, 'NUEVA'], calendario.length + 100, { congelados });
  assert.deepEqual(otro.slice(0, congelados), calendario.slice(0, congelados));
  assert.ok(otro.includes('NUEVA'));
  assert.equal(otro.length, calendario.length + 100);
  assert.throws(() => amplia(calendario, tickers.filter((t) => t !== calendario[0]), 30, { congelados }), /ya no están en el universo/);
  assert.deepEqual(amplia(calendario, tickers, calendario.length, { congelados }), amplia(calendario, tickers, calendario.length, { congelados }), 'mismo resultado cada vez');
});

test('la empresa del día sale del calendario fijo', () => {
  assert.equal(empresaDelDia(1, empresas, calendario).ticker, calendario[0]);
  assert.ok(calendario.every((_, i) => empresaDelDia(i + 1, empresas, calendario)), 'todos los días tienen empresa');
});

/** Un `chart` de Yahoo: `n` cierres semanales que acaban en `hasta`, con sus dividendos. */
const grafico = (n, hasta, { divisa = 'USD', dividendos = [] } = {}) => {
  const fin = Date.parse(hasta) / 1000, timestamp = Array.from({ length: n }, (_, i) => fin - (n - 1 - i) * 7 * 86400);
  return { chart: { result: [{
    meta: { currency: divisa },
    timestamp,
    indicators: { quote: [{ close: timestamp.map((_, i) => (i === n - 1 ? 100 : 50 + i / 10)) }] },
    events: { dividends: Object.fromEntries(dividendos.map(([fecha, amount]) => [fecha, { amount, date: Date.parse(fecha) / 1000 }])) },
  }] } };
};
const series = (...filas) => ({ timeseries: { result: [{ meta: { type: ['quarterlyOrdinarySharesNumber'] }, quarterlyOrdinarySharesNumber: filas.map(([asOfDate, raw]) => ({ asOfDate, reportedValue: { raw } })) }] } });

test('los cierres llegan con huecos y sin orden: se ordenan y se limpian', () => {
  const g = { chart: { result: [{ timestamp: [300, 100, 200, 400], indicators: { quote: [{ close: [3, 1, null, 0] }] } }] } };
  assert.deepEqual(serieDe(g), [{ t: 100000, precio: 1 }, { t: 300000, precio: 3 }]);
  assert.throws(() => serieDe({}), /no trae cierres/);
});

test('el dividendo es lo repartido en el año que acaba en el último pago', () => {
  const ahora = new Date('2026-12-15T00:00:00Z'), div = (...dividendos) => dividendoAnual(grafico(261, '2026-12-14', { dividendos }), ahora);
  assert.deepEqual(div(['2025-05-14', 2], ['2026-05-06', 2.2]), { importe: 2.2, diferencia: 0, atrasado: false }, 'un pago anual que se adelanta unos días no cuenta dos veces');
  assert.deepEqual(dividendoAnual(grafico(261, '2026-05-10', { dividendos: [['2025-05-14', 2], ['2026-05-06', 2.2]] }), new Date('2026-05-10T00:00:00Z')).importe, 2.2, 'ni justo después de pagarlo');
  assert.deepEqual(div(['2024-12-02', 1], ['2025-03-03', 1], ['2025-06-02', 1], ['2025-09-01', 1], ['2025-12-01', 1], ['2026-03-02', 1], ['2026-06-01', 1], ['2026-09-01', 1.5]), { importe: 4.5, diferencia: 0, atrasado: false }, 'cuatro trimestrales, no cinco');
  assert.deepEqual(div(['2025-09-01', 1], ['2025-12-01', 1], ['2026-03-02', 1], ['2026-05-04', 6], ['2026-06-01', 1], ['2026-09-01', 1]), { importe: 10, diferencia: 4, atrasado: false }, 'un extraordinario cuenta, y un año con más pagos que el anterior se avisa');
  assert.deepEqual(div(), { importe: 0, diferencia: 0, caducado: false }, 'las que no reparten');
  assert.deepEqual(div(['2024-05-05', 3], ['2025-05-05', 3]), { importe: 0, diferencia: 0, caducado: true }, 'la que repartía hasta hace poco: un 0 %, pero se avisa');
  assert.deepEqual(div(['2023-06-01', 3]), { importe: 0, diferencia: 0, caducado: false }, 'la que dejó de repartir hace años');
  assert.deepEqual(div(['2025-04-23', 1.17], ['2025-07-30', 0.74], ['2026-08-07', 0.76]), { importe: 0.76, diferencia: -1, atrasado: false }, 'un pago menos que el año anterior: puede que falte en los datos');
  assert.deepEqual(div(['2024-06-18', 2], ['2025-06-20', 2], ['2026-05-11', 2.1]), { importe: 2.1, diferencia: 0, atrasado: false }, 'ni si se adelanta más de un mes');
  assert.deepEqual(div(['2025-01-30', 1], ['2025-07-10', 2], ['2026-01-30', 1], ['2026-06-05', 2]), { importe: 3, diferencia: 0, atrasado: false }, 'lo mismo con un pago semestral');
  assert.deepEqual(div(['2026-03-02', 1], ['2026-06-01', 1], ['2026-09-01', 1]), { importe: 3, diferencia: 0, atrasado: false }, 'la que empieza a repartir no tiene año anterior con el que comparar');
  assert.deepEqual(div(['2025-02-20', 1], ['2025-05-20', 1], ['2025-08-20', 1], ['2025-11-20', 1]), { importe: 4, diferencia: 0, atrasado: true }, 'pagaba cada trimestre y lleva más de un año sin hacerlo: se avisa');
  assert.equal(div(['2025-12-01', 1], ['2026-03-02', 1], ['2026-06-01', 1], ['2026-09-01', 1]).atrasado, false, 'el trimestral que toca ya, aún en plazo');
});

test('las acciones en circulación son las del dato más reciente', () => {
  assert.equal(accionesDe(series(['2026-07-31', 300], ['2026-01-31', 100], ['2026-04-30', 200])), 300);
  assert.equal(accionesDe({ timeseries: { result: [] } }), null);
  assert.equal(accionesDe(null), null);
});

test('reduce: n puntos, el primero y el último incluidos, en base 1', () => {
  const s = Array.from({ length: 1000 }, (_, i) => ({ precio: 10 + i }));
  const r = reduce(s, 5);
  assert.equal(r.length, 5);
  assert.equal(r[0], 1);
  assert.equal(r[4], 100.9);
  assert.deepEqual(reduce([{ precio: 3 }, { precio: 4 }], 2), [1, 1.333], 'tres decimales');
});

test('una empresa: capitalización en euros, dividendo en % y el gráfico', () => {
  const u = { simbolo: 'X' };
  const ahora = new Date('2026-12-15T00:00:00Z'), cambios = { EURUSD: 1.1, EURGBP: 0.8 };
  const g = grafico(261, '2026-12-14', { dividendos: [['2026-06-01', 2]] });
  const ok = cifrasDe(u, g, series(['2026-07-31', 1.1e9]), cambios, ahora);
  assert.equal(ok.cap, 100, '1.100 millones de acciones a 100 $ son 100.000 millones de euros');
  assert.equal(ok.div, 2);
  assert.equal(ok.serie.length, PUNTOS);
  assert.deepEqual([ok.desde, ok.hasta], ['2021-12-20', '2026-12-14']);
  assert.equal(cifrasDe({ ...u, acciones: 2.2e9 }, g, null, cambios, ahora).cap, 200, 'las acciones a mano mandan');
  const londres = cifrasDe(u, grafico(261, '2026-12-14', { divisa: 'GBp', dividendos: [['2026-06-01', 3]] }), series(['2026-07-31', 8e9]), cambios, ahora);
  assert.equal(londres.cap, 10, 'Londres cotiza en peniques: 8.000 millones de acciones a 100 p son 10.000 millones de euros');
  assert.equal(londres.div, 3, 'y el dividendo, también en peniques, no cambia');
  assert.equal(cifrasDe({ ...u, dividendo: 5 }, g, series(['2026-07-31', 1.1e9]), cambios, ahora).div, 5, 'el dividendo a mano manda');
  const avisos = [];
  cifrasDe(u, grafico(261, '2026-12-14', { dividendos: [['2025-04-23', 1], ['2025-07-30', 1], ['2026-08-07', 1]] }), series(['2026-07-31', 1.1e9]), cambios, ahora, (a) => avisos.push(a));
  assert.match(avisos.join(), /1 pago de dividendo menos/, 'avisa si puede faltar un pago');
  cifrasDe(u, grafico(261, '2026-12-14', { dividendos: [['2025-06-20', 1], ['2026-03-02', 1], ['2026-06-19', 1]] }), series(['2026-07-31', 1.1e9]), cambios, ahora, (a) => avisos.push(a));
  assert.match(avisos[1], /1 pago de dividendo más que el año anterior/, 'y si hay alguno de más');
  assert.equal(cifrasDe(u, grafico(261, '2026-12-14', { dividendos: [['2025-05-05', 3]] }), series(['2026-07-31', 1.1e9]), cambios, ahora, (a) => avisos.push(a)).div, 0);
  assert.match(avisos[2], /último dividendo tiene más de 400 días/, 'y si el último pago ha caducado');
});

test('se rechaza lo que daría una pista falsa: serie parada o corta, dividendo roto, sin acciones o con una divisa desconocida', () => {
  const u = { simbolo: 'X' };
  const ahora = new Date('2026-12-15T00:00:00Z'), cambios = { EURUSD: 1.1 }, s = series(['2026-07-31', 1e9]);
  const g = grafico(261, '2026-12-14');
  assert.equal(cifrasDe(u, g, s, cambios, ahora).div, 0, 'las que no reparten traen 0 (Amazon, Tesla)');
  assert.throws(() => cifrasDe(u, grafico(261, '2026-11-23'), s, cambios, ahora), /parada/);
  assert.equal(cifrasDe(u, grafico(261, '2026-12-07'), s, cambios, ahora).hasta, '2026-12-07', 'la semana en curso puede tardar en llegar: la anterior vale');
  assert.throws(() => cifrasDe(u, grafico(120, '2026-12-14'), s, cambios, ahora), /semanas de cotización/);
  assert.throws(() => cifrasDe(u, grafico(245, '2026-12-14'), s, cambios, ahora), /la serie es de 4\.7 años/, 'lo mismo que exige el test de los datos publicados');
  assert.throws(() => cifrasDe(u, grafico(261, '2026-12-14', { dividendos: [['2026-06-01', 30]] }), s, cambios, ahora), /dividendo/);
  assert.throws(() => cifrasDe(u, g, series(), cambios, ahora), /acciones/);
  assert.throws(() => cifrasDe(u, grafico(261, '2026-12-14', { divisa: 'JPY' }), s, cambios, ahora), /divisa/);
  assert.throws(() => cifrasDe(u, g, s, {}, ahora), /sin el cambio/);
  assert.throws(() => cifrasDe({ ...u, acciones: 1 }, g, null, cambios, ahora), /no puede pintar/, 'una capitalización que se queda en 0');
});

test('una empresa junta lo escrito a mano con las cifras y los textos de su símbolo', () => {
  const cifras = { empresas: { 'SAN.MC': { cap: 100, div: 2 } } }, textos = { empresas: { 'SAN.MC': { hace: 'banco' } } };
  const u = { nombre: 'Banco Santander', ticker: 'SAN', simbolo: 'SAN.MC', acciones: 5, dividendo: 1 };
  assert.deepEqual(juntaEmpresas({ empresas: [u] }, cifras, textos), [{ nombre: 'Banco Santander', ticker: 'SAN', hace: 'banco', cap: 100, div: 2 }], 'sin lo que solo sirve para traer los datos');
  assert.deepEqual(juntaEmpresas({ empresas: [{ ...u, nombre: 'Sanofi', simbolo: 'SAN.PA' }] }, cifras, textos), [{ nombre: 'Sanofi', ticker: 'SAN' }], 'otra empresa con el mismo ticker no hereda nada de la anterior');
});

test('empresaValida: lo que se pinta en la página tiene forma conocida', () => {
  assert.ok(todas.every(empresaValida), 'todas las publicadas pasan');
  const buena = empresas[0];
  assert.equal(empresaValida({ ...buena, ticker: 'A"><img>' }), false);
  assert.equal(empresaValida({ ...buena, salida: '2001"' }), false);
  assert.equal(empresaValida({ ...buena, sector: 'Cripto' }), false);
  assert.equal(empresaValida({ ...buena, serie: [1, null] }), false);
});
