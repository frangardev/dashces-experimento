<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# TextureDefs

**Categoría:** gráfica · **Estado:** beta

Texturas de gráficas generadas desde los tokens: `TextureDefs` define los `<pattern>` SVG y `TextureSwatch` muestra una textura suelta (leyendas, fundamentos).

```tsx
import { TextureDefs, TextureSwatch } from '@dashces/ui';
```

### TextureDefs

Definiciones SVG (`<defs>` con un `<pattern>` por textura) armadas solo con tokens:
tinta y fondo de `chart.texture.N.ink/base`, y forma, separación, grosor y ángulo de
`chart.texture.N.*`, leídos del tema activo. Va dentro de un `<svg>`.

```tsx
const id = useId();
<svg>
  <TextureDefs idPrefix={id} />
  <rect width={40} height={40} fill={textureFill(id, 1)} />
</svg>
```

### TextureSwatch

Muestra de una textura de gráfica. En una leyenda repite la textura de la rebanada o
etapa para unir el texto con la gráfica.

```tsx
<TextureSwatch texture={textureFor(0)} /> Contacto directo
```

## Cuándo usarlo

- Construir una gráfica nueva del sistema que distinga categorías o etapas: rellena cada forma con `fill={textureFill(id, textureFor(i))}`.
- Mostrar en una leyenda la textura de una rebanada o etapa: `TextureSwatch` junto al nombre ("Contacto directo").
- Documentar o previsualizar las texturas de un tema nuevo.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Mostrar un embudo de ventas por etapa. | FunnelChart (ya trae sus texturas) |
| Mostrar el reparto de leads por fuente. | PieChart con ChartLegend |
| Distinguir estados de una empresa (sin contacto, cliente…). | StatusLabel |
| Decorar un fondo o una tarjeta. | Nada: las texturas solo codifican datos |

## Props

### TextureDefsProps

Además acepta los atributos de `Omit<SVGAttributes<SVGDefsElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `idPrefix` | `string` | **obligatoria** | Prefijo de los ids de los `<pattern>`. Debe ser único en la página: usa `useId()`. Cada textura queda en `textureId(idPrefix, n)`; píntala con `fill={textureFill(idPrefix, n)}`. |
| `textures?` | `readonly number[]` | `todas` | Texturas a definir (1 … `textureCount`). |

### TextureSwatchProps

Además acepta los atributos de `Omit<SVGAttributes<SVGSVGElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `texture` | `number` | **obligatoria** | Textura a mostrar (1 … `textureCount`). Para el elemento `i` de una serie usa `textureFor(i)`. Obligatorio. |
| `size?` | `'sm' \| 'fill'` | `'sm'` | Tamaño. - `sm`: 14 × 14 con radio de muestra; para leyendas. - `fill`: ancho completo; el alto se lo da `className` (`h-32`). Para fundamentos o vistas previas. |
| `label?` | `string` | — | Nombre accesible. Sin él, la muestra es decorativa (`aria-hidden`), que es lo correcto cuando el texto de al lado ya nombra la categoría. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `TextureKind` | `'lines' \| 'crosshatch' \| 'dots'` | Forma de una textura. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Fondo | Rectángulo del mosaico en `chart.texture.N.base`. |
| Tinta | Líneas, cuadrícula o puntos en `chart.texture.N.ink`. Forma, separación, grosor, ángulo y radio salen de `chart.texture.N.*`, que apuntan a `texture.N.*` del tema. |
| Muestra (TextureSwatch) | SVG de 14 × 14 con radio de muestra que repite una textura. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `lines` | Líneas paralelas con ángulo (0 horizontales, 90 verticales, 45 = /). | La define el tema, no el componente. |
| `crosshatch` | Cuadrícula de líneas. | La define el tema. |
| `dots` | Puntos. | La define el tema. |
| `TextureSwatch size="sm"` | 14 × 14, radio de muestra. | Leyendas y listas. |
| `TextureSwatch size="fill"` | Ancho completo; el alto lo da className (h-32). | Fundamentos, vistas previas de tema. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Las texturas van de la más clara (1) a la más oscura (7). |
| cambio de tema | Al cambiar `data-theme`, colores y geometría se actualizan solos. |
| sin CSS del tema | Si las variables aún no cargan (render en servidor, pruebas), usa la geometría del tema por defecto. |
| textura fuera de rango | `TextureDefs` ignora números menores que 1 o mayores que `textureCount`. |

## Comportamiento

**Mouse**

- No es interactivo.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `—` | Sin paradas de teclado. |

## Contenido

- La textura nunca es el único lugar donde se lee una categoría: siempre hay un nombre al lado (leyenda, etiqueta de etapa).
- Usa las texturas en orden (`textureFor(i)`): la primera categoría o etapa lleva la más clara.
- Máximo `textureCount` (7) categorías por gráfica. Si hay más, agrupa las menores en "Otras".

## Accesibilidad

- **Rol:** `TextureDefs`: ninguno (son definiciones). `TextureSwatch`: decorativa (`aria-hidden`) o `img` si recibe `label`.
- **Nombre accesible:** `TextureSwatch`: `label`, solo cuando la muestra está sola, sin texto al lado.
- **Teclado:** Sin paradas.
- **Anuncios:** Ninguno: el dato lo da el texto de la leyenda o la tabla de la gráfica.
- La textura distingue categorías sin depender del color, también para personas con daltonismo y en impresión en grises.

## Reglas de color

- **accent:** Nunca. Las texturas son grises; el accent de una gráfica va en un solo dato (pill o celda), no en el relleno.
- **danger:** Nunca.

## Composición

- Dentro de un `<svg>`: `<TextureDefs idPrefix={useId()} />` y formas con `fill={textureFill(id, n)}`.
- En leyendas: `TextureSwatch` + nombre, con la misma textura que su forma.
- Lo usan por dentro FunnelChart, PieChart y ChartLegend.

## Sí y no

| Sí | No |
| --- | --- |
| Asignar texturas por orden de la serie con `textureFor(i)`, y fijar `texture` si un filtro quita categorías. | Elegir texturas "bonitas" a mano para cada gráfica. |
| Acompañar cada textura con su nombre. | Usar la textura como único indicador de la categoría. |
| Crear un tema nuevo cambiando `texture.N.*` y `color.chart-N-*`. | Dibujar un `<pattern>` SVG fijo en una gráfica. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `chart.texture.N.ink / base` | Tinta y fondo de cada textura (apuntan a `color.chart-N-*`). |
| `chart.texture.N.kind / spacing / stroke-width / angle / dot-radius` | Geometría en unidades del SVG (apuntan a `texture.N.*` del tema). |
| `texture-swatch.size / radius` | Tamaño y radio de la muestra sm. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`graficas-texturedefs--todas`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-texturedefs--todas) | Las siete texturas del tema activo. |
| [`graficas-texturedefs--muestras-en-lista`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-texturedefs--muestras-en-lista) | TextureSwatch sm junto a nombres. |
| [`graficas-texturedefs--defs-en-svg`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-texturedefs--defs-en-svg) | TextureDefs dentro de un SVG propio. |

## Relacionados

- [FunnelChart](FunnelChart.md)
- [PieChart](PieChart.md)
- `ChartLegend`
