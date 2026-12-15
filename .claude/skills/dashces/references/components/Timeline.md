<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Timeline

**Categoría:** compuesto · **Estado:** beta

Historial de actividad de un registro: llamadas, correos, propuestas y cambios de etapa, del más reciente al más antiguo.

```tsx
import { Timeline } from '@dashces/ui';
```

Historial de actividad: cada evento con ícono, título, detalle y hora, unidos por una línea.

```tsx
<Timeline label="Actividad de Nova Logística" items={[{ id: '1', icon: Phone, title: 'Llamada con Andrea Ruiz', time: 'Hoy · 11:30' }]} />
```

## Cuándo usarlo

- La pestaña de actividad en el detalle de una empresa u oportunidad.
- Ver qué se hizo antes de llamar a un cliente.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Lo que falta por hacer. | TaskGroup + TaskRow |
| Comparar registros en columnas. | RecordTable |
| Ver en qué etapa va una oportunidad. | StageStepper |

## Props

### TimelineProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `items` | `TimelineItem[]` | **obligatoria** | Eventos, del más reciente al más antiguo. Obligatorio. |
| `label` | `string` | **obligatoria** | Nombre accesible de la lista ("Actividad de Nova Logística"). Obligatorio. |
| `emptyMessage?` | `string` | `'Sin actividad registrada.'` | Texto cuando no hay eventos. |
| `ref?` | `Ref<HTMLElement>` | — | Referencia al elemento raíz. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Marcador | Círculo `surface-sunken` de 38 con el ícono del tipo de evento. |
| Línea | Une los marcadores; no aparece después del último. |
| Título | Qué pasó, 14 en `text`. |
| Hora | A la derecha del título, caption en `text-muted`, en un `<time>`. |
| Descripción | Opcional, caption en `text-muted`. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `tone="default"` | Ícono en `text-muted`. | Casi todos los eventos. |
| `tone="danger"` | Ícono en `danger`. | Seguimiento vencido, oportunidad perdida. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| varios eventos | Unidos por la línea. |
| un evento | Sin línea. |
| vacío | Texto "Sin actividad registrada." en `text-muted`. |
| textos largos | El título se ajusta; la hora baja a la siguiente línea si no cabe. |

## Comportamiento

**Mouse**

- No es interactivo.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `—` | Sin paradas; se recorre como lista. |

## Contenido

- Título en pasado con el objeto: "Llamada con Andrea Ruiz", "Pasó a Propuesta".
- Hora relativa reciente ("Hoy · 11:30", "Ayer") y fecha corta para lo antiguo ("8 dic").
- Pasa `dateTime` en ISO para que la fecha sea legible por máquinas.

## Accesibilidad

- **Rol:** `list` ordenada.
- **Nombre accesible:** `label` ("Actividad de Nova Logística").
- **Teclado:** Sin paradas.
- **Anuncios:** Ninguno; los íconos son decorativos, el título dice qué pasó.

## Reglas de color

- **accent:** Nunca.
- **danger:** Solo en el ícono de eventos negativos (`tone="danger"`); el texto queda en gris.

## Composición

- En el Drawer de una empresa, debajo del StageStepper.
- Dentro de una Card con `CardHeader variant="title"` "Actividad".

## Sí y no

| Sí | No |
| --- | --- |
| El evento más reciente arriba. | Mezclar órdenes entre vistas. |
| Un ícono por tipo de evento (teléfono, correo, documento). | El mismo punto para todo. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `timeline.gap / item-gap` | Espaciado. |
| `timeline.marker-* / icon-*` | Marcador e ícono (incluye `marker-icon-danger`). |
| `timeline.line / line-width` | Línea que une los eventos. |
| `timeline.title.* / description.* / time.*` | Tipografía y color. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-timeline--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-timeline--default) | Historial de una empresa. |
| [`compuestos-timeline--single-event`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-timeline--single-event) | Un evento. |
| [`compuestos-timeline--empty`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-timeline--empty) | Vacío. |
| [`compuestos-timeline--long-texts`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-timeline--long-texts) | Textos largos. |

## Relacionados

- [Drawer](Drawer.md)
- [StageStepper](StageStepper.md)
- [TaskRow](TaskRow.md)
- [EmptyState](EmptyState.md)
