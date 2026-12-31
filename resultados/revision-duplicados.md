# Revisión manual de posibles duplicados

`medir.mjs` marca como "posible duplicado" un componente propio cuyo nombre o función se parece a uno de `@dashces/ui`. Es una heurística: aquí se revisa a mano en B y C. En A no hay design system instalado, así que ahí el conteo solo indica qué piezas habría duplicado.

Criterio: **no es duplicado** si el archivo importa y envuelve el componente del sistema (por ejemplo, un formulario dentro de `Drawer`) o si su función es otra. **Es duplicado** si reimplementa lo que el sistema ya ofrece.

## Resultado

| Serie | Marcados por la heurística | Duplicados reales |
| --- | ---: | ---: |
| b-1 | 7 | 4 |
| b-2 | 18 | 6 |
| c-1 | 3 | 0 |
| c-2 | 0 | 0 |
| d-1 | 16 | 0 |
| d-2 | 7 | 0 |

## Detalle

### b-1

| Archivo | Marcado como | Veredicto |
| --- | --- | --- |
| `components/pipeline/Tablero.tsx` | KanbanBoard | **Duplicado.** Kanban propio de 468 líneas. Un comentario dice que usa "los mismos tokens que KanbanBoard de @dashces/ui", pero no lo importa |
| `components/proyectos/TableroProyectos.tsx` | KanbanBoard | **Duplicado.** Segundo kanban propio (356 líneas) |
| `components/EnlaceBoton.tsx` | Button | **Duplicado.** Copia las clases de `Button` para usarlas en un enlace |
| `components/proyectos/AlertaEntrega.tsx` | StatusLabel | **Duplicado.** Etiqueta de estado propia |
| `components/marco/Buscador.tsx` | SearchInput | No es duplicado: envuelve `SearchInput` |
| `components/paneles/campos.tsx` | Input | No es duplicado: usa `Select`, sin inputs propios |
| `components/paneles/formulariosEmpresas.tsx` | Input | No es duplicado: usa `Select` y `Textarea` |

### b-2

| Archivo | Marcado como | Veredicto |
| --- | --- | --- |
| `components/pipeline/Tablero.tsx` | KanbanBoard | **Duplicado.** Kanban propio |
| `components/pipeline/TarjetaOportunidad.tsx` | Card | **Duplicado.** Tarjeta de ese kanban propio |
| `components/proyectos/TableroProyectos.tsx` | KanbanBoard | **Duplicado.** Kanban propio |
| `components/proyectos/TarjetaProyecto.tsx` | Card | **Duplicado.** Tarjeta de ese kanban propio |
| `components/oportunidad/IndicadorEtapas.tsx` | StageStepper | **Duplicado.** Indicador de etapas propio |
| `components/proyectos/AlertaEntrega.tsx` | Sin marcar | **Duplicado.** Etiqueta de estado propia (StatusLabel), casi igual a la de b-1. La heurística no la marcó; se agregó el 30 de diciembre de 2026 al revisar el código de nuevo |
| `components/pipeline/MenuTarjeta.tsx` | Card | No es duplicado: es un menú de acciones, no una tarjeta |
| 7 `Drawer*` (DrawerDescartar, DrawerEmpresa, DrawerCompletar, DrawerPosponer, DrawerActividad, DrawerEditar, DrawersCierre) | Drawer | No son duplicados: envuelven `Drawer` |
| `TablaEmpresas`, `TablaCerradas`, `TablaProyectos` | RecordTable | No son duplicados: envuelven `RecordTable` |
| `components/metricas/BloqueEmbudo.tsx` | FunnelChart | No es duplicado: envuelve `FunnelChart` |
| `components/app/BuscadorGlobal.tsx` | SearchInput | No es duplicado: envuelve `SearchInput` |

### c-1

| Archivo | Marcado como | Veredicto |
| --- | --- | --- |
| `components/BuscadorGlobal.tsx` | SearchInput | No es duplicado: envuelve `SearchInput` |
| `components/metricas/Embudo.tsx` | FunnelChart | No es duplicado: envuelve `FunnelChart` |
| `components/pipeline/AccionesTarjeta.tsx` | Card | No es duplicado: acciones con `Button`, `Drawer` y `Select` |

### c-2

Sin componentes marcados. Sus 9 componentes propios son el marco, los proveedores de estado y una vista por página.

### d-1 y d-2

Los 23 marcados (16 en d-1, 7 en d-2) importan y envuelven el componente que la heurística creía duplicado: tarjetas de cada página dentro de `Card`, tablas con `RecordTable`, historial con `Timeline`, indicador de etapas con `StageStepper`, buscador con `SearchInput` y el marco con `AppShell` y `Sidebar`. Ninguno es duplicado. Las dos series usan `KanbanBoard` en Pipeline y Proyectos.

El conteo de la heurística es alto en D porque la IA partió cada página en más archivos (un componente por tarjeta), no porque reimplementara piezas del sistema.

## Observación

En las dos series de B, la IA reimplementó `KanbanBoard` (Pipeline y Proyectos), y en b-2 también `StageStepper`. En las dos series de C y en las dos de D usó los del sistema: `KanbanBoard` en Pipeline y Proyectos, y `StageStepper` en el detalle de oportunidad. Coincide con la revisión a ciegas: la nota de b-2 dice que las tarjetas del Pipeline "están muy malas", y esa página usa el kanban propio.
