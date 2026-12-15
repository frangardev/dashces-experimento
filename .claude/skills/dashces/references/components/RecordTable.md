<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# RecordTable

**Categoría:** compuesto · **Estado:** beta

Tabla de registros (empresas, contactos, oportunidades) con columnas configurables, selección de filas, acción por fila, estado vacío y scroll horizontal propio.

```tsx
import { RecordTable } from '@dashces/ui';
```

Tabla de registros con columnas configurables, selección de filas, acción por fila y estado vacío.
En pantallas angostas se desplaza en horizontal dentro de su propio contenedor.

```tsx
<RecordTable caption="Empresas" rows={empresas} getRowId={(e) => e.id} getRowLabel={(e) => e.nombre}
  columns={[{ id: 'empresa', header: 'Empresa', rowHeader: true, cell: (e) => e.nombre }]}
  selectable rowAction={{ icon: ArrowUpRight, label: (e) => `Abrir ${e.nombre}`, onAction: abrir }} />
```

## Cuándo usarlo

- La lista de empresas con estado, señal, última actividad y próximo paso.
- Cualquier lista que se compara por columnas y se selecciona para acciones en lote.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Tareas del día con check. | TaskGroup + TaskRow |
| Oportunidades por etapa. | KanbanBoard |
| Historial de actividad. | Timeline |
| La leyenda de una gráfica. | ChartLegend (paso 4) |

## Props

### RecordTableProps

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `caption` | `string` | **obligatoria** | Qué lista la tabla ("Empresas"). Es su nombre accesible (caption oculto). Obligatorio. |
| `columns` | `RecordTableColumn<T>[]` | **obligatoria** | Columnas, en orden. Obligatorio. |
| `rows` | `T[]` | **obligatoria** | Filas a mostrar (ya filtradas y paginadas). Obligatorio. |
| `getRowId` | `(row: T) => string` | **obligatoria** | Devuelve un id estable y único por fila. Obligatorio. |
| `getRowLabel?` | `(row: T) => string` | — | Nombre legible de la fila para las casillas ("Seleccionar Nova Logística"). Por defecto, su id. |
| `selectable?` | `boolean` | `false` | Agrega una columna de casillas para seleccionar filas, con "Seleccionar todas" en el encabezado. |
| `selectedIds?` | `string[]` | — | Ids seleccionados (modo controlado). |
| `defaultSelectedIds?` | `string[]` | — | Ids seleccionados al inicio (modo no controlado). |
| `onSelectionChange?` | `(ids: string[]) => void` | — | Se llama con la nueva lista de ids seleccionados. |
| `selectAllLabel?` | `string` | `'Seleccionar todas'` | Texto de la casilla del encabezado. |
| `rowAction?` | `RecordTableRowAction<T>` | — | Acción al final de cada fila. |
| `actionsLabel?` | `string` | `'Acciones'` | Encabezado (oculto) de la columna de acciones. |
| `empty?` | `ReactNode` | `'No hay registros que mostrar.'` | Contenido cuando `rows` está vacío: texto o un `EmptyState` compacto. |
| `className?` | `string` | — | Clases del contenedor con scroll. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Región con scroll | Contenedor enfocable con nombre; se desplaza en horizontal si la tabla no cabe. |
| Caption | Oculto; da nombre a la tabla. |
| Encabezado | 13 medium en `text-muted`, con divisor inferior. |
| Casillas | Checkbox por fila y "Seleccionar todas" (con estado mixto) en el encabezado. |
| Celdas | 14 en `text`, sin saltos de línea. La celda con `rowHeader` es encabezado de fila. |
| Acción por fila | IconButton sm al final ("Abrir Nova Logística"). |
| Vacío | Una fila con el texto o el EmptyState de `empty`. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `solo lectura` | Columnas y filas. | Listas de consulta. |
| `selectable` | Columna de casillas. | Acciones en lote: asignar, exportar, descartar. |
| `rowAction` | Botón por fila. | Abrir el registro en un Drawer o en su página. |
| `controlada` | `selectedIds` + `onSelectionChange`. | Cuando la selección sobrevive a filtros o se usa fuera de la tabla. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| hover | La fila toma `surface-hover`. |
| seleccionada | Casilla marcada y fondo `surface-hover`. |
| selección parcial | "Seleccionar todas" en estado mixto (guion). |
| vacía | Mensaje en `text-muted`, pegado al inicio visible de la tabla aunque tenga scroll horizontal; "Seleccionar todas" deshabilitada. |
| pantalla angosta | La tabla conserva su ancho y la región se desplaza en horizontal. |

## Comportamiento

**Mouse**

- Clic en una casilla alterna la fila y llama a `onSelectionChange` con la lista completa de ids.
- "Seleccionar todas" selecciona o quita solo las filas visibles; la selección de filas ocultas por un filtro se conserva.
- Clic en la acción llama a `rowAction.onAction(fila)`.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Enfoca la región (para desplazarla con flechas) y luego casillas y acciones en orden. |
| `Espacio` | Alterna la casilla enfocada. |
| `Enter / Espacio` | Ejecuta la acción de la fila. |
| `Flechas izquierda/derecha` | Con la región enfocada, desplazan la tabla. |

## Contenido

- Encabezados cortos en mayúscula inicial: "Empresa", "Última actividad", "Próximo paso".
- Sin dato: "—" en `text-muted`, o una frase corta ("Sin próximo paso").
- Fechas relativas en la tabla ("Hace 3 días"); montos alineados a la derecha (`align: "end"`) con formato "$120,000".
- Vencidos: solo la fecha del próximo paso va en `danger` ("Vencido ayer").

## Accesibilidad

- **Rol:** `table` dentro de una `region` enfocable.
- **Nombre accesible:** `caption` (también nombra la región).
- **Teclado:** Casillas y botones nativos; la región se desplaza con flechas.
- **Anuncios:** Las casillas anuncian "Seleccionar {nombre}" y su estado; "Seleccionar todas" anuncia "mixto" en selección parcial.
- Marca con `rowHeader` la columna que identifica la fila para que el lector la repita al navegar por celdas.

## Reglas de color

- **accent:** Solo dentro de una celda con SignalBadge (señal de compra), una por fila como máximo.
- **danger:** Solo en el texto de un próximo paso vencido.

## Composición

- Dentro de Card: `CardHeader variant="title"` (con SearchInput y Button) + `FilterTabs` + `RecordTable` + `CardFooter` ("Mostrando 8 de 40").
- Celdas con StatusLabel, SignalBadge y Avatar + nombre.
- La acción por fila abre un Drawer con el detalle.

## Sí y no

| Sí | No |
| --- | --- |
| Pasar `rows` ya filtradas y paginadas. | Ocultar filas con CSS: la selección y los conteos se desordenan. |
| Nombrar la acción con el registro: "Abrir Nova Logística". | Un "Abrir" repetido en todas las filas. |
| Marcar en `danger` solo lo vencido. | Colorear estados normales ("En proceso") para distinguirlos. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `record-table.edge-padding-start / edge-padding-end` | Padding de la primera y última columna (alineado con la tarjeta). |
| `record-table.cell-padding-x / cell-padding-y / header-padding-y` | Padding de celdas. |
| `record-table.border / border-width` | Divisores de fila. |
| `record-table.header.* / cell.*` | Tipografía y color. |
| `record-table.row-background-hover / row-background-selected` | Fondos de fila. |
| `record-table.empty-padding-y` | Alto del estado vacío. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-recordtable--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-recordtable--default) | Tabla de empresas. |
| [`compuestos-recordtable--selectable`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-recordtable--selectable) | Selección y "Seleccionar todas". |
| [`compuestos-recordtable--row-action`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-recordtable--row-action) | Acción por fila. |
| [`compuestos-recordtable--keyboard`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-recordtable--keyboard) | Teclado. |
| [`compuestos-recordtable--empty`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-recordtable--empty) | Vacía. |
| [`compuestos-recordtable--empty-with-empty-state`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-recordtable--empty-with-empty-state) | Vacía con EmptyState. |
| [`compuestos-recordtable--single-row`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-recordtable--single-row) | Una fila. |
| [`compuestos-recordtable--controlled-with-filter`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-recordtable--controlled-with-filter) | Controlada con buscador. |

## Relacionados

- [Checkbox](Checkbox.md)
- [IconButton](IconButton.md)
- [StatusLabel](StatusLabel.md)
- [SignalBadge](SignalBadge.md)
- [Avatar](Avatar.md)
- [EmptyState](EmptyState.md)
- [FilterTabs](FilterTabs.md)
- [SearchInput](SearchInput.md)
