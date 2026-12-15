<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# StatCard

**Categoría:** compuesto · **Estado:** beta

Tarjeta de un indicador (KPI): etiqueta, valor grande, subtítulo y tendencia respecto al periodo anterior.

```tsx
import { StatCard } from '@dashces/ui';
```

Tarjeta de un indicador (KPI): etiqueta, valor grande, subtítulo y tendencia.
La tendencia negativa usa `danger`; la positiva, contraste alto (nunca verde).

```tsx
<StatCard label="Ventas del trimestre" value="$1,240,000" subtitle="de $1,500,000 de meta"
  trend={{ direction: 'up', label: '+12% vs. trimestre anterior' }} />
```

## Cuándo usarlo

- Fila de indicadores arriba de un tablero: ventas del trimestre, tasa de cierre, leads nuevos, tareas vencidas.
- Un dato que se lee de un vistazo y se compara con el periodo anterior.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| El dato necesita una gráfica para entenderse. | Card con CardHeader y la gráfica |
| Una frase de estado del día ("Hoy tienes 4 pendientes"). | HeroPanel |
| Avance hacia una meta con barra. | ProgressBar dentro de Card o HeroPanel |

## Props

### StatCardProps

Además acepta los atributos de `Omit<CardProps, 'children' | 'title' | 'inset'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `label` | `string` | **obligatoria** | Qué mide ("Ventas del trimestre", "Tasa de cierre"). Es el título de la tarjeta. Obligatorio. |
| `value` | `ReactNode` | **obligatoria** | Valor ya formateado ("$1,240,000", "7.5%", "28"). Obligatorio. |
| `subtitle?` | `ReactNode` | — | Texto junto al valor que lo explica ("de $1,500,000 de meta", "leads nuevos"). |
| `trend?` | `StatTrend` | — | Cambio respecto al periodo anterior. La flecha y el color salen de `direction` y `sentiment`. |
| `highlight?` | `boolean` | `false` | Marca el valor con `accent` como el dato clave de la vista. Máximo una StatCard resaltada por vista, y nunca en un widget que ya usa accent. |
| `actions?` | `ReactNode` | — | Acciones en el encabezado (un `IconButton` de "Ver detalle"). |
| `footer?` | `ReactNode` | — | Contenido del pie (`CardFooter`): una nota o un enlace a la vista de detalle. |
| `headingLevel?` | `2 \| 3 \| 4` | `2` | Nivel del encabezado. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `TrendDirection` | `'up' \| 'down' \| 'flat'` | Dirección del cambio respecto al periodo anterior. |
| `TrendSentiment` | `'positive' \| 'negative' \| 'neutral'` | Si el cambio es bueno, malo o neutro para el negocio. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Etiqueta | Qué mide, en `text-muted`. Es el nombre de la tarjeta. |
| Valor | `display` (44 bold), cifras tabulares. En `accent` solo con `highlight`. |
| Subtítulo | Explica el valor: "de $1,500,000 de meta". |
| Tendencia | Flecha + texto del cambio. Color según el efecto en el negocio. |
| Acciones y pie | Opcionales: IconButton "Ver detalle" y una nota en CardFooter. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `trend up` | Flecha arriba en `text` (positivo por defecto). | Subió algo bueno: ventas, leads. |
| `trend down` | Flecha abajo en `danger` (negativo por defecto). | Bajó algo bueno: tasa de cierre. |
| `sentiment="positive" con down` | Flecha abajo en `text`. | Bajó algo malo: tareas vencidas, tiempo de respuesta. |
| `trend flat` | Raya en `text-muted`. | Sin cambio relevante. |
| `highlight` | Valor en `accent`. | El dato clave de la vista. Máximo una StatCard resaltada por vista. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Caja de Card con encabezado y tendencia. |
| sin tendencia | Solo etiqueta, valor y subtítulo. |
| valor en cero | Se muestra "0", nunca vacío; el subtítulo da el contexto. |

## Comportamiento

**Mouse**

- No es interactiva; solo sus acciones.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Llega a las acciones del encabezado y del pie. |

## Contenido

- Etiqueta corta y concreta: "Ventas del trimestre", no "Ventas".
- Montos con signo y comas: "$1,240,000". Porcentajes con punto decimal: "7.5%".
- La tendencia dice cuánto y contra qué: "+12% vs. trimestre anterior". Usa el signo menos tipográfico: "−2.1 puntos".

## Accesibilidad

- **Rol:** `region` (Card).
- **Nombre accesible:** La etiqueta.
- **Teclado:** Sin paradas propias.
- **Anuncios:** La tendencia se lee como texto; la flecha es decorativa, por eso el texto debe decir "+" o "−".

## Reglas de color

- **accent:** Solo con `highlight`, para el dato clave de toda la vista; nunca en un widget que ya use accent.
- **danger:** Solo en la tendencia negativa para el negocio.
- La tendencia positiva nunca es verde: se ve en `text`, con contraste alto.

## Composición

- En una fila de 3 o 4 StatCard con el mismo alto, arriba del tablero.
- Con `actions` para ir al detalle (IconButton sm con ArrowUpRight).

## Sí y no

| Sí | No |
| --- | --- |
| Marcar "Tareas vencidas" que bajaron con `sentiment: "positive"`. | Pintar de coral una baja que es buena noticia. |
| Resaltar con `highlight` un solo dato por vista. | Resaltar todas las StatCard. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `stat-card.trend.positive / negative / flat` | Colores de la tendencia. |
| `stat-card.trend.typography / icon-size / icon-stroke-width` | Texto e ícono de la tendencia. |
| `stat-card.trend-gap / padding-bottom` | Espaciado. |
| `stat-card.value-accent` | Color del valor resaltado. |
| `card.*` | La caja y el encabezado vienen de Card. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-statcard--trend-up`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-statcard--trend-up) | Tendencia al alza. |
| [`compuestos-statcard--trend-down`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-statcard--trend-down) | Tendencia a la baja (negativa). |
| [`compuestos-statcard--down-is-good`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-statcard--down-is-good) | Baja que es buena. |
| [`compuestos-statcard--flat`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-statcard--flat) | Sin cambio. |
| [`compuestos-statcard--highlighted`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-statcard--highlighted) | Dato clave en accent. |
| [`compuestos-statcard--with-action-and-footer`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-statcard--with-action-and-footer) | Con acción y pie. |
| [`compuestos-statcard--zero-value`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-statcard--zero-value) | Valor en cero. |

## Relacionados

- [Card](Card.md)
- [HeroPanel](HeroPanel.md)
- [ProgressBar](ProgressBar.md)
