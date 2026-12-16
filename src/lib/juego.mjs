/**
 * Las reglas de Stockdle, sin DOM ni red. Las usan la página
 * (src/scripts/stockdle.mjs), los scripts de datos y los tests.
 */

/** El nombre del juego, en un solo sitio: el título de la página y el texto que se comparte. */
export const NOMBRE = 'Stockdle';

export const MAX_INTENTOS = 6;

/** La partida nº 1 es el 1 de diciembre de 2026, hora de Madrid. */
export const EPOCH_UTC = Date.UTC(2026, 11, 1);

/** Código ISO del país → nombre, bandera y continente (para la casilla «cerca»). */
export const PAISES = {
  ES: ['España', '🇪🇸', 'Europa'],
  US: ['Estados Unidos', '🇺🇸', 'América'],
  FR: ['Francia', '🇫🇷', 'Europa'],
  DE: ['Alemania', '🇩🇪', 'Europa'],
  NL: ['Países Bajos', '🇳🇱', 'Europa'],
  CH: ['Suiza', '🇨🇭', 'Europa'],
  DK: ['Dinamarca', '🇩🇰', 'Europa'],
  GB: ['Reino Unido', '🇬🇧', 'Europa'],
  IT: ['Italia', '🇮🇹', 'Europa'],
  SE: ['Suecia', '🇸🇪', 'Europa'],
  LU: ['Luxemburgo', '🇱🇺', 'Europa'],
  BE: ['Bélgica', '🇧🇪', 'Europa'],
  PT: ['Portugal', '🇵🇹', 'Europa'],
};

/** Los sectores del juego: una empresa del universo con otro no entra. */
export const SECTORES = [
  'Tecnología', 'Finanzas', 'Consumo cíclico', 'Consumo básico', 'Salud', 'Energía',
  'Servicios públicos', 'Industria', 'Comunicación', 'Materiales', 'Inmobiliario',
];

/*
 * Capitalización y dividendo, en tres niveles: casi igual (verde), cerca con
 * su flecha (amarillo) y lejos (flecha). Verde es «menos de» y amarillo
 * «hasta», como dice la ayuda. La capitalización se mide en veces (la mayor
 * entre la menor: menos de 1,1 es verde, hasta 2 amarillo) y el dividendo en
 * puntos (menos de 0,25 verde, hasta 1 amarillo). Las dos, con enteros, en las
 * unidades en que vienen redondeadas (décimas de millardo y centésimas de
 * punto): con decimales, 3,3 / 3 da 1,0999999999999999 y 2,24 − 1,99 da
 * 0,2500000000000002, y un límite exacto caería de un lado o del otro según
 * la pareja. Con las 128 empresas, de cada 100 parejas salen ~3 verdes y ~21
 * amarillas en capitalización, y ~7 y ~20 en dividendo.
 */
const CAP_IGUAL = 11, CAP_CERCA = 2; // verde: la mayor por 10 es menos que la menor por 11
const DIV_IGUAL = 25, DIV_CERCA = 100; // centésimas de punto

/* Cerca (upNear/downNear) se comparte como 🟨, sin flecha: para enseñar cómo te fue, la dirección sobra. */
export const EMOJI = { hit: '🟩', near: '🟨', upNear: '🟨', downNear: '🟨', miss: '❌', up: '🔼', down: '🔽' };

/** El nombre de cada casilla y lo que dice cada resultado, en el orden de `compara`. */
const ETIQUETAS = ['Sector', 'País', 'Capitalización', 'Dividendo'];
export const TEXTOS = [
  { hit: 'mismo sector', miss: 'otro sector' },
  { hit: 'mismo país', near: 'otro país del mismo continente', miss: 'otro continente' },
  { hit: 'casi el mismo tamaño', upNear: 'la oculta es algo más grande', downNear: 'la oculta es algo más pequeña', up: 'la oculta es mucho más grande', down: 'la oculta es mucho más pequeña' },
  { hit: 'casi el mismo dividendo', upNear: 'la oculta reparte algo más', downNear: 'la oculta reparte algo menos', up: 'la oculta reparte bastante más dividendo', down: 'la oculta reparte bastante menos dividendo' },
];

/**
 * Compara un intento con la empresa oculta: [sector, país, capitalización, dividendo].
 * `up`/`down` dicen hacia dónde está la OCULTA respecto al intento, y
 * `upNear`/`downNear` lo mismo cuando está cerca.
 */
export function compara(intento, oculta) {
  const sector = intento.sector === oculta.sector ? 'hit' : 'miss';
  const pais = intento.pais === oculta.pais ? 'hit'
    : PAISES[intento.pais]?.[2] === PAISES[oculta.pais]?.[2] ? 'near' : 'miss';
  const a = Math.round(intento.cap * 10), b = Math.round(oculta.cap * 10), mayor = Math.max(a, b), menor = Math.min(a, b);
  const cap = nivel(mayor * 10 < menor * CAP_IGUAL, mayor <= menor * CAP_CERCA, b > a);
  const dd = Math.round((oculta.div - intento.div) * 100), cd = Math.abs(dd);
  const div = nivel(cd < DIV_IGUAL, cd <= DIV_CERCA, dd > 0);
  return [sector, pais, cap, div];
}

/** La casilla de una cifra: igual, cerca (con su flecha) o lejos (la flecha). */
const nivel = (igual, cerca, sube) => (igual ? 'hit' : `${sube ? 'up' : 'down'}${cerca ? 'Near' : ''}`);

/* Uno para todo el módulo: la cuenta atrás lo usa varias veces por segundo. */
const RELOJ_MADRID = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid', year: 'numeric', month: 'numeric', day: 'numeric',
  hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
});

/** Las partes de una fecha en hora de Madrid. */
function madrid(fecha = new Date()) {
  const p = {};
  RELOJ_MADRID.formatToParts(fecha).forEach((x) => { if (x.type !== 'literal') p[x.type] = Number(x.value); });
  return p;
}

/** El nº de partida del día `d` del mes `m` (0-11) del año `y`. */
export const numeroDe = (y, m, d) => Math.round((Date.UTC(y, m, d) - EPOCH_UTC) / 864e5) + 1;

/** El nº de partida de una fecha: cambia a las 00:00 de Madrid, para todo el mundo. */
export function numeroDelDia(fecha = new Date()) {
  const p = madrid(fecha);
  return numeroDe(p.year, p.month - 1, p.day);
}

/** La fecha (a medianoche UTC) de una partida, para pintarla con `timeZone: 'UTC'`. */
export const fechaDe = (no) => new Date(EPOCH_UTC + (no - 1) * 864e5);

/**
 * Segundos que faltan para las próximas 00:00 de Madrid, contados en tiempo
 * real: el día del cambio de hora tiene 23 o 25 horas, y restar la hora de
 * reloj a 24 h daría una hora de más o de menos.
 */
export function segundosHastaMedianoche(fecha = new Date()) {
  const p = madrid(fecha);
  const manana = Date.UTC(p.year, p.month - 1, p.day + 1);
  /* Madrid va a UTC+1 o UTC+2: de las dos, la que en Madrid da las 00:00 de mañana. */
  const medianoche = [1, 2].map((h) => manana - h * 3600e3).find((t) => madrid(new Date(t)).hour === 0);
  return Math.ceil((medianoche - fecha.getTime()) / 1000);
}

/**
 * La empresa oculta de la partida `no`: la de su día en `calendario` (los
 * `dias` de datos/calendario.json). Si se acaba, vuelve a empezar, para no
 * romper el juego; un test avisa antes de que pase (tests/datos.test.mjs).
 */
export function empresaDelDia(no, empresas, calendario) {
  const ticker = calendario[(no - 1) % calendario.length];
  return empresas.find((e) => e.ticker === ticker);
}

/** La nota de una partida: «3/6», o «X/6» si no se acertó. */
export const nota = (gano, intentos) => `${gano ? intentos : 'X'}/${MAX_INTENTOS}`;

/** Lo que dice una casilla, para su `title` y su `aria-label`. */
export const etiquetaCasilla = (k, r) => `${ETIQUETAS[k]}: ${TEXTOS[k][r]}`;

export const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);

/** Lo que dicen las cuatro casillas de un intento, en una frase: la primera con mayúscula. */
export const lectura = (res) => res.map((r, k) => (k ? TEXTOS[k][r] : mayuscula(TEXTOS[k][r])));

/*
 * Una fila son las cuatro casillas de un intento, una letra por casilla
 * («xcSb»). Es lo que se guarda con cada intento y lo que viaja en el reto:
 * así una partida se sigue viendo como se jugó aunque después cambien los
 * datos de las empresas.
 */
const LETRA = { hit: 'v', near: 'c', upNear: 's', downNear: 'b', up: 'S', down: 'B', miss: 'x' };
const DE_LETRA = Object.fromEntries(Object.entries(LETRA).map(([r, l]) => [l, r]));
const FILA = /^[vcsbSBx]{4}$/;

/** La fila de un intento contra la oculta. */
export const filaDe = (intento, oculta) => compara(intento, oculta).map((r) => LETRA[r]).join('');

/** Los cuatro resultados de una fila, o null si no lo es. */
export const resultadosDe = (fila) => (typeof fila === 'string' && FILA.test(fila) ? [...fila].map((l) => DE_LETRA[l]) : null);

/** Una fila de emojis por intento. */
export const cuadricula = (filas) => filas.map((f) => resultadosDe(f).map((r) => EMOJI[r]).join('')).join('\n');

/*
 * El reto viaja entero en el enlace, sin servidor: `?d=<nº>&r=<código>`. El
 * código lleva si se acertó (`g` o `p`) y, por cada intento, su fila en dos
 * caracteres; no lleva las empresas dichas, así que abrirlo no destripa nada.
 * Corto a propósito: un enlace con una ristra de letras da desconfianza.
 * Por ejemplo, `gkx00`: ganada al segundo intento.
 */
const ORDEN = Object.values(LETRA).join(''), CIFRAS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CODIGO = new RegExp(`^[gp]([0-9a-zA-Z]{2}){1,${MAX_INTENTOS}}$`);

/** Una fila es un número en base 7, una cifra por casilla, y viaja en dos caracteres. */
const cifraFila = (fila) => { const n = [...fila].reduce((s, l, k) => s + ORDEN.indexOf(l) * 7 ** k, 0); return CIFRAS[Math.floor(n / CIFRAS.length)] + CIFRAS[n % CIFRAS.length]; };
const filaDeCifra = (par) => {
  const n = CIFRAS.indexOf(par[0]) * CIFRAS.length + CIFRAS.indexOf(par[1]);
  return n < 7 ** 4 ? Array.from({ length: 4 }, (_, k) => ORDEN[Math.floor(n / 7 ** k) % 7]).join('') : null;
};

/** El código de reto de una partida terminada. */
export const codigoReto = (filas, gano) => (gano ? 'g' : 'p') + filas.map(cifraFila).join('');

/** Lo que cuenta un código de reto, o null si no es el de una partida que se haya podido jugar. */
export function leeCodigoReto(codigo) {
  if (typeof codigo !== 'string' || !CODIGO.test(codigo)) return null;
  const gano = codigo[0] === 'g', filas = codigo.slice(1).match(/../g).map(filaDeCifra);
  /* Quien acierta dice la oculta, que sale toda en verde; quien no, ha gastado todos los intentos. */
  if (filas.includes(null) || (gano ? filas.at(-1) !== 'vvvv' : filas.length !== MAX_INTENTOS)) return null;
  return { gano, intentos: filas.length, cuadricula: cuadricula(filas) };
}

/** El enlace del reto: abre el día `no` y enseña cómo le fue a quien lo manda. */
export const enlaceReto = ({ url, no, codigo }) => `${url}?d=${no}&r=${codigo}`;

/**
 * El texto que se comparte. `no` es la partida del reto y `url`, dónde se
 * juega (sin `https://www.`, que en un mensaje sobra).
 */
export function textoCompartir({ no, filas, gano, racha = 0, hoy = true, url }) {
  const seguidos = racha > 1 && hoy ? `, ${racha} días seguidos` : '';
  const enlace = enlaceReto({ url, no, codigo: codigoReto(filas, gano) });
  return `${NOMBRE} #${no}  ${nota(gano, filas.length)}${seguidos}\n${cuadricula(filas)}\n¿Adivinas la empresa por su gráfico?\n${enlace.replace(/^https?:\/\/(www\.)?/, '')}`;
}

/** Para buscar sin tildes ni signos: «Nestlé» = «nestle». */
export const normaliza = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

/**
 * Las pistas de la oculta, `[intento tras el que sale, texto, valor]`. Sector
 * y país no: las casillas ya los dicen desde el primer intento; la bolsa
 * tampoco, que en Europa repite el país. Sale solo la que tiene valor: una
 * empresa sin empleados o sin sede no los enseña, y una sede que está en el
 * nombre («Sede en: Santander» para el Banco Santander) daría la respuesta.
 */
export function pistas(o) {
  const sede = typeof o.sede === 'string' && o.sede && !normaliza(o.nombre).includes(normaliza(o.sede)) ? o.sede : null;
  return [[2, 'Salió a bolsa en', o.salida], [3, 'Empleados', Number.isInteger(o.empleados) && o.empleados > 0 ? plantilla(o.empleados) : null], [4, 'Sede en', sede], [5, 'Empieza por', o.nombre[0]]].filter(([, , v]) => v);
}

/** «unos 47.000», «unos 2,1 millones»: dos cifras bastan para una pista, y el dato no es exacto. */
export function plantilla(n) {
  const cifras = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1), r = Math.round(n / cifras) * cifras;
  if (r === 1e6) return 'cerca de un millón';
  if (r > 1e6) return `unos ${(r / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} millones`;
  /* A mano: «es-ES» no separa los miles de un número de cuatro cifras (4400). */
  return `unos ${String(r).replace(/\B(?=(\d{3})+$)/g, '.')}`;
}

/** Nombre, sus palabras largas, ticker y apodos normalizados de una empresa, calculados una vez por objeto y no en cada tecla. */
const normalizadas = new WeakMap();
export function claves(e) {
  let k = normalizadas.get(e);
  if (!k) {
    const palabras = e.nombre.split(/[\s-]+/).filter((p) => p.length > 4).map(normaliza);
    normalizadas.set(e, (k = { nombre: normaliza(e.nombre), palabras, ticker: normaliza(e.ticker), alias: (e.alias ?? []).map(normaliza) }));
  }
  return k;
}

/** El apodo por el que se ha encontrado una empresa («Zara» para Inditex), si no ha sido por su nombre ni por su ticker. */
export function apodo(q, e) {
  const n = normaliza(q), k = claves(e);
  if (!n || k.nombre.includes(n) || k.ticker.startsWith(n)) return null;
  return e.alias?.[k.alias.findIndex((a) => a.includes(n))] ?? null;
}

/**
 * Las empresas que casan con lo escrito (nombre o apodo que lo contiene, o
 * ticker que empieza así), sin las ya dichas. Primero el ticker exacto, luego
 * los tickers, nombres y apodos que empiezan así, y al final el resto. Las que
 * empiezan así salen todas, aunque pasen de `max`: con la pista «Empieza por:
 * A» y una «a» en la caja se ven las veintitantas, no las ocho primeras.
 */
export function coincidencias(q, empresas, yaDichas = [], max = 8) {
  const n = normaliza(q);
  if (!n) return [];
  const orden = (e) => {
    const k = claves(e);
    if (k.ticker === n) return 0;
    if (k.ticker.startsWith(n)) return 1;
    if (k.nombre.startsWith(n) || k.alias.some((a) => a.startsWith(n))) return 2;
    return k.nombre.includes(n) || k.alias.some((a) => a.includes(n)) ? 3 : 4;
  };
  const casan = empresas.filter((e) => !yaDichas.includes(e)).map((e) => [orden(e), e]).filter(([o]) => o < 4).sort((a, b) => a[0] - b[0]);
  const empiezan = casan.filter(([o]) => o < 3).length;
  return casan.slice(0, Math.max(max, empiezan)).map(([, e]) => e);
}

/** Cuántas letras hay que cambiar, quitar, poner o intercambiar con la de al lado para pasar de `a` a `b`. */
function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/**
 * Las empresas a las que más se parece lo escrito, para una errata: «nvidea»,
 * «iberdola». Se compara con el nombre entero, sus palabras largas («Santander»)
 * y sus apodos; a igual parecido, una palabra suelta cede ante un nombre entero
 * («accionna» es Acciona, no Acciona Energía). Se admite una letra mal, o dos desde las ocho; con menos de
 * cuatro casi todo se parece a algo. Cada una viene con su `apodo` si es a eso
 * a lo que se parece («gogle»: Google, de Alphabet).
 */
export function parecidas(q, empresas) {
  const n = normaliza(q), tope = Math.min(2, Math.floor(n.length / 4));
  if (!tope) return [];
  const cerca = empresas.map((empresa) => {
    const k = claves(empresa), nombres = [k.nombre, ...k.palabras];
    const ds = [...nombres, ...k.alias].map((t) => distancia(n, t)), d = Math.min(...ds);
    /* Medio punto más si solo se parece a una palabra: desempata sin pasar por delante de nadie. */
    const i = ds.indexOf(d), apodo = empresa.alias?.[i - nombres.length] ?? null;
    return { empresa, apodo, d: i > 0 && !apodo ? d + 0.5 : d };
  });
  const menor = Math.min(...cerca.map((c) => c.d));
  return Math.floor(menor) > tope ? [] : cerca.filter((c) => c.d === menor).map(({ empresa, apodo }) => ({ empresa, apodo }));
}

/**
 * ¿Trae esta empresa todo lo que necesitan las casillas y el gráfico? Un
 * campo que falte daría casillas falsas (`cap / undefined` es NaN) o un
 * gráfico roto.
 */
export function empresaValida(e) {
  return !!e && typeof e.ticker === 'string' && /^[A-Z0-9.]+$/.test(e.ticker) && typeof e.nombre === 'string' && e.nombre.length > 0
    && Number.isInteger(e.salida) && typeof e.historia === 'string'
    && SECTORES.includes(e.sector) && !!PAISES[e.pais]
    && Number.isFinite(e.cap) && e.cap > 0 && Number.isFinite(e.div) && e.div >= 0
    && Array.isArray(e.serie) && e.serie.length >= 2 && e.serie.every((v) => Number.isFinite(v) && v > 0);
}
