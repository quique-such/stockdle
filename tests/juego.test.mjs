/**
 * Las reglas del juego (src/lib/juego.mjs), sin red.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  EMOJI, MAX_INTENTOS, NOMBRE, PAISES, SECTORES, apodo, codigoReto, coincidencias, compara, cuadricula, empresaDelDia, etiquetaCasilla, filaDe, lectura, leeCodigoReto, pistas,
  enlaceReto, fechaDe, numeroDe, numeroDelDia, parecidas, resultadosDe, segundosHastaMedianoche, textoCompartir,
} from '../src/lib/juego.mjs';
import en from '../src/textos/en.mjs';
import es from '../src/textos/es.mjs';

const e = (ticker, extra = {}) => ({ nombre: ticker, ticker, sector: 'Finanzas', pais: 'ES', cap: 100, div: 3, ...extra });

test('compara: mismo todo es todo verde', () => {
  assert.deepEqual(compara(e('A'), e('B')), ['hit', 'hit', 'hit', 'hit']);
});

test('compara: país del mismo continente es «cerca»; de otro, fallo', () => {
  assert.equal(compara(e('A', { pais: 'FR' }), e('B'))[1], 'near');
  assert.equal(compara(e('A', { pais: 'US' }), e('B'))[1], 'miss');
});

test('compara: las flechas dicen hacia dónde está la OCULTA', () => {
  const oculta = e('O', { cap: 300, div: 1.5 });
  assert.deepEqual(compara(e('A', { cap: 100, div: 3 }), oculta).slice(2), ['up', 'down']);
  assert.deepEqual(compara(e('A', { cap: 1000, div: 0 }), oculta).slice(2), ['down', 'up']);
});

test('compara: tres niveles — casi igual («menos de» 10 % / 0,25 puntos), cerca con flecha («hasta» el doble / 1 punto) y lejos', () => {
  const cap = (a, o) => compara(e('A', { cap: a }), e('O', { cap: o }))[2];
  assert.equal(cap(100, 109), 'hit');
  assert.equal(cap(100, 110), 'upNear');
  assert.equal(cap(109, 100), 'hit');
  assert.equal(cap(110, 100), 'downNear', 'el umbral es el mismo hacia los dos lados');
  assert.equal(cap(100, 200), 'upNear', 'el doble aún es cerca');
  assert.equal(cap(200, 100), 'downNear', 'y la mitad también');
  assert.equal(cap(100, 201), 'up');
  assert.equal(cap(201, 100), 'down');
  assert.equal(cap(3, 3.3), 'upNear', 'justo un 10 % (3,3 / 3 da 1,0999999999999999)');
  assert.equal(cap(27, 29.7), 'upNear');
  assert.equal(cap(29.7, 27), 'downNear', 'la misma pareja, del mismo nivel en los dos sentidos');
  assert.equal(cap(3, 3.2), 'hit');
  const div = (a, o) => compara(e('A', { div: a }), e('O', { div: o }))[3];
  assert.equal(div(3, 3.24), 'hit');
  assert.equal(div(3, 3.25), 'upNear', '0,25 ya no es «menos de 0,25»');
  assert.equal(div(1.99, 2.24), div(3, 3.25), 'sin que los decimales cambien el nivel (2,24 − 1,99 = 0,2500000000000002)');
  assert.equal(div(3, 2), 'downNear', '1 punto aún es cerca');
  assert.equal(div(0.31, 1.31), 'upNear');
  assert.equal(div(3, 4.01), 'up');
  assert.equal(div(3, 1.99), 'down');
  assert.equal(EMOJI.upNear, EMOJI.near, 'cerca se comparte en amarillo, sin flecha');
});

test('el día cambia a medianoche de Madrid, también con el cambio de hora', () => {
  assert.equal(numeroDelDia(new Date('2026-12-01T00:00:00+01:00')), 1);
  assert.equal(numeroDelDia(new Date('2026-11-30T23:59:59+01:00')), 0);
  // 28-mar-2027: Madrid pasa de UTC+1 a UTC+2.
  assert.equal(numeroDelDia(new Date('2027-03-28T23:30:00+02:00')), 118);
  assert.equal(numeroDelDia(new Date('2027-03-29T00:00:00+02:00')), 119);
  // Desde Nueva York, a las 18:30 del 19 ya es el día 20 en Madrid.
  assert.equal(numeroDelDia(new Date('2026-12-19T18:30:00-05:00')), 20);
});

test('fechaDe es la inversa de numeroDelDia', () => {
  assert.equal(fechaDe(1).toISOString().slice(0, 10), '2026-12-01');
  assert.equal(fechaDe(31).toISOString().slice(0, 10), '2026-12-31');
  assert.equal(numeroDelDia(new Date('2027-03-28T12:00:00Z')), 118);
  assert.equal(fechaDe(118).toISOString().slice(0, 10), '2027-03-28');
});

test('segundos hasta la medianoche de Madrid, en tiempo real también el día del cambio de hora', () => {
  assert.equal(segundosHastaMedianoche(new Date('2026-10-19T23:59:00+02:00')), 60);
  assert.equal(segundosHastaMedianoche(new Date('2026-10-19T00:00:00+02:00')), 86400);
  // 25-oct-2026 tiene 25 horas: a la 01:30 (aún UTC+2) quedan 23,5 h, no 22,5.
  assert.equal(segundosHastaMedianoche(new Date('2026-10-25T01:30:00+02:00')), 23.5 * 3600);
  assert.equal(segundosHastaMedianoche(new Date('2026-10-25T00:00:00+02:00')), 25 * 3600);
  // 29-mar-2026 tiene 23: a la 01:00 (UTC+1) quedan 22 h.
  assert.equal(segundosHastaMedianoche(new Date('2026-03-29T01:00:00+01:00')), 22 * 3600);
});

test('empresa del día: la de su día en el calendario, que vuelve a empezar si se acaba', () => {
  const lista = [e('A'), e('B'), e('C')];
  const fijo = ['A', 'B', 'C'];
  assert.equal(empresaDelDia(1, lista, fijo).ticker, 'A');
  assert.equal(empresaDelDia(3, lista, fijo).ticker, 'C');
  assert.equal(empresaDelDia(4, lista, fijo).ticker, 'A');
});

test('el nº de partida de una fecha de calendario', () => {
  assert.equal(numeroDe(2026, 11, 1), 1);
  assert.equal(numeroDe(2027, 0, 1), 32, '1 de enero');
});

test('una fila guarda las cuatro casillas de un intento, una letra por casilla', () => {
  const o = e('O', { cap: 100, div: 3 }), b = e('B', { sector: 'Salud', pais: 'FR', cap: 30, div: 3.5 });
  assert.equal(filaDe(b, o), 'xcSb');
  assert.deepEqual(resultadosDe('xcSb'), compara(b, o), 'y se lee de vuelta tal cual');
  assert.equal(filaDe(o, o), 'vvvv');
  for (const mala of [undefined, null, '', 'xcS', 'xcSbb', 'xcSz', ['xcSb']]) assert.equal(resultadosDe(mala), null, String(mala));
  assert.deepEqual(lectura(compara(b, o), es), ['Otro sector', 'otro país del mismo continente', 'la oculta es mucho más grande', 'la oculta reparte algo menos']);
});

test('el texto que se comparte lleva la cuadrícula y el enlace de reto con el día', () => {
  const filas = ['vxvv', 'vvvv'];
  const url = 'https://ejemplo.dev/stockdle/';
  const t = textoCompartir({ no: 19, filas, gano: true, racha: 3, url }, es);
  assert.equal(t, `${NOMBRE} #19  2/${MAX_INTENTOS}, 3 días seguidos\n🟩❌🟩🟩\n🟩🟩🟩🟩\n¿Adivinas la empresa por su gráfico?\nejemplo.dev/stockdle/?d=19&r=g0G00`);
  assert.match(textoCompartir({ no: 5, filas, gano: false, racha: 3, hoy: false, url }, es), new RegExp(`^${NOMBRE} #5 {2}X/6\n`), 'un día pasado no presume de racha');
  assert.equal(cuadricula(['vvvv']), '🟩🟩🟩🟩');
  assert.equal(enlaceReto({ url, no: 19, codigo: 'g00' }), 'https://ejemplo.dev/stockdle/?d=19&r=g00', 'el botón de enlace copia el enlace completo, sin la frase');
});

test('el reto viaja en el enlace: el código cuenta la cuadrícula y si se acertó, sin las empresas dichas', () => {
  const ganada = codigoReto(['vxvv', 'xcSb', 'vvvv'], true);
  assert.equal(ganada, 'g0GjY00', 'dos caracteres por intento');
  assert.deepEqual(leeCodigoReto(ganada), { gano: true, intentos: 3, cuadricula: `🟩❌🟩🟩\n❌🟨🔼🟨\n🟩🟩🟩🟩` });
  assert.deepEqual(leeCodigoReto(codigoReto(Array(MAX_INTENTOS).fill('vxvv'), false)), { gano: false, intentos: 6, cuadricula: Array(6).fill('🟩❌🟩🟩').join('\n') });
  /* Todas las filas posibles van y vuelven. */
  const letras = 'vcsbSBx';
  for (const a of letras) for (const b of letras) for (const c of letras) for (const d of letras) {
    const fila = a + b + c + d;
    assert.equal(leeCodigoReto(codigoReto([fila, 'vvvv'], true)).cuadricula, cuadricula([fila, 'vvvv']), fila);
  }
  /* Lo que no es una partida que se haya podido jugar no es un reto. */
  for (const malo of [null, '', 'g', 'g0', 'x00', 'g0G', 'p0G', 'gZZ00', `g${'00'.repeat(7)}`, 'g00<b>', ['g00']]) assert.equal(leeCodigoReto(malo), null, String(malo));
});

test('pistas: año, sede, a qué se dedica e inicial; sin la que falta ni una sede que está en el nombre', () => {
  const o = e('GS', { nombre: 'Goldman Sachs', salida: 1999, sede: 'Nueva York', hace: 'banco de inversión' });
  assert.deepEqual(pistas(o), [[2, 'salida', 1999], [3, 'sede', 'Nueva York'], [4, 'hace', 'banco de inversión'], [5, 'inicial', 'G']]);
  for (const [, cual] of pistas(o)) assert.equal(typeof es.pistas[cual], 'string', cual);
  assert.deepEqual(pistas({ ...o, hace: undefined, sede: undefined }).map(([a]) => a), [2, 5], 'una empresa sin sede ni a qué se dedica');
  assert.deepEqual(pistas({ ...o, sede: 123 }).map(([a]) => a), [2, 4, 5], 'un dato con otra forma no rompe la página');
  assert.deepEqual(pistas(e('SAN', { nombre: 'Banco Santander', salida: 1990, sede: 'Santander', hace: 'banco' })).map(([a]) => a), [2, 4, 5], '«Sede en: Santander» daría la respuesta');
});

test('el buscador ignora tildes y mayúsculas, busca por ticker y no repite lo ya dicho', () => {
  const lista = [e('NESN', { nombre: 'Nestlé' }), e('ITX', { nombre: 'Inditex' }), e('TEF', { nombre: 'Telefónica' })];
  assert.deepEqual(coincidencias('nestle', lista).map((x) => x.ticker), ['NESN']);
  assert.deepEqual(coincidencias('TELEFON', lista).map((x) => x.ticker), ['TEF']);
  assert.deepEqual(coincidencias('it', lista).map((x) => x.ticker), ['ITX']);
  assert.deepEqual(coincidencias('it', lista, [lista[1]]), []);
  assert.deepEqual(coincidencias('  ', lista), []);
  /* Un ticker corto no se pierde entre los nombres que llevan esa letra: primero el ticker exacto, luego los que empiezan así. */
  const muchas = [...['Inditex', 'Santander', 'Telefónica', 'Microsoft', 'Tesla', 'Meta', 'Netflix', 'Intel', 'Total'].map((nombre, i) => e(`X${i}`, { nombre })), e('TTE', { nombre: 'Otra' }), e('T', { nombre: 'AT&T' })];
  assert.deepEqual(coincidencias('t', muchas).slice(0, 4).map((x) => x.nombre), ['AT&T', 'Otra', 'Telefónica', 'Tesla']);
  assert.equal(coincidencias('t', muchas).length, 8);
  /* Las que empiezan así salen todas, aunque pasen de ocho: es lo que se busca con la pista «Empieza por». */
  const conA = Array.from({ length: 12 }, (_, i) => e(`Z${i}`, { nombre: `Alfa ${i}` }));
  assert.equal(coincidencias('a', [...muchas, ...conA]).length, 13, 'las doce que empiezan por A y AT&T');
  /* Por la marca: «zara» lleva a Inditex. */
  const itx = e('ITX', { nombre: 'Inditex', alias: ['Zara'] });
  assert.deepEqual(coincidencias('zara', [itx, ...lista]), [itx]);
  assert.equal(apodo('zar', itx), 'Zara');
  assert.equal(apodo('indi', itx), null, 'si casa por el nombre, no hace falta decir el apodo');
});

test('una errata lleva a la empresa más parecida, y lo que no está en el juego no se parece a ninguna', () => {
  const lista = [['Nvidia'], ['Iberdrola'], ['Coca-Cola'], ['Banco Santander'], ['Microsoft'], ['Merck'], ['Alphabet', ['Google']], ['Enel'], ['Eni']]
    .map(([nombre, alias], i) => e(`X${i}`, { nombre, alias }));
  const sale = (q) => parecidas(q, lista).map((c) => c.apodo ?? c.empresa.nombre);
  for (const [q, nombre] of [['nvidea', 'Nvidia'], ['Nvdia', 'Nvidia'], ['iberdola', 'Iberdrola'], ['cocacoal', 'Coca-Cola'], ['santender', 'Banco Santander'], ['microsfot', 'Microsoft']]) {
    assert.deepEqual(sale(q), [nombre], q);
  }
  const acciona = [e('ANA', { nombre: 'Acciona' }), e('ANE', { nombre: 'Acciona Energía' })];
  assert.deepEqual(parecidas('accionna', acciona).map((c) => c.empresa.nombre), ['Acciona'], 'el nombre entero gana a la palabra suelta');
  assert.deepEqual(parecidas('gogle', lista), [{ empresa: lista[6], apodo: 'Google' }], 'por la marca, y dice cuál');
  for (const q of ['Mercadona', 'Samsung', 'hola', 'xyz', 'ene', '']) assert.deepEqual(sale(q), [], q);
});

test('los textos nombran los países y todo lo que puede salir en las casillas', () => {
  assert.deepEqual(Object.keys(es.paises).sort(), Object.keys(PAISES).sort());
  const cifra = ['down', 'downNear', 'hit', 'up', 'upNear'];
  const resultados = [['hit', 'miss'], ['hit', 'miss', 'near'], cifra, cifra];
  assert.deepEqual(es.casillas.map((c) => Object.keys(c.dice).sort()), resultados);
  assert.deepEqual(es.ayuda.leyenda.map((c) => Object.keys(c.filas).sort()), resultados, 'y la leyenda de la ayuda los explica todos');
  assert.equal(etiquetaCasilla(2, 'upNear', es), 'Capitalización: la oculta es algo más grande');
  assert.equal(es.final.aciertos.length, MAX_INTENTOS);
});

test('el inglés tiene los mismos textos que el español, y ninguno se queda sin traducir', () => {
  const hojas = (x, ruta = '') => Object.entries(x).flatMap(([k, v]) => (typeof v === 'object' ? hojas(v, `${ruta}${k}.`) : [[ruta + k, v]]));
  const a = hojas(es), b = hojas(en), tipos = (h) => h.map(([ruta, v]) => [ruta, typeof v]);
  assert.deepEqual(tipos(b), tipos(a), 'también en el mismo orden, que es en el que se pinta la leyenda de la ayuda');
  assert.deepEqual(a.filter(([, v], i) => typeof v === 'string' && v === b[i][1]).map(([ruta]) => ruta),
    ['paises.PT', 'casillas.0.nombre', 'casillas.0.corto', 'ayuda.leyenda.0.titulo', 'calendario.semana.5'], 'los que se escriben igual en los dos');
  for (const s of SECTORES) assert.equal(typeof en.sector(s), 'string', s);
  for (const t of [es, en]) assert.ok(existsSync(new URL(`../src/pages/${t.ruta}index.astro`, import.meta.url)), `los retos llevan a una página que existe: /${t.ruta}`);
});

test('las cifras y las fechas, escritas en inglés', () => {
  assert.deepEqual([1234.5, 181.7, 3.25].map(en.capitalizacion), ['€1.2 trillion', '€182 billion', '€3.3 billion']);
  assert.equal(en.dividendo(3), '3.0%');
  assert.equal(en.partida.dia(fechaDe(1), 1, true), 'Today, Tuesday, December 1 (#1)');
  assert.deepEqual([1, 3].map(en.reto.gano), ['Your challenger got it in 1 guess. Can you?', 'Your challenger got it in 3 guesses. Can you?']);
  assert.equal(textoCompartir({ no: 19, filas: ['vvvv'], gano: true, racha: 3, url: 'https://ejemplo.dev/stockdle/en/' }, en), `${NOMBRE} #19  1/6, 3-day streak\n🟩🟩🟩🟩\nCan you guess the company from its stock chart?\nejemplo.dev/stockdle/en/?d=19&r=g00`);
});

test('las cifras y las fechas, escritas en español', () => {
  assert.deepEqual([1234.5, 181.7, 3.25].map(es.capitalizacion), ['1,2 bill. €', '182 mil M€', '3,3 mil M€']);
  assert.equal(es.dividendo(3), '3,0 %');
  assert.deepEqual([12.4, -3.6].map(es.grafico.cambio), ['+12 % en 5 años', '-4 % en 5 años']);
  assert.equal(es.partida.dia(fechaDe(1), 1, true), 'Hoy, martes, 1 de diciembre (nº 1)');
  assert.equal(es.partida.dia(fechaDe(1), 1, false), 'Juego del martes, 1 de diciembre (nº 1)');
  assert.equal(es.calendario.mes(fechaDe(1)), 'diciembre de 2026');
});
