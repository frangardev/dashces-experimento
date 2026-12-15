<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# ProgressBar

**Categoría:** base · **Estado:** beta

Barra de avance con relleno accent y texto opcional: "1 de 6 hechas".

```tsx
import { ProgressBar } from '@dashces/ui';
```

Barra de avance con relleno `accent`. Es el único accent del widget donde aparece.

```tsx
<ProgressBar label="Tareas de hoy" value={1} max={6} valueText="1 de 6 hechas" />
```

## Cuándo usarlo

- Avance del día en el widget de próximos pasos.
- Avance hacia la meta de ventas del mes.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Comparar varias categorías o etapas. | FunnelChart o PieChart |
| Una carga sin porcentaje conocido. | Indicador `loading` del botón |

## Props

### ProgressBarProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `value` | `number` | **obligatoria** | Avance actual (por ejemplo tareas hechas: 1). Se recorta entre 0 y `max`. |
| `max?` | `number` | `100` | Total (por ejemplo tareas del día: 6). Debe ser mayor que 0. |
| `label` | `string` | **obligatoria** | Nombre accesible de la barra ("Tareas de hoy"). Obligatorio. |
| `valueText?` | `string` | — | Texto visible a la derecha y anunciado como valor: "1 de 6 hechas". Si se omite, se anuncia el porcentaje y no se muestra texto. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Pista | Barra de 6 en `text` con opacidad `opacity.track` (0.1). |
| Relleno | `accent`, de izquierda a derecha, animado con `duration.base`. |
| Texto | `typography.caption` en `text-muted` a la derecha. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `con texto` | Barra + texto. | Por defecto. |
| `sin texto` | Solo barra; se anuncia el porcentaje. | Cuando el número ya está cerca. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| vacío (0) | Solo la pista. |
| parcial | Relleno proporcional. |
| completo | Relleno al 100 %. |
| datos inválidos | `max` ≤ 0 o valores no numéricos se muestran como 0 %. |

## Comportamiento

**Mouse**

- No es interactivo.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `—` | No recibe foco. |

## Contenido

- Texto con cantidades, no porcentajes: "1 de 6 hechas", "$420,000 de $600,000".

## Accesibilidad

- **Rol:** progressbar.
- **Nombre accesible:** `label` ("Tareas de hoy").
- **Teclado:** No aplica.
- **Anuncios:** aria-valuetext = `valueText` o el porcentaje.

## Reglas de color

- **accent:** Sí, en el relleno. Es el único accent del widget: si hay ProgressBar, no hay otro accent en esa tarjeta.
- **danger:** Nunca.

## Composición

- En el HeroPanel del widget de próximos pasos, debajo del titular.

## Sí y no

| Sí | No |
| --- | --- |
| Una ProgressBar como único accent de la tarjeta. | ProgressBar + SignalBadge en el mismo widget. |
| "1 de 6 hechas". | "16.6667 %". |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `progress-bar.height / radius` | Forma. |
| `progress-bar.track / track-opacity / fill` | Colores. |
| `progress-bar.gap / label.*` | Texto. |
| `progress-bar.transition-duration / transition-easing` | Animación. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-progressbar--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-progressbar--default) | 1 de 6. |
| [`base-progressbar--empty`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-progressbar--empty) | En cero. |
| [`base-progressbar--complete`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-progressbar--complete) | Completa. |
| [`base-progressbar--without-text`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-progressbar--without-text) | Sin texto. |

## Relacionados

- [HeroPanel](HeroPanel.md)
- [StatCard](StatCard.md)
