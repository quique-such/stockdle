/**
 * Todo lo que el juego dice en inglés (de Estados Unidos). Lleva las mismas
 * claves que src/textos/es.mjs, que explica cada una; un test lo comprueba.
 */
import { MAX_INTENTOS, NOMBRE } from '../lib/juego.mjs';

const LOCALE = 'en-US';
const numero = (v, opciones) => v.toLocaleString(LOCALE, opciones);
const fecha = (d, opciones) => d.toLocaleDateString(LOCALE, { timeZone: 'UTC', ...opciones });

const SECTORES = {
  'Tecnología': 'Technology', 'Finanzas': 'Finance', 'Moda, motor y ocio': 'Fashion, cars and leisure', 'Alimentación e higiene': 'Food and household',
  'Salud': 'Health', 'Petróleo': 'Oil', 'Luz y gas': 'Power and gas', 'Industria y transporte': 'Industry and transport',
  'Comunicación': 'Media and telecom', 'Materiales': 'Materials', 'Inmobiliario': 'Real estate',
};

export default {
  idioma: 'en',
  locale: LOCALE,
  ruta: 'en/',
  elegir: 'Play in English',

  pagina: {
    titulo: `${NOMBRE}, guess the company from its stock chart`,
    descripcion: 'Every day, a mystery public company and its five-year stock chart. You have six guesses to name it. Play and challenge your friends.',
    lema: 'Guess the company from its stock chart',
    sinJavascript: 'This game needs JavaScript to work.',
    /** HTML */
    autoria: 'Made by <a href="https://quique-such.github.io/portafolio/">Enrique Such Andreu</a>. The code is on <a href="https://github.com/quique-such/stockdle">GitHub</a>.',
    datos: (fuente, cierre) => `Data from ${fuente}, as of the close on ${fecha(cierre, { dateStyle: 'long' })}.`,
  },

  cerrar: 'Close',

  paises: {
    ES: 'Spain', US: 'United States', FR: 'France', DE: 'Germany', NL: 'Netherlands', CH: 'Switzerland', DK: 'Denmark',
    GB: 'United Kingdom', IT: 'Italy', SE: 'Sweden', LU: 'Luxembourg', BE: 'Belgium', PT: 'Portugal',
  },

  sector: (s) => SECTORES[s],

  casillas: [
    { nombre: 'Sector', corto: 'Sector', dice: { hit: 'same sector', miss: 'different sector' } },
    { nombre: 'Country', corto: 'Ctry', dice: { hit: 'same country', near: 'different country, same continent', miss: 'different continent' } },
    { nombre: 'Market cap', corto: 'Cap', dice: { hit: 'almost the same size', upNear: 'the mystery company is a bit bigger', downNear: 'the mystery company is a bit smaller', up: 'the mystery company is much bigger', down: 'the mystery company is much smaller' } },
    { nombre: 'Dividend', corto: 'Div', dice: { hit: 'almost the same dividend', upNear: 'the mystery company pays a bit more', downNear: 'the mystery company pays a bit less', up: 'the mystery company pays a much higher dividend', down: 'the mystery company pays a much lower dividend' } },
  ],

  capitalizacion: (v) => (v >= 1000 ? `€${numero(v / 1000, { maximumFractionDigits: 1 })} trillion` : `€${numero(v, { maximumFractionDigits: v < 10 ? 1 : 0 })} billion`),
  dividendo: (v) => `${numero(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,

  grafico: {
    titulo: '5-year chart, no scale',
    etiqueta: 'Stock chart of the mystery company',
    desde: '5 years ago',
    hasta: 'today',
    cambio: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(0)}% in 5 years`,
  },

  partida: {
    dia: (d, no, hoy) => `${hoy ? 'Today, ' : 'Game from '}${fecha(d, { weekday: 'long', day: 'numeric', month: 'long' })} (#${no})`,
    sinRacha: 'Doesn’t count toward your streak',
    sinEmpresa: 'This day’s company is no longer in the game.',
    jugarHoy: 'Play today’s company',
    intento: 'Guess',
    deIntentos: `of ${MAX_INTENTOS}`,
    empresa: 'Company',
    escribe: 'Company… (e.g. Apple)',
    probar: 'Guess',
    sugerencias: 'Matching companies',
    universo: (total) => `${total} companies: Spain’s IBEX 35 and the biggest names in the US and Europe.`,
    siguientePista: (intento) => `Hint after guess ${intento}`,
    clave: { igual: 'same', cerca: 'close', lejos: 'far', flecha: 'The arrow points toward the mystery company: up means it’s bigger or pays more.' },
  },

  pistas: {
    salida: 'Went public in',
    sede: 'Based in',
    hace: 'What it does',
    inicial: 'Starts with',
  },

  avisos: {
    vacio: 'Type the name of a company.',
    yaProbada: (nombre) => `You’ve already tried ${nombre}.`,
    varias: 'There are several: pick one from the list.',
    quizas: (nombre) => `Did you mean ${nombre}?`,
    quizasVarias: 'Did you mean one of these?',
    noEsta: 'That one isn’t in the game. Try another name or its ticker symbol.',
    otraPestana: 'You kept playing this game in another tab: here it is, up to date.',
  },

  final: {
    aciertos: ['First try. Great eye', 'Second try, with barely any hints', 'You got it in 3 guesses', 'You got it in 4 guesses', 'You got it in 5 guesses, just barely', 'On the last guess, but you got it'],
    fallo: 'Not this time',
    salida: 'Went public',
    quienReto: 'Your challenger:',
    tu: 'You:',
    reta: 'Challenge your friends:',
    copiar: 'Copy the challenge link',
    copiado: 'Link copied',
    copiaTu: 'Copy this link and send it:',
    whatsapp: 'Send your result on WhatsApp',
    siguiente: 'Next company in',
  },

  compartir: {
    racha: (dias) => `, ${dias}-day streak`,
    pregunta: 'Can you guess the company from its stock chart?',
  },

  reto: {
    gano: (intentos) => `Your challenger got it in ${intentos} ${intentos > 1 ? 'guesses' : 'guess'}. Can you?`,
    perdio: 'Your challenger didn’t get it. Can you?',
    explica: `Guess the same company from its stock chart. You have ${MAX_INTENTOS} guesses.`,
  },

  ayuda: {
    boton: 'How to play',
    /** HTML */
    pasos: [
      'Every day there’s a mystery public company. You see its five-year stock chart, with no name or prices.',
      `Type a company and press Guess. You have <b>${MAX_INTENTOS} guesses</b>.`,
      'Each guess tells you whether you got the sector and the country right, and whether the mystery company is bigger or pays a higher dividend.',
      'Green means the same, yellow means close and blue means far. The arrow points toward the mystery company.',
    ],
    ejemplo: (dicha, oculta) => `Example: you guessed ${dicha} and the mystery company was ${oculta}`,
    verLeyenda: 'See the full key',
    leyenda: [
      { titulo: 'Sector', filas: { hit: 'Same sector as the mystery company', miss: 'Different sector' } },
      { titulo: 'Country', filas: { hit: 'Same country (where it’s legally based)', near: 'Different country, same continent', miss: 'Different continent' } },
      {
        titulo: 'Market cap, in euros',
        filas: {
          hit: 'Almost the same size (one is less than 10% bigger than the other)',
          upNear: 'Close: the mystery company is a bit bigger (up to double)',
          downNear: 'Close: the mystery company is a bit smaller (down to half)',
          up: 'The mystery company is much bigger than your guess',
          down: 'The mystery company is much smaller',
        },
      },
      {
        titulo: 'Dividend yield (what it paid out in its last year of payments)',
        filas: {
          hit: 'Almost the same (less than 0.25 points apart)',
          upNear: 'Close: the mystery company pays a bit more (up to 1 point)',
          downNear: 'Close: the mystery company pays a bit less (up to 1 point)',
          up: 'The mystery company pays a much higher dividend',
          down: 'The mystery company pays a much lower dividend',
        },
      },
    ],
    pistas: 'From your second miss on, you unlock hints: the year it went public, the city it’s based in, what it does and its first letter. The company changes every day at midnight, Madrid time.',
    jugar: 'Play',
  },

  estadisticas: {
    titulo: 'Statistics',
    nota: 'Saved only in this browser: no accounts, no server.',
    vacias: 'Play your first game today and you’ll see your streak, your wins and how many guesses you usually need.',
    jugadas: 'Played',
    acierto: 'Win rate',
    porcentaje: (n) => `${n}%`,
    racha: 'Streak',
    mejorRacha: 'Best streak',
    reparto: 'Guesses per win',
  },

  calendario: {
    titulo: 'Past games',
    explica: 'Pick a day to play its company. Past days don’t count toward your streak.',
    mesAnterior: 'Previous month',
    mesSiguiente: 'Next month',
    mes: (d) => fecha(d, { month: 'long', year: 'numeric' }),
    semana: ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
    dia: (d) => `Day ${d}`,
    acertado: 'Won',
    fallado: 'Lost',
    sinJugar: 'Not played',
  },
};
