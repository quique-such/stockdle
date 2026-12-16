/**
 * Stockdle en el navegador: la partida, el reto, el resultado, las
 * estadísticas y el calendario. Las reglas están en src/lib/juego.mjs; aquí
 * solo se pinta, y lo que se lee está en src/textos/. No hay servidor: todo se guarda en este navegador.
 *
 * Lo que se guarda (localStorage, todo con `stockdle-`):
 *   results — por nº de partida: { g: [tickers], c: [filas], h: se empezó en su día, done, won }
 *   stats   — jugadas, ganadas, racha, mejor racha y reparto de intentos
 *   seen    — ya vio la ayuda
 */
import {
  EPOCH_UTC, MAX_INTENTOS, PAISES,
  apodo, claves, codigoReto, coincidencias, empresaDelDia, enlaceReto, etiquetaCasilla, fechaDe, filaDe, lectura, leeCodigoReto, normaliza, nota, numeroDe, numeroDelDia, parecidas, pistas,
  resultadosDe, segundosHastaMedianoche, textoCompartir,
} from '../lib/juego.mjs';
import { rutaDe } from '../lib/rutas.mjs';
import CALENDARIO from '../../datos/calendario.json';

/** Los textos y las empresas, en el idioma de la página: los pone `arranca`. */
let t, empresas;

/** Dónde se juega en este idioma: la dirección que llevan los retos. Vale para cualquier dominio en el que se publique. */
const urlJuego = () => new URL(rutaDe(t), location.origin).href;

// ---------- Utilidades ----------
const $ = (id) => document.getElementById(`cz-${id}`);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const ICONO_ENLACE = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" width=\"24\" height=\"24\" aria-hidden=\"true\" style=\"display: block; flex-shrink: 0;\"><path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"></path><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"></path></svg>";
const ICONO_WHATSAPP = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 25.263\" aria-hidden=\"true\" style=\"display: block; flex-shrink: 0;\"><path d=\"M 17.52 14.466 C 17.28 14.346 15.72 13.624 15.48 13.504 C 15.24 13.383 15 13.383 14.76 13.624 C 14.52 13.865 14.04 14.586 13.8 14.827 C 13.68 15.068 13.44 15.068 13.2 14.947 C 12.36 14.586 11.52 14.105 10.8 13.504 C 10.2 12.902 9.6 12.18 9.12 11.459 C 9 11.218 9.12 10.977 9.24 10.857 C 9.36 10.737 9.48 10.496 9.72 10.376 C 9.84 10.256 9.96 10.015 9.96 9.895 C 10.08 9.774 10.08 9.534 9.96 9.414 C 9.84 9.293 9.24 7.85 9 7.248 C 8.88 6.406 8.64 6.406 8.4 6.406 C 8.28 6.406 8.04 6.406 7.8 6.406 C 7.56 6.406 7.2 6.647 7.08 6.767 C 6.36 7.489 6 8.331 6 9.293 C 6.12 10.376 6.48 11.459 7.2 12.421 C 8.52 14.346 10.2 15.91 12.24 16.872 C 12.84 17.113 13.32 17.353 13.92 17.474 C 14.52 17.714 15.12 17.714 15.84 17.594 C 16.68 17.474 17.4 16.872 17.88 16.15 C 18.12 15.669 18.12 15.188 18 14.707 C 18 14.707 17.76 14.586 17.52 14.466 Z M 20.52 3.519 C 15.84 -1.173 8.28 -1.173 3.6 3.519 C -0.24 7.368 -0.96 13.263 1.68 17.955 L 0 24.09 L 6.36 22.406 C 8.16 23.368 10.08 23.85 12 23.85 C 18.6 23.85 23.88 18.556 23.88 11.94 C 24 8.812 22.68 5.805 20.52 3.519 Z M 17.28 20.361 C 15.72 21.323 13.92 21.925 12 21.925 C 10.2 21.925 8.52 21.444 6.96 20.602 L 6.6 20.361 L 2.88 21.323 L 3.84 17.714 L 3.6 17.353 C 0.72 12.541 2.16 6.526 6.84 3.519 C 11.52 0.511 17.52 2.075 20.4 6.647 C 23.28 11.338 21.96 17.474 17.28 20.361 Z\" fill=\"currentColor\" fill-rule=\"nonzero\" transform=\"matrix(1 0 0 1 0 1.173)\"></path></svg>";
const bandera = (e) => PAISES[e.pais][0];
const GUARDADO = 'stockdle-';
const store = {
  get(k, d) { try { const v = localStorage.getItem(GUARDADO + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(GUARDADO + k, JSON.stringify(v)); } catch { /* sin almacenamiento: se juega igual */ } },
};
const resultados = () => store.get('results', {});
const porTicker = (ticker) => empresas.find((e) => e.ticker === ticker);

// ---------- Estado ----------
let juego = null;
/** El reto por el que se llegó: { no, codigo, info, cerrado } (info: cómo le fue a quien retó). */
let reto = null;

/** Para un día pasado. */
const botonHoy = () => `<button class="cz-link" id="cz-btn-today" type="button">${t.partida.jugarHoy}</button>`;
function enlazaBotonHoy() {
  const boton = $('btn-today');
  if (boton) boton.onclick = () => { cargaPartida(numeroDelDia()); scrollTo({ top: 0 }); };
}

function cargaPartida(no) {
  /* La lista de sugerencias y la cuenta atrás son de la partida anterior. */
  cierraSugerencias();
  clearInterval(cuentaAtras);
  const oculta = empresaDelDia(no, empresas, CALENDARIO.dias), guardada = resultados()[no];
  /* El calendario nombra una empresa que ya no está en los datos: se dice, en vez de romper la página. */
  if (!oculta) return sinPartida(no);
  /* `deHoy` se fija al empezar y se guarda con la partida (`h`): una empezada a las 23:50 y acabada a las 00:05 sigue contando
     para la racha (ver `cuentaParaRacha`), también si por el camino se vuelve a cargar (el calendario, otra pestaña, la página entera). */
  const deHoy = guardada?.h ?? (juego?.no === no ? juego.deHoy : no === numeroDelDia());
  juego = { no, deHoy, oculta, intentos: [], filas: [], done: false, won: false };
  if (guardada) {
    /* Cada intento se guardó con su fila de casillas (`c`): aunque después cambien los datos, la partida se ve como se jugó.
       También si la empresa dicha ya no está en el juego: queda su ticker. */
    guardada.g.forEach((ticker, i) => {
      const e = porTicker(ticker), fila = resultadosDe(guardada.c?.[i]) ? guardada.c[i] : e && filaDe(e, oculta);
      if (!fila) return; // de antes de guardar las filas y ya sin empresa: no hay con qué pintarla
      juego.intentos.push(e ?? { nombre: ticker, ticker });
      juego.filas.push(fila);
    });
    juego.done = guardada.done;
    juego.won = guardada.won;
  }
  if (juego.done) juego.acabadaEl = numeroDelDia();
  pinta();
  dibujaGrafico(true);
}

/** El botón de idioma abre la misma partida que se está viendo: su día, si no es el de hoy, y su reto, si lo hay. */
function enlazaIdioma(no) {
  $('btn-idioma').search = reto?.no === no ? `?d=${no}&r=${reto.codigo}` : no === numeroDelDia() ? '' : `?d=${no}`;
}

/** Un día sin empresa: solo el aviso y, si no es hoy, la salida a la partida de hoy. */
function sinPartida(no) {
  juego = null;
  enlazaIdioma(no);
  ['challenge', 'play', 'board', 'chart-card', 'date-badge'].forEach((id) => { $(id).hidden = true; });
  $('date-label').textContent = '';
  $('end').className = 'cz-card cz-end';
  $('end').innerHTML = `<p class="cz-story">${t.partida.sinEmpresa}</p>${no === numeroDelDia() ? '' : `<div class="cz-next">${botonHoy()}</div>`}`;
  $('end').hidden = false;
  enlazaBotonHoy();
}

function guarda() {
  const r = resultados();
  r[juego.no] = { g: juego.intentos.map((e) => e.ticker), c: juego.filas, h: juego.deHoy, done: juego.done, won: juego.won };
  store.set('results', r);
}

// ---------- Gráfico ----------
let animacion = null;
function dibujaGrafico(animar) {
  const cv = $('chart'), ctx = cv.getContext('2d'), s = juego.oculta.serie;
  const tema = getComputedStyle(cv), color = (v) => tema.getPropertyValue(v).trim();
  const dpr = devicePixelRatio || 1, rect = cv.getBoundingClientRect();
  const W = rect.width || 528, H = rect.height || 200;
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const pad = 12, mn = Math.min(...s), mx = Math.max(...s), span = (mx - mn) || 1;
  const x = (i) => pad + (i / (s.length - 1)) * (W - pad * 2);
  const y = (v) => H - pad - ((v - mn) / span) * (H - pad * 2) * 0.86 - (H - pad * 2) * 0.07;
  const cambio = (s[s.length - 1] / s[0] - 1) * 100, kpi = $('chart-change');
  kpi.textContent = t.grafico.cambio(cambio);
  kpi.className = `cz-kpi cz-num ${cambio >= 0 ? 'cz-pos' : 'cz-neg'}`;
  /* La línea, verde si en cinco años ha subido y roja si ha bajado: lo mismo que dice la cifra. */
  const linea = color(cambio >= 0 ? '--hit' : '--miss'), rejilla = color('--line');
  if (animacion) cancelAnimationFrame(animacion);
  const t0 = performance.now(), dur = animar && !reducido() ? 700 : 0;
  function frame(ahora) {
    const p = dur ? Math.min(1, (ahora - t0) / dur) : 1, e = 1 - (1 - p) ** 3, n = Math.max(2, Math.round(e * s.length));
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = rejilla; ctx.lineWidth = 1;
    for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(pad, pad + (k * (H - pad * 2)) / 5); ctx.lineTo(W - pad, pad + (k * (H - pad * 2)) / 5); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x(0), H - pad);
    for (let i = 0; i < n; i++) ctx.lineTo(x(i), y(s[i]));
    ctx.lineTo(x(n - 1), H - pad); ctx.closePath(); ctx.globalAlpha = 0.12; ctx.fillStyle = linea; ctx.fill(); ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let i = 0; i < n; i++) (i ? ctx.lineTo(x(i), y(s[i])) : ctx.moveTo(x(i), y(s[i])));
    ctx.strokeStyle = linea; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    if (p === 1) {
      const lx = x(s.length - 1), ly = y(s[s.length - 1]);
      ctx.beginPath(); ctx.arc(lx, ly, 10, 0, Math.PI * 2); ctx.globalAlpha = 0.2; ctx.fillStyle = linea; ctx.fill(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(lx, ly, 4.5, 0, Math.PI * 2); ctx.fillStyle = linea; ctx.fill();
    } else animacion = requestAnimationFrame(frame);
  }
  frame(t0);
}

/** ¿Esta partida cuenta para la racha? La de hoy, o la de ayer si se cargó ayer y se está terminando después de las 00:00. */
const cuentaParaRacha = () => juego.deHoy && juego.no >= numeroDelDia() - 1;

/**
 * Cada medio minuto y al volver a la pestaña: si ha pasado la medianoche,
 * a la empresa nueva, salvo que haya una partida a medias (se deja acabar) o
 * recién acabada después de las 00:00 (se deja ver el resultado).
 */
function vigilaElDia() {
  const hoy = numeroDelDia();
  if (!juego) return;
  if (!juego.deHoy || juego.no >= hoy) return;
  const aMedias = juego.intentos.length > 0 && !juego.done;
  const recienAcabada = juego.done && juego.acabadaEl >= hoy;
  /* Solo la fecha: repintar todo borraría los avisos y el «Enlace copiado». */
  if (cuentaParaRacha() && (aMedias || recienAcabada)) pintaFecha();
  else cargaPartida(hoy);
}

function pintaFecha() {
  $('date-label').textContent = t.partida.dia(fechaDe(juego.no), juego.no, juego.no === numeroDelDia());
  $('date-badge').hidden = cuentaParaRacha();
  enlazaIdioma(juego.no);
}

// ---------- Pintar ----------
/** `nuevo`: se acaba de hacer un intento, y su fila y su pista entran con animación. */
function pinta(nuevo = false) {
  /* Una vez: las mismas pintan las pistas y anuncian la siguiente (una que no sale no se anuncia). */
  const lista = pistas(juego.oculta), n = juego.intentos.length;
  $('chart-card').hidden = false; // un día sin empresa lo esconde
  pintaFecha();
  pintaReto();
  $('hints').innerHTML = lista.filter(([a]) => n >= a && !juego.done)
    .map(([a, cual, v]) => `<span class="cz-hint ${nuevo && a === n ? 'cz-fresh' : ''}">${t.pistas[cual]}: <b>${esc(v)}</b></span>`).join('');
  pintaTablero(nuevo);
  $('play').hidden = juego.done;
  $('end').hidden = !juego.done;
  if (juego.done) pintaFinal();
  else { $('attempt').textContent = n + 1; $('msg').textContent = ''; }
  $('dots').innerHTML = Array.from({ length: MAX_INTENTOS }, (_, i) => `<i class="${i < n ? (juego.won && i === n - 1 ? 'cz-on' : 'cz-bad') : ''}"></i>`).join('');
  const siguiente = lista.find(([a]) => n < a)?.[0];
  $('next-hint').textContent = siguiente && !juego.done ? t.partida.siguientePista(siguiente) : '';
}

function pintaTablero(nuevo) {
  const filas = $('rows'), n = juego.intentos.length;
  filas.innerHTML = '';
  $('board').hidden = n === 0;
  juego.intentos.forEach((e, i) => {
    const animar = nuevo && i === n - 1, fila = document.createElement('div');
    fila.className = `cz-row${e === juego.oculta ? ' cz-target' : ''}`;
    fila.innerHTML = `<div class="cz-name" title="${esc(e.nombre)}">${esc(e.nombre)}</div>${resultadosDe(juego.filas[i]).map((r, k) => {
      const dice = etiquetaCasilla(k, r, t);
      return `<div class="cz-tile cz-${r}${animar ? ' cz-flip' : ''}" style="animation-delay:${k * 90}ms" title="${dice}" aria-label="${dice}"></div>`;
    }).join('')}`;
    filas.appendChild(fila);
  });
  const fallo = n > 0 && juego.intentos[n - 1] !== juego.oculta;
  $('reading').innerHTML = fallo ? lectura(resultadosDe(juego.filas[n - 1]), t).map((dice) => `<b>${dice}</b>`).join(', ') : '';
}

const STATS_VACIAS = { played: 0, won: 0, streak: 0, max: 0, dist: Array(MAX_INTENTOS).fill(0), last: 0 };
/* Una copia: `apuntaEstadisticas` modifica lo que recibe, y sin localStorage modificaría la constante. */
const statsGuardadas = () => store.get('stats', null) ?? structuredClone(STATS_VACIAS);

/** Las estadísticas, con la racha a 0 si ayer no se terminó la partida: la guardada solo se recalcula al acabar la de hoy. */
function stats() {
  const st = statsGuardadas();
  return st.last >= numeroDelDia() - 1 ? st : { ...st, streak: 0 };
}

function compartir() {
  return textoCompartir({ no: juego.no, filas: juego.filas, gano: juego.won, racha: stats().streak, hoy: cuentaParaRacha(), url: urlJuego() }, t);
}

let cuentaAtras = null, esperaCopiado;
function pintaFinal() {
  const o = juego.oculta, n = juego.intentos.length;
  const contraReto = reto?.no === juego.no
    ? `<div class="cz-social">${t.final.quienReto} <b>${nota(reto.info.gano, reto.info.intentos)}</b><span>${t.final.tu} <b>${nota(juego.won, n)}</b></span></div>` : '';
  $('end').className = `cz-card cz-end${juego.won ? '' : ' cz-lost'}`;
  $('end').innerHTML = `
    <div class="cz-verdict">${juego.won ? t.final.aciertos[n - 1] : t.final.fallo}</div>
    <div class="cz-answer">${esc(o.nombre)} <span>${o.ticker === o.nombre ? '' : `${esc(o.ticker)} `}${bandera(o)} ${t.paises[o.pais]}</span></div>
    <p class="cz-story">${esc(o.historia)}</p>
    <div class="cz-facts">
      <div class="cz-fact"><div class="cz-eyebrow">${t.casillas[0].nombre}</div><div class="cz-v">${esc(t.sector(o.sector))}</div></div>
      <div class="cz-fact"><div class="cz-eyebrow">${t.final.salida}</div><div class="cz-v cz-num">${esc(o.salida)}</div></div>
      <div class="cz-fact"><div class="cz-eyebrow">${t.casillas[2].nombre}</div><div class="cz-v cz-num">${t.capitalizacion(o.cap)}</div></div>
      <div class="cz-fact"><div class="cz-eyebrow">${t.casillas[3].nombre}</div><div class="cz-v cz-num">${t.dividendo(o.div)}</div></div>
    </div>
    ${contraReto}
    <div class="cz-compartir">
      <span>${t.final.reta}</span>
      <button class="cz-redondo" id="cz-btn-link" type="button" aria-label="${t.final.copiar}" title="${t.final.copiar}">${ICONO_ENLACE}</button>
      <a class="cz-redondo" href="https://api.whatsapp.com/send?text=${encodeURIComponent(compartir())}" target="_blank" rel="noopener" aria-label="${t.final.whatsapp}" title="${t.final.whatsapp}">${ICONO_WHATSAPP}</a>
      <span class="cz-copiado" id="cz-copiado" role="status"></span>
    </div>
    <label class="cz-manual" id="cz-manual" hidden>${t.final.copiaTu}<input type="text" readonly></label>
    <div class="cz-next">${juego.no < numeroDelDia() ? botonHoy() : `${t.final.siguiente} <b class="cz-num" id="cz-countdown">--:--:--</b>`}</div>`;
  /* El enlace solo: la frase y la cuadrícula van con WhatsApp. WhatsApp, por
     api.whatsapp.com y no por wa.me: al redirigir, wa.me cambia cada emoji
     por «�» (comprobado el 22-10-2026). */
  $('btn-link').onclick = async () => {
    const url = enlaceReto({ url: urlJuego(), no: juego.no, codigo: codigoReto(juego.filas, juego.won) });
    try {
      await navigator.clipboard.writeText(url);
      /* El texto se escribe al copiar (y no solo se enseña): así lo lee el lector de pantalla, también al copiar dos veces seguidas. */
      const aviso = $('copiado');
      aviso.textContent = '';
      setTimeout(() => { aviso.textContent = t.final.copiado; }, 50);
      clearTimeout(esperaCopiado);
      esperaCopiado = setTimeout(() => { aviso.textContent = ''; }, 2500);
    } catch {
      /* Sin portapapeles (http, permisos): el enlace en un campo, ya seleccionado. */
      const caja = $('manual'), campo = caja.querySelector('input');
      caja.hidden = false;
      campo.value = url;
      campo.focus();
      campo.select();
    }
  };
  enlazaBotonHoy();
  clearInterval(cuentaAtras);
  const tic = () => {
    const s = segundosHastaMedianoche(), el = $('countdown');
    if (!el) return clearInterval(cuentaAtras);
    if (juego.no < numeroDelDia()) { clearInterval(cuentaAtras); return vigilaElDia(); }
    el.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };
  tic();
  cuentaAtras = setInterval(tic, 1000);
}

// ---------- Reto ----------
/** El aviso del reto, solo sobre la partida de su día y hasta que se cierra. */
function pintaReto() {
  const caja = $('challenge');
  caja.hidden = !reto || reto.no !== juego.no || reto.cerrado;
  if (caja.hidden) return;
  const { info } = reto;
  const titulo = info.gano ? t.reto.gano(info.intentos) : t.reto.perdio;
  caja.innerHTML = `<div class="cz-grid">${esc(info.cuadricula)}</div><div><b>${titulo}</b><p>${t.reto.explica}</p></div><button type="button" aria-label="${t.cerrar}" id="cz-challenge-close">×</button>`;
  $('challenge-close').onclick = () => { reto.cerrado = true; caja.hidden = true; };
}

/** `?d=<nº>&r=<código>`: se juega la partida de ese día y se dice cómo le fue a quien retó (el código lo cuenta todo, ver juego.mjs).
    Sin código, solo se abre ese día: es como llega el botón de idioma. */
function leeReto() {
  const q = new URLSearchParams(location.search), no = Number(q.get('d')), codigo = q.get('r'), info = leeCodigoReto(codigo);
  /* Un día que no existe (o futuro, de un reloj adelantado) no es un reto. */
  if (!Number.isInteger(no) || no < 1 || no > numeroDelDia()) return null;
  if (codigo === null) return { no };
  if (!info) return null;
  /* Tu propio enlace (o uno con tu misma cuadrícula, que da igual) abre su día, pero no es un reto: no hay nada que enseñarte. */
  const mia = resultados()[no];
  const propio = Boolean(mia?.done) && Array.isArray(mia.c) && codigoReto(mia.c, mia.won) === codigo;
  return { no, codigo, info, propio };
}

// ---------- Confeti ----------
function confeti() {
  if (reducido()) return;
  const cv = $('confetti'), ctx = cv.getContext('2d');
  const W = (cv.width = innerWidth), H = (cv.height = innerHeight);
  const tema = getComputedStyle(cv), colores = ['--accent', '--hit', '--near', '--miss', '--fg'].map((v) => tema.getPropertyValue(v).trim()), trozos = [];
  for (let i = 0; i < 180; i++) {
    const izq = i % 2 === 0;
    trozos.push({
      x: izq ? -10 : W + 10, y: H * (0.55 + Math.random() * 0.3), vx: (izq ? 1 : -1) * (6 + Math.random() * 9), vy: -(10 + Math.random() * 10),
      w: 6 + Math.random() * 6, h: 4 + Math.random() * 6, rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3, color: colores[i % colores.length], vida: 1,
    });
  }
  cv.hidden = false;
  const t0 = performance.now();
  (function frame(ahora) {
    const t = (ahora - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    let vivos = 0;
    for (const p of trozos) {
      p.vy += 0.35; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (t > 2.2) p.vida -= 0.03;
      if (p.y > H + 20 || p.vida <= 0) continue;
      vivos++;
      ctx.save(); ctx.globalAlpha = Math.max(0, p.vida); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    if (vivos && t < 4.5) requestAnimationFrame(frame); else { ctx.clearRect(0, 0, W, H); cv.hidden = true; }
  })(t0);
}

// ---------- Intentos ----------
const sugerencias = () => (juego ? coincidencias($('guess-input').value, empresas, juego.intentos) : []);
/** Cuándo se propuso algo por última vez. Un doble clic o un doble Enter no da tiempo a leerlo, así que no lo confirma. */
let propuestaEn = -Infinity;
const PAUSA_MS = 500;

/** La empresa marcada vive solo en el DOM (la clase `cz-active`); `marca` es la posición que se marca al pintar, o ninguna. */
function pintaSugerencias(marca = -1, m = sugerencias()) {
  const caja = $('sugg'), q = $('guess-input').value;
  caja.hidden = m.length === 0;
  $('guess-input').setAttribute('aria-expanded', String(!caja.hidden));
  caja.classList.toggle('cz-up', $('guess-input').getBoundingClientRect().bottom > innerHeight * 0.72);
  caja.innerHTML = m.map((e, i) => `<button type="button" role="option" id="cz-opt-${i}" tabindex="-1" data-t="${esc(e.ticker)}"><span>${esc(e.nombre)}${apodo(q, e) ? ` <em>${esc(apodo(q, e))}</em>` : ''}</span><small>${esc(e.ticker)} ${bandera(e)} ${esc(t.sector(e.sector))}</small></button>`).join('');
  caja.dataset.titulo = '';
  caja.scrollTop = 0;
  marcaSugerencia(caja.querySelectorAll('button')[marca]);
}

/** Cerrar es también vaciar: una lista cerrada no guarda ninguna marca que Enter pudiera leer. */
function cierraSugerencias() {
  $('sugg').hidden = true;
  $('sugg').innerHTML = '';
  $('guess-input').setAttribute('aria-expanded', 'false');
  $('guess-input').removeAttribute('aria-activedescendant');
}

/**
 * Marca `b` (o ninguna) y se lo dice al lector de pantalla. Flechas y ratón marcan la misma, así nunca se ven dos.
 * La del ratón (`raton`) solo se ve: no desplaza la lista bajo el puntero ni la manda Enter, que basta con rozar
 * la lista para marcar una y no se debe gastar un intento en ella; la de las flechas se deja a la vista.
 */
function marcaSugerencia(b, raton = false) {
  const caja = $('sugg');
  caja.querySelectorAll('button').forEach((o) => { o.classList.toggle('cz-active', o === b); o.setAttribute('aria-selected', String(o === b)); });
  caja.classList.toggle('cz-raton', Boolean(b) && raton);
  if (b) $('guess-input').setAttribute('aria-activedescendant', b.id); else $('guess-input').removeAttribute('aria-activedescendant');
  if (!raton) enVista(b);
}

/**
 * Desplaza la lista (no la página, como haría scrollIntoView) para que se vea el botón `b`.
 * Con el primero sube del todo, para que se vea también el título. `offsetTop` cuenta desde la
 * caja (es `absolute`) y no le afecta la animación con la que se abre.
 */
function enVista(b) {
  if (!b) return;
  const caja = $('sugg'), y = b === caja.firstElementChild ? 0 : b.offsetTop;
  if (y < caja.scrollTop) caja.scrollTop = y;
  else if (y + b.offsetHeight > caja.scrollTop + caja.clientHeight) caja.scrollTop = y + b.offsetHeight - caja.clientHeight;
}

/**
 * Con las flechas: marca la siguiente o la anterior y desplaza la lista para que se vea.
 * Sin nada marcado, ↓ empieza por la primera y ↑ por la última (la pegada al input si la
 * lista se abre hacia arriba). Con la lista oculta (Escape, clic fuera) se vuelve a pintar,
 * para no marcar a ciegas una empresa que no se ve.
 */
function mueveActiva(paso) {
  propuestaEn = -Infinity; // lo que se elige con las flechas se puede confirmar enseguida
  const caja = $('sugg');
  if (caja.hidden) pintaSugerencias();
  const botones = [...caja.querySelectorAll('button')];
  if (!botones.length) return;
  const ahora = botones.findIndex((b) => b.classList.contains('cz-active'));
  const i = ahora < 0 ? (paso > 0 ? 0 : botones.length - 1) : Math.max(0, Math.min(ahora + paso, botones.length - 1));
  marcaSugerencia(botones[i]);
}

/** El aviso va también de título en la lista: abierta, tapa el de debajo. */
function sacude(msg) {
  $('msg').textContent = $('sugg').dataset.titulo = msg;
  const g = $('guess-box');
  g.classList.remove('cz-shake'); void g.offsetWidth; g.classList.add('cz-shake');
}

/**
 * Lo que manda Enter sin una sugerencia marcada: la que se ha escrito entera
 * (nombre o ticker), o la única que casa. Si casan varias, no se adivina:
 * se marca la primera y se pide elegir, para no gastar un intento en una
 * empresa que nadie ha escogido.
 */
function laEscrita() {
  const q = normaliza($('guess-input').value);
  if (!q) return { aviso: t.avisos.vacio };
  /* El nombre entero manda. Un ticker corto («ba», «mc») no: también es el principio de otros nombres. */
  const porNombre = empresas.find((e) => claves(e).nombre === q);
  if (porNombre) return juego.intentos.includes(porNombre) ? { aviso: t.avisos.yaProbada(porNombre.nombre) } : { empresa: porNombre };
  const m = sugerencias();
  if (m.length === 1) return { empresa: m[0] };
  const propone = (lista, aviso) => { pintaSugerencias(0, lista); propuestaEn = performance.now(); return { aviso }; };
  if (m.length > 1) return propone(m, t.avisos.varias);
  const dicha = coincidencias(q, juego.intentos, [], 1)[0];
  if (dicha) return { aviso: t.avisos.yaProbada(dicha.nombre) };
  /* Una errata: se propone en la lista y se marca, pero no se manda sin que se confirme. */
  const cerca = parecidas(q, empresas), nuevas = cerca.filter((c) => !juego.intentos.includes(c.empresa));
  if (nuevas.length) {
    const [{ empresa: e, apodo: alias }] = nuevas, nombre = alias ? `${alias} (${e.nombre})` : e.nombre;
    return propone(nuevas.map((c) => c.empresa), nuevas.length > 1 ? t.avisos.quizasVarias : t.avisos.quizas(nombre));
  }
  if (cerca.length) return { aviso: t.avisos.yaProbada(cerca[0].empresa.nombre) };
  return { aviso: t.avisos.noEsta };
}

function prueba(empresa) {
  const caja = $('sugg'), marcada = !caja.classList.contains('cz-raton') && caja.querySelector('.cz-active');
  if (!empresa && marcada) {
    if (performance.now() - propuestaEn < PAUSA_MS) return;
    empresa = porTicker(marcada.dataset.t);
  }
  if (!empresa) { const r = laEscrita(); if (!r.empresa) return sacude(r.aviso); empresa = r.empresa; }
  if (juego.done || juego.intentos.includes(empresa)) return;
  juego.intentos.push(empresa);
  juego.filas.push(filaDe(empresa, juego.oculta));
  if (empresa === juego.oculta) { juego.done = true; juego.won = true; } else if (juego.intentos.length >= MAX_INTENTOS) juego.done = true;
  if (juego.done) juego.acabadaEl = numeroDelDia();
  if (juego.done && cuentaParaRacha()) apuntaEstadisticas();
  guarda();
  $('guess-input').value = ''; cierraSugerencias();
  pinta(true);
  if (juego.won) setTimeout(confeti, 4 * 90 + 300);
  if (!juego.done) $('guess-input').focus();
}

function apuntaEstadisticas() {
  const st = statsGuardadas();
  /* `>=` y no `===`: una pestaña vieja no puede apuntar un día anterior al último ya contado. */
  if (st.last >= juego.no) return;
  st.played++;
  if (juego.won) {
    st.won++;
    st.streak = st.last === juego.no - 1 ? st.streak + 1 : 1;
    st.max = Math.max(st.max, st.streak);
    st.dist[juego.intentos.length - 1]++;
  } else st.streak = 0;
  st.last = juego.no;
  store.set('stats', st);
}

function abreEstadisticas() {
  const st = stats(), cuerpo = $('stats-body');
  if (!st.played) cuerpo.innerHTML = `<p>${t.estadisticas.vacias}</p>`;
  else {
    const mx = Math.max(1, ...st.dist);
    cuerpo.innerHTML = `<div class="cz-stats">${[[st.played, t.estadisticas.jugadas], [t.estadisticas.porcentaje(Math.round((st.won / st.played) * 100)), t.estadisticas.acierto], [st.streak, t.estadisticas.racha], [st.max, t.estadisticas.mejorRacha]].map(([n, l]) => `<div class="cz-stat"><div class="cz-n">${n}</div><div class="cz-l">${l}</div></div>`).join('')}</div>
      <div><div class="cz-eyebrow" style="margin-bottom:6px">${t.estadisticas.reparto}</div><div class="cz-dist">${st.dist.map((v, i) => `<div><span>${i + 1}</span><div class="cz-bar" style="width:${Math.max(8, (v / mx) * 100)}%">${v}</div></div>`).join('')}</div></div>`;
  }
  $('statsbox').hidden = false;
}

// ---------- Calendario ----------
let mes = null;
function abreCalendario() {
  const d = fechaDe(juego?.no ?? numeroDelDia());
  mes = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  pintaCalendario();
  $('calbox').hidden = false;
}

function pintaCalendario() {
  const y = mes.getUTCFullYear(), m = mes.getUTCMonth(), hoy = numeroDelDia(), r = resultados();
  $('cal-title').textContent = t.calendario.mes(mes);
  const dias = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), hueco = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
  let html = t.calendario.semana.map((d) => `<div class="cz-dow">${d}</div>`).join('') + '<div class="cz-blank"></div>'.repeat(hueco);
  for (let d = 1; d <= dias; d++) {
    const no = numeroDe(y, m, d), jugable = no >= 1 && no <= hoy, res = r[no];
    const cls = [no === hoy ? 'cz-today' : '', res?.done ? (res.won ? 'cz-won' : 'cz-lostday') : '', no === juego?.no ? 'cz-current' : ''].join(' ');
    html += `<button type="button" class="${cls}" data-no="${no}" ${jugable ? '' : 'disabled'} aria-label="${t.calendario.dia(d)}">${d}</button>`;
  }
  $('cal').innerHTML = html;
  $('cal').querySelectorAll('button[data-no]').forEach((b) => { b.onclick = () => { cargaPartida(Number(b.dataset.no)); $('calbox').hidden = true; }; });
  $('cal-prev').disabled = Date.UTC(y, m, 1) <= EPOCH_UTC;
  $('cal-next').disabled = numeroDe(y, m + 1, 1) > hoy;
}

// ---------- Arranque ----------
/** Los textos y las empresas de un idioma son los de src/idiomas/. */
export function arranca(textos, lista) {
  t = textos;
  empresas = lista;
  $('guess-input').addEventListener('input', () => pintaSugerencias());
  /* Solo si el puntero se ha movido de verdad: cuando las flechas desplazan la lista bajo un puntero quieto, el navegador
     también avisa, y la marca saltaría a la fila que queda debajo. */
  let puntero = '';
  $('sugg').addEventListener('mousemove', (e) => {
    const donde = `${e.clientX},${e.clientY}`, b = e.target.closest('button');
    if (donde === puntero) return;
    puntero = donde;
    if (b && !b.classList.contains('cz-active')) marcaSugerencia(b, true);
  });
  $('sugg').addEventListener('click', (e) => {
    const empresa = porTicker(e.target.closest('button')?.dataset.t);
    if (empresa) prueba(empresa);
  });
  /* Enter mantenido, en el campo o en «Probar», cuenta una vez: si no, la repetición confirmaría la empresa que se acaba de proponer. */
  $('guess-box').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.repeat) { e.preventDefault(); e.stopPropagation(); } }, true);
  $('guess-input').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { mueveActiva(1); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { mueveActiva(-1); e.preventDefault(); }
    else if (e.key === 'Enter') { prueba(); e.preventDefault(); }
    else if (e.key === 'Escape') cierraSugerencias();
  });
  document.addEventListener('click', (e) => { if (!$('guess-box').contains(e.target)) cierraSugerencias(); });
  $('btn-guess').onclick = () => prueba();
  $('btn-help').onclick = () => { $('help').hidden = false; };
  $('btn-help-close').onclick = () => { $('help').hidden = true; $('guess-input').focus(); };
  $('btn-stats').onclick = abreEstadisticas;
  $('btn-stats-close').onclick = () => { $('statsbox').hidden = true; };
  $('btn-cal').onclick = abreCalendario;
  $('btn-cal-close').onclick = () => { $('calbox').hidden = true; };
  $('cal-prev').onclick = () => { mes = new Date(Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth() - 1, 1)); pintaCalendario(); };
  $('cal-next').onclick = () => { mes = new Date(Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth() + 1, 1)); pintaCalendario(); };
  document.querySelectorAll('.cz-overlay').forEach((o) => o.addEventListener('click', (e) => { if (e.target === o) o.hidden = true; }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.cz-overlay').forEach((o) => { o.hidden = true; }); });
  let redibujo = 0;
  addEventListener('resize', () => { cancelAnimationFrame(redibujo); redibujo = requestAnimationFrame(() => juego && dibujaGrafico(false)); });
  /* Otra pestaña ha jugado esta partida: el navegador avisa con `storage` (solo a las demás pestañas), y esta la vuelve a cargar al día. */
  addEventListener('storage', (e) => {
    if (e.key !== `${GUARDADO}results` || !juego) return;
    const deEsta = (v) => { try { return JSON.stringify(JSON.parse(v ?? '{}')[juego.no] ?? null); } catch { return null; } };
    if (deEsta(e.oldValue) === deEsta(e.newValue)) return;
    cargaPartida(juego.no);
    sacude(t.avisos.otraPestana);
  });
  /* Al volver con «atrás», el navegador puede devolver la página tal como se dejó. Si la partida ha seguido en el otro idioma,
     se carga la guardada, para no escribirle encima; si no, se deja la que hay, que sin almacenamiento es la única. */
  addEventListener('pageshow', (e) => {
    if (!e.persisted || !juego) return;
    vigilaElDia();
    if (resultados()[juego.no]?.g.length > juego.intentos.length) cargaPartida(juego.no);
  });
  setInterval(vigilaElDia, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) vigilaElDia(); });

  const llega = leeReto();
  if (llega?.info && !llega.propio) reto = llega;
  /* El día que trae el botón de idioma vale para esta vez: al recargar sale la partida de hoy, como si se hubiera abierto del calendario. */
  if (llega && !llega.info) history.replaceState(null, '', location.pathname);
  cargaPartida(llega?.no ?? numeroDelDia());
  if (!reto && !store.get('seen', false)) {
    $('help').hidden = false;
    store.set('seen', true);
  }
}
