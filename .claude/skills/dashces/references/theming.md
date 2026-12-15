<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Cómo crear un tema

Un tema es **un conjunto de valores semánticos**: colores, familia tipográfica, escalas, radios, tamaños,
geometría de texturas, duraciones. Los componentes nunca cambian: leen tokens de componente que apuntan
a esos semánticos. `dashces-light` se creó así, sin tocar una línea de componente.

## 1. Copia un tema existente

```text
packages/tokens/src/themes/
├─ dashces-dark/semantic.json
└─ mi-marca/semantic.json      ← copia de dashces-dark
```

El nombre de la carpeta es el nombre del tema y el valor de `data-theme`. Si contiene `light`, el CSS
declara `color-scheme: light` (barras de scroll y controles nativos claros).

## 2. Agrega los primitivos que falten

Los valores crudos viven en `packages/tokens/src/primitives/` (`color.json`, `scale.json`). Ahí los
nombres pueden describir apariencia (`cobalt.500`, `stone.150`, `radius.8`). Un tema **no define
primitivos**: solo apunta a ellos.

```json
"cobalt": { "500": { "$value": { "colorSpace": "srgb", "components": [0.1843, 0.3569, 0.9176], "hex": "#2F5BEA" } } }
```

## 3. Cambia los semánticos

En `mi-marca/semantic.json`, cambia solo los `$value`. Los nombres no cambian: el build falla si un tema
define tokens distintos a `dashces-dark`.

| Qué cambiar | Tokens |
| --- | --- |
| Superficies y texto | `color.canvas`, `surface`, `surface-raised`, `surface-sunken`, `surface-hover`, `surface-inverse`, `border`, `border-strong`, `text`, `text-muted`, `text-faint`, `text-inverse` |
| Acento y peligro | `color.accent`, `accent-border`, `danger` |
| Foco, sombras y velos | `color.focus-ring`, `ring`, `shadow`, `scrim` |
| Tipografía | `font.family.base` y, si hace falta, tamaños y pesos de `typography.*` |
| Formas | `radius.card`, `panel`, `row`, `control` (botones y campos), `checkbox`, `swatch`, `pill` (avatares y puntos) |
| Espacio y tamaños | `space.*`, `size.*` (controles de 44, barra lateral, gráficas) |
| Texturas de gráficas | `color.chart-N-ink` / `chart-N-base` (tinta y fondo) y `texture.N.kind / spacing / stroke-width / angle / dot-radius` (forma) |
| Movimiento | `duration.*`, `easing.*` |

## 4. Respeta las reglas que valen en todo tema

- `accent` es escaso: solo para lo más importante y puntual de una vista, máximo un uso por widget.
  Nunca decorativo ni en botones.
- `danger` solo marca lo vencido o negativo.
- Todo lo demás es escala de grises; la jerarquía se hace con tamaño, peso y contraste.
- Las gráficas distinguen categorías con texturas, ordenadas de la más clara a la más oscura.
- Contraste AA: `text`, `text-muted`, `text-faint`, `accent` y `danger` deben dar al menos 4.5:1 sobre
  `surface` y `canvas`; `text-inverse` sobre `surface-inverse` y sobre `accent`.

## 5. Construye y prueba

```bash
npm run tokens:build     # genera dist/themes/mi-marca.css y lo agrega a theme.css
npm run tokens:lint      # capas, nombres por función y mismos tokens en todos los temas
npm test                 # cada story corre una vez por tema, con revisión de accesibilidad
```

El tema aparece solo en el selector de tema de Storybook y en un proyecto de Vitest propio
(`storybook:mi-marca`): si un color no da contraste, la prueba de accesibilidad falla.

## 6. Carga la fuente

Los tokens nombran la familia; la app la carga. En Storybook se importa en
`apps/storybook/.storybook/preview.tsx` (por ejemplo `@fontsource/ibm-plex-sans`). En Next.js, con
`next/font` o un `@font-face` propio, con el mismo nombre de familia que el token.

## 7. Úsalo en la app

```css
@import "tailwindcss";
@import "@dashces/tokens/theme.css";
@source "../node_modules/@dashces/ui";
```

```html
<html data-theme="mi-marca">
```

`data-theme` también funciona en cualquier contenedor: una sección puede usar otro tema que el resto de
la página.
