<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# PieChart

**Categoría:** gráfica · **Estado:** beta

Gráfica de pastel con una textura por categoría, acompañada de `ChartLegend`: una tabla que repite la textura, nombra cada categoría y da sus valores.

```tsx
import { PieChart, ChartLegend } from '@dashces/ui';
```

### PieChart

Gráfica de pastel: cada categoría con su textura, separadas por el color de la tarjeta.
Se adapta al ancho (ResizeObserver) hasta su diámetro máximo. Acompáñala con `ChartLegend`,
que repite la textura de cada rebanada.

```tsx
<PieChart
  label="Leads por fuente"
  data={[{ label: 'Contacto directo', value: 11 }, { label: 'Referido', value: 5 }]}
  legend={<ChartLegend labelHeader="Fuente" valueHeaders={['Leads']} items={…} />}
  dataTable={false}
/>
```

### ChartLegend

Leyenda en forma de tabla: textura, categoría y valores por fila. Repite la textura de
cada rebanada o etapa y puede marcar con `accent` el dato clave.

```tsx
<ChartLegend labelHeader="Fuente" valueHeaders={['Leads', 'Cierre']}
  items={[{ label: 'Referido', values: ['5', '40%'] }]} highlight={{ row: 0, column: 1 }} />
```

## Cuándo usarlo

- Reparto de un total entre pocas categorías sin orden: leads por fuente, oportunidades por industria.
- Cuando importa la proporción a simple vista y la leyenda da las cifras exactas.
- `ChartLegend` también sirve sola como leyenda de otra gráfica con texturas.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Etapas con orden (proceso de venta). | FunnelChart |
| Comparar valores muy parecidos o más de 7 categorías. | RecordTable (o agrupa las menores en "Otras") |
| Dos categorías o un solo porcentaje contra una meta. | StatCard o ProgressBar |
| Cambio en el tiempo. | Una gráfica de línea (aún no existe en el sistema) |

## Props

### PieChartProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `data` | `PieSlice[]` | **obligatoria** | Categorías y sus cantidades, en el orden en que se dibujan. Máximo 7 (una textura por categoría). Obligatorio. |
| `label` | `string` | **obligatoria** | Nombre accesible de la gráfica y título de su tabla de datos ("Leads por fuente"). Obligatorio. |
| `legend?` | `ReactNode` | — | Leyenda bajo el pastel, normalmente un `ChartLegend` con los mismos datos y orden. |
| `dataTable?` | `boolean` | `true` | Incluye una tabla de datos oculta para lector de pantalla. Ponla en `false` solo si hay un `ChartLegend` con las mismas cantidades, que ya es una tabla. |
| `tableHeaders?` | `{ category: string; value: string; share: string }` | `{ category: 'Categoría', value: 'Cantidad', share: 'Porcentaje' }` | Encabezados de la tabla de datos. |
| `ref?` | `Ref<HTMLDivElement>` | — | Referencia al elemento raíz. |

### ChartLegendProps

Además acepta los atributos de `Omit<TableHTMLAttributes<HTMLTableElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `items` | `ChartLegendItem[]` | **obligatoria** | Filas, en el mismo orden que la gráfica para que las texturas coincidan. Obligatorio. |
| `labelHeader` | `string` | **obligatoria** | Encabezado de la columna de categorías ("Fuente", "Etapa"). Obligatorio. |
| `valueHeaders?` | `string[]` | — | Encabezados de las columnas de valores ("Leads", "Cierre"). |
| `highlight?` | `{ row: number; column: number }` | — | Celda del dato clave, en `accent`: `row` es el índice del elemento y `column` el de su valor (0 = primer valor). Máximo una por leyenda y solo si el widget no usa accent en otra parte. |
| `caption?` | `string` | — | Título de la tabla para lector de pantalla ("Leads por fuente"). |
| `ref?` | `Ref<HTMLTableElement>` | — | Referencia a la tabla. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Rebanadas | Desde las 12 en punto, en sentido del reloj y en el orden de `data`; cada una con su textura. |
| Separador | Corte del color de la tarjeta entre rebanadas (`pie-chart.separator`). |
| Tabla oculta | Categoría, cantidad y porcentaje para lector de pantalla (`dataTable`). |
| ChartLegend | Tabla visible: muestra de textura + categoría y columnas de valores. Una celda puede ir en accent. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `con leyenda` | `legend={<ChartLegend … />}` bajo el pastel. | Casi siempre: la leyenda nombra las texturas. |
| `sin leyenda` | Solo el pastel. | Muy pocas categorías ya nombradas en el texto de al lado. |
| `ChartLegend con highlight` | Una celda en accent y seminegrita. | El dato clave de la tarjeta: "Referido cierra 40% de sus leads". |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Rebanadas texturizadas separadas por el color de la tarjeta. |
| una categoría | Círculo completo con su textura. |
| sin datos (total en cero) | Círculo en `pie-chart.empty`; la tabla oculta dice "—" en porcentaje. |
| categoría en cero | No se dibuja, pero sigue en la leyenda y en la tabla con "0". |
| angosto | Se encoge con el contenedor hasta su diámetro máximo (`pie-chart.size`). |

## Comportamiento

**Mouse**

- No es interactiva.
- Se redibuja al cambiar de tamaño (ResizeObserver).

**Teclado**

| Teclas | Acción |
| --- | --- |
| `—` | Sin paradas de teclado. |

## Contenido

- Nombres de categoría en mayúscula inicial: "Contacto directo", "Contenido en LinkedIn".
- En la leyenda, cifras ya formateadas: "11", "9%"; "—" cuando no hay dato (0 leads → sin tasa de cierre).
- Encabezados de leyenda cortos: "Fuente", "Leads", "Cierre".
- Explica el hallazgo en CardFooter: "Referido cierra 40% de sus leads, 4.4 veces más que contacto directo."

## Accesibilidad

- **Rol:** `img` en el pastel; tabla oculta al lado. ChartLegend es una `table` con encabezados de fila y columna.
- **Nombre accesible:** `label` ("Leads por fuente"); `caption` en ChartLegend.
- **Teclado:** Sin paradas.
- **Anuncios:** La tabla oculta lee categoría, cantidad y porcentaje. Si hay ChartLegend con las mismas cantidades, usa `dataTable={false}` para no repetir.
- La textura de la leyenda es decorativa: la categoría se lee por su nombre.

## Reglas de color

- **accent:** Nunca en las rebanadas. Solo en UNA celda de ChartLegend (`highlight`), y solo si la tarjeta no usa accent en otra parte.
- **danger:** Nunca.

## Composición

- Dentro de Card: CardHeader ("Leads por fuente", valor "28", subtítulo "leads nuevos"), PieChart con ChartLegend en `legend` y CardFooter con el hallazgo.
- Mismo orden en `data` y en `items` para que las texturas coincidan; si un filtro quita categorías, fija `texture` en ambos.
- En una columna de 1/3 junto al FunnelChart.

## Sí y no

| Sí | No |
| --- | --- |
| Agrupar en "Otras" lo que pase de 7 categorías. | Repetir texturas en un pastel de 10 rebanadas. |
| Marcar en la leyenda la mejor tasa de cierre. | Pintar una rebanada de accent. |
| Usar `dataTable={false}` cuando la leyenda ya da las cantidades. | Leer los mismos datos dos veces al lector de pantalla. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `pie-chart.size / inset` | Diámetro máximo y margen del círculo. |
| `pie-chart.separator / separator-width` | Corte entre rebanadas. |
| `pie-chart.empty` | Círculo sin datos. |
| `pie-chart.gap / padding-*` | Espacio con la leyenda y aire alrededor. |
| `chart-legend.header.* / cell.*` | Tipografía, color y espaciado de la leyenda. |
| `chart-legend.divider / divider-width / swatch-gap` | Líneas entre filas y espacio de la muestra. |
| `chart-legend.highlight.*` | Celda del dato clave. |
| `texture-swatch.*, chart.texture.N.*` | Muestras y texturas. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`graficas-piechart--leads-por-fuente`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-piechart--leads-por-fuente) | Pastel con leyenda en una Card, como la referencia. |
| [`graficas-piechart--sin-leyenda`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-piechart--sin-leyenda) | Solo el pastel, con tabla oculta. |
| [`graficas-piechart--una-categoria`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-piechart--una-categoria) | Una sola categoría: círculo completo. |
| [`graficas-piechart--sin-datos`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-piechart--sin-datos) | Total en cero. |
| [`graficas-piechart--angosto`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-piechart--angosto) | Se encoge con el contenedor. |
| [`graficas-piechart--leyenda-sola`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-piechart--leyenda-sola) | ChartLegend con una celda resaltada. |

## Relacionados

- `ChartLegend`
- [FunnelChart](FunnelChart.md)
- [Card](Card.md)
- [TextureDefs](TextureDefs.md)
- [RecordTable](RecordTable.md)
