<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# StageStepper

**Categoría:** compuesto · **Estado:** beta

Muestra en qué etapa de venta va una oportunidad: un segmento por etapa, con la actual resaltada.

```tsx
import { StageStepper } from '@dashces/ui';
```

Etapas de venta de una oportunidad: un segmento por etapa, con la actual resaltada.
La jerarquía es por contraste (completadas en gris, actual en `surface-inverse`, pendientes apagadas).

```tsx
<StageStepper stages={etapas} current="diagnostico" />
```

## Cuándo usarlo

- En el detalle de una oportunidad (Drawer) para ver dónde está y cuánto falta.
- En versión compacta dentro de una tarjeta angosta o una fila.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Comparar cuántas empresas hay en cada etapa. | FunnelChart (paso 4) |
| Mover oportunidades entre etapas. | KanbanBoard |
| Avance numérico hacia una meta. | ProgressBar |

## Props

### StageStepperProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLOListElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `stages` | `Stage[]` | **obligatoria** | Etapas en orden, de la primera a la última ("Identificada" … "Ganada"). Obligatorio. |
| `current` | `string` | **obligatoria** | Id de la etapa actual. Si no coincide con ninguna, todas se muestran pendientes. Obligatorio. |
| `label?` | `string` | `'Etapas de venta'` | Nombre accesible de la lista. |
| `compact?` | `boolean` | `false` | Oculta los nombres de las etapas que no son la actual (siguen disponibles para lectores de pantalla). Úsalo en espacios angostos: tarjetas de Kanban, filas de tabla. |
| `stateLabels?` | `StageStateLabels` | `{ complete: 'completada', current: 'etapa actual', upcoming: 'pendiente' }` | Textos que se anuncian junto a cada etapa. |
| `ref?` | `Ref<HTMLOListElement>` | — | Referencia al `<ol>`. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `StageState` | `'complete' \| 'current' \| 'upcoming'` | Estado de una etapa respecto a la actual. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Segmento | Barra de 6 por etapa: completada en `text-muted`, actual en `surface-inverse`, pendiente en `surface-raised`. |
| Etiqueta | Bajo cada segmento: caption en `text-muted`; la actual en 13 semibold `text`. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `default` | Todas las etiquetas visibles. | Espacios de 480 o más. |
| `compact` | Solo la etiqueta actual visible; las demás quedan para lectores. | Tarjetas angostas, columnas de Kanban. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| en curso | Completadas, actual y pendientes. |
| primera etapa | Solo la primera resaltada. |
| ganada | La última es la actual y todas las anteriores están completadas. |
| sin etapa | Si `current` no coincide, todas se ven pendientes. |

## Comportamiento

**Mouse**

- No es interactivo.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `—` | No recibe foco; los lectores la recorren como lista. |

## Contenido

- Nombres de etapa cortos y en orden del proceso: "Identificada", "Conversación", "Diagnóstico", "Propuesta", "Ganada".
- Usa los mismos nombres que el embudo y el Kanban.

## Accesibilidad

- **Rol:** `list` ordenada; la etapa actual lleva `aria-current="step"`.
- **Nombre accesible:** `label` (por defecto "Etapas de venta").
- **Teclado:** Sin paradas.
- **Anuncios:** Cada etapa se lee con su estado: "Diagnóstico, etapa actual", "Identificada, completada".

## Reglas de color

- **accent:** Nunca: la etapa actual se distingue por contraste.
- **danger:** Nunca. Una oportunidad perdida se indica con texto junto al stepper.

## Composición

- En el Drawer de una oportunidad, bajo su estado (StatusLabel).
- Compacto dentro de una tarjeta angosta.

## Sí y no

| Sí | No |
| --- | --- |
| Pasar todas las etapas del proceso, aunque falten muchas. | Mostrar solo las etapas ya recorridas. |
| Usar `compact` cuando las etiquetas no caben. | Dejar que las etiquetas se encimen. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `stage-stepper.segment-height / segment-radius / gap / label-gap` | Forma y espaciado. |
| `stage-stepper.segment.complete / current / upcoming` | Colores de los segmentos. |
| `stage-stepper.label.*` | Tipografía y color de las etiquetas (normal y actual). |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-stagestepper--in-progress`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-stagestepper--in-progress) | En Diagnóstico. |
| [`compuestos-stagestepper--first-stage`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-stagestepper--first-stage) | Primera etapa. |
| [`compuestos-stagestepper--won`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-stagestepper--won) | Ganada. |
| [`compuestos-stagestepper--compact`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-stagestepper--compact) | Compacto. |
| [`compuestos-stagestepper--three-stages`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-stagestepper--three-stages) | Proceso corto. |
| [`compuestos-stagestepper--no-current`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-stagestepper--no-current) | Sin etapa actual. |

## Relacionados

- [KanbanBoard](KanbanBoard.md)
- [Drawer](Drawer.md)
- [StatusLabel](StatusLabel.md)
- [ProgressBar](ProgressBar.md)
