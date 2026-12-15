<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# FunnelChart

**Categoría:** gráfica · **Estado:** beta

Embudo de etapas de venta: cada etapa con su textura, su cantidad, su conversión desde la anterior en una pill y su nombre; la mayor caída se marca con accent.

```tsx
import { FunnelChart } from '@dashces/ui';
```

Embudo de etapas de venta: cada etapa con su textura, su cantidad, su conversión desde
la anterior en una pill y su nombre. La mayor caída se marca con `accent`.
Se adapta al ancho (ResizeObserver); por debajo de su ancho mínimo hace scroll horizontal.

```tsx
<FunnelChart
  label="Embudo de ventas por etapa"
  stages={[{ label: 'Identificadas', value: 40 }, { label: 'Con contacto', value: 28 }, { label: 'Ganada', value: 3 }]}
/>
```

## Cuándo usarlo

- Mostrar cuántas empresas u oportunidades llegan a cada etapa del proceso de venta (Identificadas → Con contacto → … → Ganada).
- Encontrar dónde se pierde más gente: la pill en accent señala la etapa con menor conversión.
- Pieza principal de un tablero comercial, en una Card a dos tercios del ancho.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Categorías sin orden (leads por fuente). | PieChart con ChartLegend |
| Ver en qué etapa está una sola oportunidad. | StageStepper |
| Mover oportunidades entre etapas. | KanbanBoard |
| Un solo número de conversión total. | StatCard o el valor de CardHeader |
| Más de 7 etapas. | Agrupa etapas o usa RecordTable |

## Props

### FunnelChartProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `stages` | `FunnelStage[]` | **obligatoria** | Etapas en orden, de la primera (más ancha) a la última. Entre 2 y 7 (una textura por etapa). Obligatorio. |
| `label` | `string` | **obligatoria** | Nombre accesible de la gráfica y título de su tabla de datos para lector de pantalla ("Embudo de ventas por etapa"). Obligatorio. |
| `highlight?` | `'largest-drop' \| 'none' \| number` | `'largest-drop'` | Etapa que se marca con `accent` en su pill de conversión: el insight clave. - `'largest-drop'`: la de menor conversión desde la anterior (`getLargestDrop`). - un índice (0 …): esa etapa. - `'none'`: ninguna (por ejemplo, si el widget ya usa accent en otra cosa). |
| `highlightLabel?` | `string` | `'mayor caída' con `highlight="largest-drop"`, 'destacada' con un índice` | Cómo se anuncia la etapa resaltada en la tabla para lector de pantalla. |
| `tableHeaders?` | `{ stage: string; value: string; rate: string }` | `{ stage: 'Etapa', value: 'Cantidad', rate: 'Conversión desde la etapa anterior' }` | Encabezados de la tabla de datos para lector de pantalla. |
| `ref?` | `Ref<HTMLDivElement>` | — | Referencia al elemento raíz. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Forma | Un tramo recto por etapa unido por curvas; su grosor es proporcional a la cantidad. Contorno en `funnel-chart.outline`. |
| Textura por etapa | Etapa 1 con la textura más clara, la última con la más oscura (`textureFor(i)`). |
| Divisores | Línea entre etapas: fina por fuera de la forma, corte del color de la tarjeta por dentro. |
| Cantidad | Arriba de cada etapa, estilo `title`, cifras tabulares. |
| Pill de conversión | Al centro: % que pasa desde la anterior. Clara sobre la textura; en accent la resaltada. |
| Nombre de la etapa | Abajo, `caption` en `text-muted`; se recorta con "…" y muestra el nombre completo al pasar el mouse. |
| Tabla oculta | Etapa, cantidad y conversión, para lector de pantalla. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `highlight="largest-drop"` | La pill de la etapa con menor conversión va en accent. | Por defecto: el embudo existe para encontrar esa caída. |
| `highlight={índice}` | Resalta la etapa indicada. | La vista habla de otra etapa (la meta del mes está en Propuesta). |
| `highlight="none"` | Todas las pills claras. | El widget ya usa accent en otra cosa. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Etapas con textura, pills claras y una en accent. |
| etapa en cero | La forma conserva un grosor mínimo (`funnel-chart.min-thickness`) para seguir viéndose; la cantidad dice "0". |
| etapa anterior en cero | La conversión no se puede calcular: la pill muestra "—". |
| angosto | Por debajo de `funnel-chart.min-width` hace scroll horizontal; el contenedor se vuelve una región enfocable con el nombre de la gráfica. |
| nombres largos | Se recortan con "…" dentro de su columna. |
| cambio de tema | Colores, texturas y geometría se recalculan solos. |

## Comportamiento

**Mouse**

- No es interactiva. Al pasar sobre un nombre recortado se ve completo.
- Se redibuja al cambiar de tamaño (ResizeObserver).

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Solo si hace scroll: enfoca el contenedor. |
| `Flechas ← →` | Con el contenedor enfocado, desplaza el embudo. |

## Contenido

- Nombres de etapa cortos, en mayúscula inicial: "Con contacto", "Diagnóstico", "Ganada".
- Las cantidades se muestran con separador de miles de México: "1,240".
- Las conversiones se redondean a entero: "39%". La primera etapa muestra "100%".
- Explica el embudo con CardHeader ("7.5% de las empresas identificadas terminan en venta · 3 de 40") y la caída en CardFooter ("La mayor caída está en Conversación: solo 9 de 22 avanzan (41%)."). Calcula ese texto con `getFunnelSteps` y `getLargestDrop`.
- Avisa qué significa el %: "% = pasan desde la etapa anterior" en las acciones del encabezado.

## Accesibilidad

- **Rol:** `img` en el área dibujada; tabla de datos oculta (`sr-only`) al lado.
- **Nombre accesible:** `label` ("Embudo de ventas por etapa"); también es el título de la tabla.
- **Teclado:** Sin paradas, salvo el contenedor cuando hace scroll horizontal.
- **Anuncios:** La tabla da etapa, cantidad y conversión; la etapa resaltada lleva "(mayor caída)" o `highlightLabel`.
- Las etapas se distinguen por textura y por nombre, nunca solo por color.

## Reglas de color

- **accent:** Solo en la pill de UNA etapa (`highlight`). Si el widget ya usa accent, pon `highlight="none"`.
- **danger:** Nunca. Una caída no es un error ni algo vencido.

## Composición

- Dentro de Card: CardHeader (etiqueta, valor de conversión total, subtítulo y "% = pasan desde la etapa anterior" en acciones), FunnelChart y CardFooter con la caída y un enlace "Ver 13 detenidas en Contactado".
- Arriba del tablero, un SegmentedControl de periodo ("Este mes", "3 meses", "Este año") cambia `stages`.
- Junto a una Card con PieChart en una rejilla de 2/3 + 1/3.

## Sí y no

| Sí | No |
| --- | --- |
| Dejar que `largest-drop` marque la caída y explicarla en el pie. | Pintar varias pills en accent. |
| Usar el mismo orden de etapas que el KanbanBoard y el StageStepper. | Ordenar las etapas por cantidad. |
| Nombres cortos: "Diagnóstico". | Nombres largos: "Diagnóstico de necesidades del cliente". |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `funnel-chart.min-width / min-height / margin-top / margin-x` | Ancho mínimo antes del scroll y alto mínimo; el área crece si la tarjeta es más alta. |
| `funnel-chart.plateau / min-thickness / shape-gap` | Geometría: tramo recto por etapa (0–1), grosor mínimo y aire con los textos. |
| `funnel-chart.outline / divider / separator (+ -width)` | Contorno y divisores. |
| `funnel-chart.divider-inset` | Distancia de los divisores a los bordes. |
| `funnel-chart.stage.padding-top / padding-bottom` | Aire arriba de la cantidad y abajo del nombre. |
| `funnel-chart.value.* / label.*` | Tipografía y color de cantidad y nombre. |
| `funnel-chart.pill.* / pill.highlight.*` | Pill de conversión y su versión resaltada. |
| `chart.texture.N.*` | Texturas de las etapas. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`graficas-funnelchart--ventas`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-funnelchart--ventas) | Embudo de 7 etapas en una Card, como la referencia. |
| [`graficas-funnelchart--por-periodo`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-funnelchart--por-periodo) | Cambiar el periodo con SegmentedControl. |
| [`graficas-funnelchart--etapa-resaltada`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-funnelchart--etapa-resaltada) | Resaltar una etapa por índice. |
| [`graficas-funnelchart--sin-resaltado`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-funnelchart--sin-resaltado) | Sin accent. |
| [`graficas-funnelchart--etapas-en-cero`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-funnelchart--etapas-en-cero) | Etapas en cero y conversión sin dato. |
| [`graficas-funnelchart--pocas-etapas`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-funnelchart--pocas-etapas) | Tres etapas. |
| [`graficas-funnelchart--angosto`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/graficas-funnelchart--angosto) | Scroll horizontal en pantallas angostas. |

## Relacionados

- [Card](Card.md)
- [PieChart](PieChart.md)
- [StageStepper](StageStepper.md)
- [KanbanBoard](KanbanBoard.md)
- [SegmentedControl](SegmentedControl.md)
- [TextureDefs](TextureDefs.md)
