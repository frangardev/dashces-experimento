<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# FilterTabs

**Categoría:** base · **Estado:** beta

Pestañas de filtro con conteo para listas y tablas: "Todas 48", "En proceso 12", "Clientes 9".

```tsx
import { FilterTabs } from '@dashces/ui';
```

Pestañas de filtro con conteo para listas y tablas ("En proceso 12"). Una sola activa.
Cada pestaña es un botón con `aria-pressed`; se recorren con Tab y se activan con Enter o Espacio.

```tsx
<FilterTabs aria-label="Filtrar por estado" tabs={[{ value: 'todas', label: 'Todas', count: 48 }]} />
```

## Cuándo usarlo

- Filtrar la tabla de empresas por estado.
- Filtrar tareas: "Todas", "Vencidas", "Hoy".

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Cambiar el periodo o la vista sin conteos. | SegmentedControl |
| Navegar entre secciones de una página. | Navegación de Sidebar o enlaces |

## Props

### FilterTabsProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `tabs` | `FilterTab<T>[]` | **obligatoria** | Filtros en orden. El primero suele ser "Todas". |
| `value?` | `T` | — | Filtro activo (controlado). |
| `defaultValue?` | `T` | — | Filtro inicial si no es controlado. Por defecto, el primero. |
| `onValueChange?` | `(value: T) => void` | — | Se llama con el filtro nuevo al elegir uno distinto. |
| `'aria-label'` | `string` | **obligatoria** | Nombre accesible del grupo ("Filtrar por estado"). Obligatorio. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Pestaña | Pill de 36 con borde `border`, `typography.label-sm` en `text-muted`. |
| Conteo | Número en `text-muted` con cifras tabulares, formato es-MX (1,234). |
| Pestaña activa | Fondo y borde `surface-raised`, texto `text`. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `con conteo` | Texto + número. | Por defecto: el conteo ayuda a decidir. |
| `sin conteo` | Solo texto. | Cuando el conteo es caro de calcular. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| activa | `surface-raised` + texto `text`. |
| hover | Fondo `surface-hover` y texto `text`. |
| focus | Anillo `focus-ring`. |
| conteo en cero | Se muestra "0"; la pestaña sigue disponible. |

## Comportamiento

**Mouse**

- Clic activa la pestaña y llama a `onValueChange(value)` si cambió.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Recorre las pestañas. |
| `Enter / Espacio` | Activa la pestaña. |

## Contenido

- Primera pestaña "Todas" o "Todos".
- Estados en plural: "Clientes", "Descartadas".
- Conteos con separador de miles de México: 1,248.

## Accesibilidad

- **Rol:** group de botones con aria-pressed.
- **Nombre accesible:** `aria-label` del grupo ("Filtrar por estado"); cada botón, su texto y conteo ("En proceso 12").
- **Teclado:** Tab entre pestañas; Enter o Espacio activan.
- **Anuncios:** La activa se anuncia como "presionado". Anuncia los resultados desde la tabla con aria-live.

## Reglas de color

- **accent:** Nunca.
- **danger:** Nunca; "Vencidas" sigue en gris (el coral va en las filas).

## Composición

- Debajo del encabezado de una tabla, junto al SearchInput.

## Sí y no

| Sí | No |
| --- | --- |
| "En proceso 12". | "En proceso (12)". |
| Conteo en gris. | Conteo en accent para "llamar la atención". |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `filter-tabs.gap` | Separación entre pestañas. |
| `filter-tabs.tab.*` | height, padding-x, gap, radius, border-width, border, background, background-hover, text, text-hover, typography, count. |
| `filter-tabs.active.*` | background, border, text, count. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-filtertabs--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-filtertabs--default) | Estados con conteo. |
| [`base-filtertabs--large-counts`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-filtertabs--large-counts) | Conteos grandes y en cero. |
| [`base-filtertabs--keyboard`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-filtertabs--keyboard) | Teclado. |

## Relacionados

- [SegmentedControl](SegmentedControl.md)
- [StatusLabel](StatusLabel.md)
- [RecordTable](RecordTable.md)
