<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# TaskCheck

**Categoría:** base · **Estado:** beta

Check circular para completar una tarea; distingue pendiente, vencida y completada.

```tsx
import { TaskCheck } from '@dashces/ui';
```

Check circular para completar una tarea. Controlado: el estado viene de `status`.

```tsx
<TaskCheck task="Llamada de diagnóstico" status="pending" onDoneChange={(done) => save(done)} />
```

## Cuándo usarlo

- Al inicio de cada fila de tareas del widget de próximos pasos.
- En una lista de pendientes dentro del detalle de una empresa.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Seleccionar filas de una tabla. | Checkbox |
| Activar una opción de un formulario. | Checkbox |

## Props

### TaskCheckProps

Además acepta los atributos de `Omit< InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'onChange' | 'checked' | 'defaultChecked' >`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `task` | `string` | **obligatoria** | Título de la tarea ("Enviar propuesta a Nova Logística"). Forma el nombre accesible. Obligatorio. |
| `status?` | `TaskStatus` | `'pending'` | Estado de la tarea: `pending` (pendiente), `overdue` (vencida) o `done` (completada). `done` marca la casilla. `overdue` se anuncia como "vencida". |
| `onDoneChange?` | `(done: boolean) => void` | — | Se llama al marcar (`true`: completar) o desmarcar (`false`: reabrir). |
| `overdueLabel?` | `string` | `'vencida'` | Texto que se agrega al nombre accesible de las vencidas. |
| `ref?` | `Ref<HTMLInputElement>` | — | Referencia al `<input>`. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `TaskStatus` | `'pending' \| 'overdue' \| 'done'` | Estado de una tarea. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Círculo | De 22, borde `border-strong` de 1.5. |
| Palomita | En `text-inverse` sobre fondo `surface-inverse` cuando la tarea está hecha. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `pending` | Círculo vacío. | Tarea por hacer. |
| `overdue` | Círculo vacío igual al pendiente (como en la referencia); el nombre accesible agrega "vencida". Lo vencido se marca en el grupo (punto `danger` de "Vencidas") y en la fecha, no en el check. | Tarea con fecha pasada. |
| `done` | Círculo relleno con palomita. | Tarea completada; el título de la fila va tachado en `text-faint`. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| hover | Borde `text-muted`. |
| focus | Anillo `focus-ring`, solo con teclado. |
| disabled | Opacidad 0.4 (tareas de otra persona). |

## Comportamiento

**Mouse**

- Clic llama a `onDoneChange(true)` si está pendiente o vencida, y `onDoneChange(false)` si estaba hecha. El estado lo controla el padre con `status`.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Enfoca el check. |
| `Espacio` | Completa o reabre la tarea. |

## Contenido

- `task` es el título de la tarea tal como se ve en la fila: "Enviar propuesta a Nova Logística".

## Accesibilidad

- **Rol:** checkbox (input nativo).
- **Nombre accesible:** "Completar: {task}", y "(vencida)" al final si está vencida.
- **Teclado:** Espacio alterna.
- **Anuncios:** Marcado = hecha. Anuncia el resultado ("Tarea completada") con Toast si hace falta.

## Reglas de color

- **accent:** Nunca.
- **danger:** No en el check: lo vencido se marca en el encabezado del grupo y en la fecha de la fila.

## Composición

- Primera columna de TaskRow, alineado con el título de la tarea.

## Sí y no

| Sí | No |
| --- | --- |
| Usar el punto coral del grupo "Vencidas" para señalar lo vencido. | Pintar cada check vencido de coral además del grupo. |
| Tachar el título cuando la tarea está hecha. | Ocultar la tarea al completarla sin confirmación. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `task-check.size / radius / border-width` | Forma. |
| `task-check.border / border-hover / overdue-border / background` | Colores sin completar. `overdue-border` permite a un tema distinguir las vencidas. |
| `task-check.done-background / done-icon` | Completada. |
| `task-check.icon-size / icon-stroke-width` | Palomita. |
| `task-check.disabled-opacity` | Disabled. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-taskcheck--pending`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-taskcheck--pending) | Pendiente. |
| [`base-taskcheck--overdue`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-taskcheck--overdue) | Vencida. |
| [`base-taskcheck--done`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-taskcheck--done) | Completada. |
| [`base-taskcheck--toggle`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-taskcheck--toggle) | Completar y reabrir con mouse y teclado. |
| [`base-taskcheck--disabled`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-taskcheck--disabled) | Deshabilitado. |

## Relacionados

- [TaskRow](TaskRow.md)
- `TaskGroup`
- [Checkbox](Checkbox.md)
