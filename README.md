# Stockdle

[![Tecnologías](https://skillicons.dev/icons?i=astro,js,html,css)](https://skillicons.dev)

Un juego diario en la línea de Wordle: cada día hay una empresa cotizada oculta y solo ves su gráfico de cinco años, sin nombre ni precios. Tienes seis intentos para adivinarla.

Se juega en [quique-such.github.io/stockdle](https://quique-such.github.io/stockdle/), y en inglés en [/en/](https://quique-such.github.io/stockdle/en/).

<img src="docs/preview.png" width="560" alt="Stockdle a media partida, con un reto recibido">

## Cómo se juega

- Escribes una empresa y el juego la compara con la oculta en cuatro casillas: sector, país, capitalización y dividendo.
- Verde es acierto, amarillo es cerca y, en las cifras, una flecha dice si la oculta es más grande o reparte más.
- A partir del segundo fallo salen pistas: año de salida a bolsa, ciudad de la sede, a qué se dedica e inicial.
- Al acabar puedes retar a un amigo. El enlace lleva tu cuadrícula, sin las empresas que has dicho, y él juega la misma empresa.
- Puedes buscar una empresa por su nombre, por sus siglas en bolsa o por una marca suya: «zara» lleva a Inditex. Si hay una errata, te propone la más parecida sin gastar el intento.
- La empresa cambia a las 00:00 de Madrid. Los días anteriores se pueden jugar desde el calendario, pero no cuentan para la racha.

Hay 128 empresas: el IBEX 35 y las grandes de Estados Unidos y Europa.

## Cómo funciona

Es una página estática, sin servidor ni cuentas. Las partidas, la racha y las estadísticas se guardan en el navegador.

- **Las reglas** están en `src/lib/juego.mjs`, sin DOM ni red, y tienen sus tests.
- **La empresa de cada día** sale de `datos/calendario.json`, un calendario fijo en el que una empresa no repite hasta 120 días después. Es un fichero y no una fórmula para que añadir una empresa no cambie los días ya jugados.
- **Cada intento se guarda con sus casillas**, una letra por casilla. Así una partida se sigue viendo como se jugó aunque después cambien los datos de las empresas.
- **El reto** viaja entero en el enlace (`?d=15&r=gkx00`): el día, si se acertó y las casillas de cada intento, en dos caracteres cada uno.
- **Los datos** tienen dos partes, en ficheros aparte que la página junta al compilar. Para corregir un texto no hace falta volver a traer nada:
  - Lo que no cambia de un día para otro está escrito a mano. En `datos/universo.json`, lo que vale para los dos idiomas: sector, país de la sede legal, año de salida a bolsa y las marcas por las que se la busca (Zara para Inditex). En `datos/es.json` y `datos/en.json`, los textos de cada uno: sede, a qué se dedica y una frase de historia.
  - Lo que sí cambia lo trae `npm run datos` de Yahoo Finance: el gráfico semanal de cinco años, la capitalización (acciones en circulación por precio, pasada a euros) y la rentabilidad por dividendo (lo repartido en el último año entre el precio).
  - Si un dato de Yahoo no sirve, se pone a mano en `datos/universo.json`: `acciones` (las de Berkshire, que tiene dos clases) o `dividendo` (el importe anual por acción).

Yahoo no ofrece esos datos como una API oficial, así que pueden fallar o cambiar. El script va despacio y, si una empresa falla, se queda con los datos que ya tenía. `npm run datos:verificar` dice de cuándo es el gráfico más viejo.

## Cómo ejecutarlo

```bash
npm install
npm test             # las reglas y los datos
npm run dev          # http://localhost:4321/stockdle
npm run build        # el sitio estático, en dist/
npm run datos        # vuelve a traer los datos de Yahoo Finance
npm run datos ITX    # solo los de una empresa
npm run calendario   # rehace los días aún no jugados del calendario
```

Cada PR pasa los tests y compila, y cada push a `main` además publica el sitio en GitHub Pages (`.github/workflows/publicar.yml`). Si un test falla, no se publica.

Los datos se actualizan solos cada sábado (`.github/workflows/datos.yml`), así que el «hoy» del gráfico es el de la última actualización. Las empresas que fallen se quedan con los de la semana anterior, y la ejecución sale en rojo para que se note.

## Contenido

| Fichero | Qué es |
|---|---|
| `src/lib/juego.mjs` | Las reglas: casillas, pistas, calendario, reto y texto para compartir |
| `src/lib/datos.mjs` | La conversión de lo que da Yahoo Finance en una empresa del juego |
| `src/scripts/stockdle.mjs` | La página: partida, gráfico, resultado, estadísticas y calendario |
| `src/textos/es.mjs`, `src/textos/en.mjs` | Todo lo que el juego dice en pantalla en cada idioma, y cómo escribe cifras y fechas |
| `src/components/Juego.astro`, `src/styles/stockdle.css` | El HTML y los estilos |
| `src/pages/`, `src/idiomas/` | Una página por idioma (la portada, en español, y `/en/`), y los textos y empresas de cada una |
| `datos/universo.json` | Las 128 empresas y lo escrito a mano que vale para los dos idiomas |
| `datos/es.json`, `datos/en.json` | La sede, a qué se dedica y la historia de cada empresa, en cada idioma |
| `datos/calendario.json` | Qué empresa toca cada día |
| `src/data/cifras.json` | Las cifras y el gráfico de cada empresa, generados por `npm run datos` |
| `scripts/` | Traer los datos y ampliar el calendario |
| `tests/` | Tests de las reglas y de los datos |
| `docs/preview.png` | La captura de arriba, al doble de resolución: el juego a 640 px de ancho, abierto con un reto (`?d=15&r=gkxuP00`) y con dos intentos hechos. Hay que rehacerla así si cambia el diseño |

## Pendiente

- Las frases de historia y de a qué se dedica cada empresa, los años de salida a bolsa y las sedes están sin revisar una a una.
- A Heineken le falta en Yahoo el dividendo de abril de 2026 y su rentabilidad sale baja. El script avisa además de las empresas que han hecho más o menos pagos que el año anterior (once en la última actualización): hay que comprobar una a una si es real o un fallo del dato.
- No hay forma de retirar una empresa que ya ha salido en el calendario.
- La respuesta se puede ver en el código de la página, porque el calendario viaja con ella.
