/**
 * Todo lo que el juego dice en español: la página (src/components/Juego.astro), la
 * partida (src/scripts/stockdle.mjs) y el texto que se comparte
 * (src/lib/juego.mjs). Las frases van enteras, con sus huecos como parámetros,
 * para que otro idioma pueda ordenarlas a su manera. Solo las etiquetas que van
 * delante de un valor («Intento», «Sede en», «Siguiente empresa en») se pintan
 * siempre en ese orden.
 *
 * No está aquí lo escrito a mano de cada empresa (sede, a qué se dedica,
 * historia): son datos, de datos/es.json.
 *
 * Muchos se pintan sin escapar: solo los marcados con «HTML» llevan etiquetas
 * de HTML, y los demás van sin «<», «&» ni comillas dobles.
 */
import { MAX_INTENTOS, NOMBRE } from '../lib/juego.mjs';

const LOCALE = 'es-ES';
const numero = (v, opciones) => v.toLocaleString(LOCALE, opciones);
const fecha = (d, opciones) => d.toLocaleDateString(LOCALE, { timeZone: 'UTC', ...opciones });

export default {
  idioma: 'es',
  locale: LOCALE,
  /** Dónde está su página, desde la raíz del sitio. */
  ruta: '',
  /** El botón que lleva a esta página desde la del otro idioma. */
  elegir: 'Jugar en español',

  pagina: {
    titulo: `${NOMBRE}, adivina la empresa por su gráfico`,
    descripcion: 'Cada día, una empresa cotizada oculta y su gráfico de cinco años. Tienes seis intentos para adivinarla. Juega y reta a tus amigos.',
    lema: 'Adivina la empresa por su gráfico',
    sinJavascript: 'Este juego necesita JavaScript para funcionar.',
    /** HTML */
    autoria: 'Hecho por <a href="https://quique-such.github.io/portafolio/">Enrique Such Andreu</a>. El código está en <a href="https://github.com/quique-such/stockdle">GitHub</a>.',
    datos: (fuente, cierre) => `Datos de ${fuente}, al cierre del ${fecha(cierre, { dateStyle: 'long' })}.`,
  },

  cerrar: 'Cerrar',

  /** Código del país (los de `PAISES`, en src/lib/juego.mjs) → nombre. */
  paises: {
    ES: 'España', US: 'Estados Unidos', FR: 'Francia', DE: 'Alemania', NL: 'Países Bajos', CH: 'Suiza', DK: 'Dinamarca',
    GB: 'Reino Unido', IT: 'Italia', SE: 'Suecia', LU: 'Luxemburgo', BE: 'Bélgica', PT: 'Portugal',
  },

  /** El nombre de un sector: en las reglas y en los datos van en español. */
  sector: (s) => s,

  /** Las cuatro casillas, en el orden de `compara`: su nombre, entero y corto, y lo que dice cada resultado. */
  casillas: [
    { nombre: 'Sector', corto: 'Sector', dice: { hit: 'mismo sector', miss: 'otro sector' } },
    { nombre: 'País', corto: 'País', dice: { hit: 'mismo país', near: 'otro país del mismo continente', miss: 'otro continente' } },
    { nombre: 'Capitalización', corto: 'Cap.', dice: { hit: 'casi el mismo tamaño', upNear: 'la oculta es algo más grande', downNear: 'la oculta es algo más pequeña', up: 'la oculta es mucho más grande', down: 'la oculta es mucho más pequeña' } },
    { nombre: 'Dividendo', corto: 'Div.', dice: { hit: 'casi el mismo dividendo', upNear: 'la oculta reparte algo más', downNear: 'la oculta reparte algo menos', up: 'la oculta reparte bastante más dividendo', down: 'la oculta reparte bastante menos dividendo' } },
  ],

  /** La capitalización, en miles de millones de euros. */
  capitalizacion: (v) => (v >= 1000 ? `${numero(v / 1000, { maximumFractionDigits: 1 })} bill. €` : `${numero(v, { maximumFractionDigits: v < 10 ? 1 : 0 })} mil M€`),
  dividendo: (v) => `${numero(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`,

  grafico: {
    titulo: 'Gráfico de 5 años, sin escala',
    etiqueta: 'Gráfico de precio de la empresa oculta',
    desde: 'hace 5 años',
    hasta: 'hoy',
    cambio: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(0)} % en 5 años`,
  },

  partida: {
    dia: (d, no, hoy) => `${hoy ? 'Hoy, ' : 'Juego del '}${fecha(d, { weekday: 'long', day: 'numeric', month: 'long' })} (nº ${no})`,
    sinRacha: 'No cuenta para la racha',
    sinEmpresa: 'La empresa de este día ya no está en el juego.',
    jugarHoy: 'Jugar la empresa de hoy',
    intento: 'Intento',
    deIntentos: `de ${MAX_INTENTOS}`,
    empresa: 'Empresa',
    escribe: 'Escribe una empresa… (p. ej. Inditex)',
    probar: 'Probar',
    sugerencias: 'Empresas que casan',
    universo: (total) => `${total} empresas: el IBEX 35 y las grandes de EE. UU. y Europa.`,
    siguientePista: (intento) => `Pista tras el intento ${intento}`,
    /** Lo que significa cada color, al pie del tablero. */
    clave: { igual: 'igual', cerca: 'cerca', lejos: 'lejos', flecha: 'La flecha apunta hacia la oculta: hacia arriba, es más grande o reparte más.' },
  },

  /** Las pistas, por su nombre en `pistas` (src/lib/juego.mjs). */
  pistas: {
    salida: 'Salió a bolsa en',
    sede: 'Sede en',
    hace: 'Qué hace',
    inicial: 'Empieza por',
  },

  avisos: {
    vacio: 'Escribe el nombre de una empresa.',
    yaProbada: (nombre) => `Ya has probado ${nombre}.`,
    varias: 'Hay varias: elige una de la lista.',
    quizas: (nombre) => `¿Querías decir ${nombre}?`,
    quizasVarias: '¿Querías decir alguna de estas?',
    noEsta: 'No la encuentro entre las del juego. Prueba con otro nombre o con sus siglas en bolsa.',
    otraPestana: 'Has seguido esta partida en otra pestaña: aquí la tienes al día.',
  },

  final: {
    /** Lo que se dice al acertar, según el intento. */
    aciertos: ['A la primera. Qué ojo tienes', 'A la segunda, casi sin pistas', 'Acertaste en 3 intentos', 'Acertaste en 4 intentos', 'Acertaste en 5 intentos, por los pelos', 'Al último intento, pero dentro'],
    fallo: 'Esta vez no ha salido',
    salida: 'Salida a bolsa',
    quienReto: 'Quien te retó:',
    tu: 'Tú:',
    reta: 'Reta a tus amigos:',
    copiar: 'Copiar el enlace del reto',
    copiado: 'Enlace copiado',
    copiaTu: 'Copia este enlace y envíalo:',
    whatsapp: 'Enviar el resultado por WhatsApp',
    siguiente: 'Siguiente empresa en',
  },

  /** El mensaje que se comparte: la racha va detrás de la nota, y la pregunta, antes del enlace. */
  compartir: {
    racha: (dias) => `, ${dias} días seguidos`,
    pregunta: '¿Adivinas la empresa por su gráfico?',
  },

  reto: {
    gano: (intentos) => `Quien te reta lo sacó en ${intentos} intento${intentos > 1 ? 's' : ''}. ¿Y tú?`,
    perdio: 'Quien te reta no lo sacó. ¿Lo sacas tú?',
    explica: `Adivina la misma empresa por su gráfico. Tienes ${MAX_INTENTOS} intentos.`,
  },

  ayuda: {
    boton: 'Cómo se juega',
    /** HTML */
    pasos: [
      'Cada día hay una empresa cotizada oculta. Ves su gráfico de cinco años sin nombre ni precios.',
      `Escribe una empresa y pulsa Probar. Tienes <b>${MAX_INTENTOS} intentos</b>.`,
      'Cada intento te dice si acertaste el sector y el país, y si la oculta es más grande o paga más dividendo.',
      'Verde es igual, amarillo es cerca y azul es lejos. La flecha apunta hacia la oculta.',
    ],
    ejemplo: (dicha, oculta) => `Ejemplo: has dicho ${dicha} y la oculta era ${oculta}`,
    verLeyenda: 'Ver leyenda completa',
    /** Cada casilla y lo que significa cada resultado, en el orden en que se enseñan. */
    leyenda: [
      { titulo: 'Sector', filas: { hit: 'Mismo sector que la oculta', miss: 'Otro sector' } },
      { titulo: 'País', filas: { hit: 'Mismo país (el de su sede legal)', near: 'Otro país del mismo continente', miss: 'Otro continente' } },
      {
        titulo: 'Capitalización bursátil, en euros',
        filas: {
          hit: 'Casi el mismo tamaño (una es menos de un 10 % mayor que la otra)',
          upNear: 'Cerca: la oculta es algo más grande (hasta el doble)',
          downNear: 'Cerca: la oculta es algo más pequeña (hasta la mitad)',
          up: 'La oculta es mucho más grande que la que has dicho',
          down: 'La oculta es mucho más pequeña',
        },
      },
      {
        titulo: 'Rentabilidad por dividendo (lo repartido en su último año de pagos)',
        filas: {
          hit: 'Casi la misma (menos de 0,25 puntos de diferencia)',
          upNear: 'Cerca: la oculta reparte algo más (hasta 1 punto)',
          downNear: 'Cerca: la oculta reparte algo menos (hasta 1 punto)',
          up: 'La oculta reparte bastante más dividendo',
          down: 'La oculta reparte bastante menos dividendo',
        },
      },
    ],
    pistas: 'A partir del segundo fallo se desbloquean pistas: año de salida a bolsa, la ciudad de su sede, a qué se dedica y la inicial. La empresa cambia cada día a las 00:00 de Madrid.',
    jugar: 'Jugar',
  },

  estadisticas: {
    titulo: 'Estadísticas',
    nota: 'Se guardan solo en este navegador: no hay cuentas ni servidor.',
    vacias: 'Juega tu primera partida de hoy y aquí verás tu racha, tus aciertos y en cuántos intentos sueles acertar.',
    jugadas: 'Jugadas',
    acierto: 'Acierto',
    porcentaje: (n) => `${n} %`,
    racha: 'Racha',
    mejorRacha: 'Mejor racha',
    reparto: 'Intentos por partida ganada',
  },

  calendario: {
    titulo: 'Juegos anteriores',
    explica: 'Elige un día para jugar su empresa. Los días pasados no cuentan para la racha.',
    mesAnterior: 'Mes anterior',
    mesSiguiente: 'Mes siguiente',
    mes: (d) => fecha(d, { month: 'long', year: 'numeric' }),
    /** De lunes a domingo. */
    semana: ['L', 'M', 'X', 'J', 'V', 'S', 'D'],
    dia: (d) => `Día ${d}`,
    acertado: 'Acertado',
    fallado: 'Fallado',
    sinJugar: 'Sin jugar',
  },
};
