<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# TaskRow

**Categoría:** compuesto · **Estado:** beta

Fila de tarea (`TaskRow`: check, título, metadatos, fecha y acción) agrupada por día o estado con `TaskGroup` (Vencidas, Hoy, Lunes 18), como en el widget de próximos pasos.

```tsx
import { TaskRow, TaskGroup } from '@dashces/ui';
```

### TaskRow

Fila de una tarea: check circular, título, metadatos, fecha y una acción.
Va siempre dentro de `TaskGroup` (es un `<li>`).

```tsx
<TaskRow title="Llamada de diagnóstico" meta="Llamada · Pago Claro" due="11:30" dueEmphasis
  action={{ icon: Phone, label: 'Llamar a Pago Claro' }} onDoneChange={complete} />
```

### TaskGroup

Grupo de tareas con encabezado y marcador (Vencidas, Hoy, Lunes 18). Contiene `TaskRow`.

```tsx
<TaskGroup label="Vencidas" tone="overdue">
  <TaskRow title="Enviar propuesta a Nova Logística" meta="Propuesta · $120,000" due="Ayer" status="overdue" />
</TaskGroup>
```

## Cuándo usarlo

- El widget de próximos pasos del tablero, agrupado en Vencidas, Hoy y los días siguientes.
- La lista de pendientes dentro del Drawer de una empresa.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Listar empresas o contactos con varias columnas. | RecordTable |
| Mostrar lo que ya pasó (llamadas, correos). | Timeline |
| Seguir oportunidades por etapa. | KanbanBoard |

## Props

### TaskRowProps

Además acepta los atributos de `Omit<LiHTMLAttributes<HTMLLIElement>, 'title'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `title` | `string` | **obligatoria** | Título de la tarea, empezando con verbo: "Enviar propuesta a Nova Logística". Obligatorio. |
| `meta?` | `ReactNode` | — | Línea secundaria: tipo · empresa o monto ("Propuesta · $120,000", "WhatsApp · Clínica Vértice"). |
| `due?` | `string` | — | Fecha u hora relativa, corta: "Ayer", "Hace 3 días", "11:30", "Hoy", "Lun 18". |
| `dueEmphasis?` | `boolean` | `false` | Resalta `due` en `text` (las tareas de hoy: "11:30", "Hoy"). Las demás van en `text-muted`. |
| `status?` | `TaskStatus` | `'pending'` | Estado: `pending`, `overdue` o `done`. En `done` el título se tacha, la fecha cambia por `doneLabel` y la acción pierde su fondo. |
| `onDoneChange?` | `(done: boolean) => void` | — | Se llama al marcar (`true`) o desmarcar (`false`) la tarea. El padre actualiza `status`. |
| `doneLabel?` | `string` | `'Hecha'` | Texto que reemplaza la fecha cuando la tarea está hecha. |
| `action?` | `TaskRowAction` | — | Botón circular al final de la fila. |
| `ref?` | `Ref<HTMLLIElement>` | — | Referencia al `<li>`. |

### TaskGroupProps

Además acepta los atributos de `HTMLAttributes<HTMLElement>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `label` | `string` | **obligatoria** | Encabezado del grupo: "Vencidas", "Hoy", "Lunes 18". Obligatorio. |
| `tone?` | `TaskGroupTone` | `'upcoming'` | Marcador del encabezado. - `overdue`: punto `danger`. El único lugar del widget donde se marca lo vencido. - `today`: punto relleno en `text`. - `upcoming`: anillo hueco, para días futuros. |
| `headingLevel?` | `2 \| 3 \| 4 \| 5` | `3` | Nivel del encabezado del grupo. |
| `children` | `ReactNode` | **obligatoria** | Las filas: uno o más `TaskRow`. |
| `ref?` | `Ref<HTMLElement>` | — | Referencia al elemento raíz. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `TaskGroupTone` | `'overdue' \| 'today' \| 'upcoming'` | Tipo de grupo: define el marcador junto a la etiqueta. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| TaskGroup · marcador | Punto de 6: coral (`danger`) en Vencidas, relleno `text` en Hoy, anillo hueco en días futuros. |
| TaskGroup · etiqueta | Encabezado (h3) de 13 semibold en `text-muted`. |
| TaskRow · check | TaskCheck circular de 22. |
| TaskRow · título | body-strong (15 semibold) en `text`; tachado en `text-muted` si está hecha. |
| TaskRow · metadatos | caption (13) en `text-muted`: "Propuesta · $120,000". |
| TaskRow · fecha | 13 semibold. `text` si es de hoy (`dueEmphasis`), `text-muted` en los demás casos; "Hecha" si se completó. |
| TaskRow · acción | IconButton md (38) secondary; ghost (sin fondo) cuando la tarea está hecha. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `status="pending"` | Check vacío. | Tarea por hacer. |
| `status="overdue"` | Igual que pendiente; el check se anuncia "vencida". | Tareas del grupo Vencidas. |
| `status="done"` | Check relleno, título tachado, fecha "Hecha", acción sin fondo. | Tarea completada que sigue visible hoy. |
| `TaskGroup tone` | `overdue`, `today` o `upcoming`. | Según el grupo: Vencidas, Hoy o un día futuro. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| hover | La fila toma `surface-hover` con radio de 16. |
| focus | Anillo `focus-ring` en el check o en la acción, solo con teclado. |
| vencida | Lo vencido se marca en el encabezado del grupo (punto coral), no en cada fila: la fecha queda en gris, como en la referencia. |
| hecha | Título tachado en `text-muted` (no `text-faint`, que no cumple contraste AA). |
| textos largos | Título y metadatos se cortan con "…" en una línea; la fecha y la acción no se encogen. |

## Comportamiento

**Mouse**

- Clic en el check llama a `onDoneChange(true)` (o `false` si estaba hecha). El padre cambia `status`.
- Clic en la acción llama a `action.onClick`.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Recorre check y acción de cada fila, en orden. |
| `Espacio` | Completa o reabre la tarea (en el check). |
| `Enter / Espacio` | Ejecuta la acción (en el botón). |

## Contenido

- Título con verbo en infinitivo y el objeto: "Enviar propuesta a Nova Logística".
- Metadatos: tipo · empresa o monto, con "·" como separador: "WhatsApp · Clínica Vértice", "Propuesta · $120,000".
- Fecha relativa y corta: "Ayer", "Hace 3 días", "11:30", "Hoy", "Lun 18".
- Grupos: "Vencidas", "Hoy" y el día con nombre: "Lunes 18".
- El nombre accesible de la acción incluye el objeto: "Llamar a Pago Claro".

## Accesibilidad

- **Rol:** TaskGroup: `section` con encabezado y `list`. TaskRow: `listitem`.
- **Nombre accesible:** El grupo se nombra con su etiqueta. El check: "Completar: {título}" (+ "(vencida)"). La acción: `action.label`.
- **Teclado:** Dos paradas por fila como máximo: check y acción.
- **Anuncios:** El estado del check (marcado/no marcado). Confirma con Toast si completar dispara algo más.
- El marcador del grupo es decorativo: el significado lo da el texto del encabezado.

## Reglas de color

- **accent:** Nunca. En el widget, el único accent es la barra de progreso del HeroPanel; por eso el punto de "Hoy" es `text`.
- **danger:** Solo en el marcador del grupo Vencidas.

## Composición

- Dentro de `Card inset="compact"`, debajo del `HeroPanel` y antes del `CardFooter` ("6 de 9 esta semana · Ver todas").
- Orden de grupos: Vencidas, Hoy y luego los días siguientes.

## Sí y no

| Sí | No |
| --- | --- |
| Marcar lo vencido con el grupo "Vencidas". | Pintar de coral cada título, fecha y check vencido. |
| Un ícono de acción que diga el canal: teléfono para llamar, documento para propuesta. | El mismo ícono genérico en todas las filas. |
| Dejar la tarea hecha tachada durante el día. | Quitarla al instante sin que se vea el avance. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `task-row.padding-x / padding-y / gap / radius / background-hover` | Caja y hover de la fila. |
| `task-row.title.* / meta.* / due.*` | Tipografía y colores (incluye `title.done-text` y `due.emphasis-text`). |
| `task-group.padding-* / gap / label.*` | Encabezado del grupo. |
| `task-group.marker.size / ring-width / overdue / today / upcoming` | Marcador. Un tema puede apuntar `today` a accent. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-taskrow--next-steps-widget`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-taskrow--next-steps-widget) | Widget completo, como la referencia, con estado. |
| [`compuestos-taskrow--pending`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-taskrow--pending) | Pendiente de hoy. |
| [`compuestos-taskrow--overdue`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-taskrow--overdue) | Vencida. |
| [`compuestos-taskrow--done`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-taskrow--done) | Hecha. |
| [`compuestos-taskrow--upcoming`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-taskrow--upcoming) | Día futuro. |
| [`compuestos-taskrow--action-keyboard`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-taskrow--action-keyboard) | Teclado: completar y llamar. |
| [`compuestos-taskrow--long-texts`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-taskrow--long-texts) | Textos largos. |
| [`compuestos-taskrow--minimal-row`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-taskrow--minimal-row) | Solo título. |

## Relacionados

- [TaskCheck](TaskCheck.md)
- [IconButton](IconButton.md)
- [HeroPanel](HeroPanel.md)
- [Card](Card.md)
- [Timeline](Timeline.md)
