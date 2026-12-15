<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# IconButton

**Categoría:** base · **Estado:** beta

Botón circular solo con ícono para acciones compactas: el "+" de un widget, llamar, abrir un documento o un registro desde una fila.

```tsx
import { IconButton } from '@dashces/ui';
```

Botón circular solo con ícono, para acciones compactas: el "+" de un widget,
llamar o abrir desde una fila. Siempre lleva `label` como nombre accesible.

```tsx
<IconButton icon={Plus} label="Agregar tarea" variant="primary" />
```

## Cuándo usarlo

- El "+" del encabezado del widget de próximos pasos para agregar una tarea (variante primary).
- La acción de cada fila de tareas: llamar a Pago Claro, abrir la propuesta de Nova Logística, responder un WhatsApp.
- La acción "abrir" al final de una fila de la tabla de empresas (tamaño sm).
- Cerrar un Drawer o un Toast (variante ghost).

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| La acción necesita texto para entenderse ("Enviar propuesta"). | Button |
| Marcar una tarea como hecha. | TaskCheck |
| Elegir entre varias vistas o periodos. | SegmentedControl |
| Mostrar las iniciales de una persona. | Avatar |

## Props

### IconButtonProps

Además acepta los atributos de `Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `icon` | `LucideIcon` | **obligatoria** | Ícono de `lucide-react`. Obligatorio. |
| `label` | `string` | **obligatoria** | Nombre accesible y tooltip nativo: la acción en infinitivo ("Agregar tarea", "Abrir Nova Logística"). Obligatorio porque el botón no tiene texto visible. |
| `variant?` | `IconButtonVariant` | `'secondary'` | Peso visual. - `primary`: acción principal de un widget (el "+" del encabezado). Fondo `surface-inverse`. - `secondary`: acciones de fila (llamar, abrir, ver documento). Fondo `surface-sunken`. - `ghost`: acciones discretas sin fondo (cerrar un Drawer). |
| `size?` | `IconButtonSize` | `'md'` | Diámetro: `sm` = 36 (tablas), `md` = 38 (filas de tareas), `lg` = 44 (encabezados, táctil). |
| `loading?` | `boolean` | `false` | Reemplaza el ícono por un indicador de carga, marca `aria-busy` e ignora clics. |
| `showTooltip?` | `boolean` | `true` | Muestra `label` como tooltip nativo (`title`). |
| `type?` | `'button' \| 'submit' \| 'reset'` | `'button'` | Tipo nativo. |
| `ref?` | `Ref<HTMLButtonElement>` | — | Referencia al elemento `<button>`. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `IconButtonVariant` | `'primary' \| 'secondary' \| 'ghost'` | Variantes visuales del botón de ícono. |
| `IconButtonSize` | `'sm' \| 'md' \| 'lg'` | Tamaños del botón de ícono. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Contenedor | Círculo de 36, 38 o 44. Su fondo define la variante. |
| Ícono | Ícono de lucide de 16 con trazo 1.5. Decorativo: el nombre accesible es `label`. |
| Indicador de carga | Reemplaza al ícono mientras `loading` es verdadero. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `primary` | Fondo `surface-inverse` e ícono `text-inverse`. | La acción principal del widget, como el "+" del encabezado. Una por widget. |
| `secondary` | Fondo `surface-sunken` e ícono `text-muted`; en hover sube a `surface-raised` e ícono `text`. | Acciones de fila. Es la variante por defecto. |
| `ghost` | Sin fondo; ícono `text-muted` que pasa a `text` con fondo `surface-hover` en hover. | Acciones discretas: cerrar, más opciones. |
| `sm` | Diámetro 36. | Tablas densas. |
| `md` | Diámetro 38. | Filas de tareas (por defecto). |
| `lg` | Diámetro 44. | Encabezados de widget y pantallas táctiles. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Fondo e ícono de su variante. |
| hover | El fondo sube un nivel y el ícono pasa a `text` (secondary y ghost). |
| focus | Anillo `focus-ring` de 2 con separación de 2, solo con teclado. |
| disabled | Opacidad 0.4, cursor no permitido, sale del orden de tabulación. |
| cargando | Indicador giratorio en lugar del ícono, `aria-busy`, ignora clics y conserva el foco. |

## Comportamiento

**Mouse**

- Clic dispara `onClick`, salvo en disabled o loading.
- Al dejar el cursor encima aparece el tooltip nativo con `label`.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab / Shift+Tab` | Enfoca el botón con anillo visible. |
| `Enter / Espacio` | Activa el botón. |

## Contenido

- `label` es la acción en infinitivo y, si aplica, el objeto: "Llamar a Pago Claro", "Abrir propuesta", "Agregar tarea".
- Nunca uses solo el nombre del ícono ("Teléfono", "Más").
- En filas repetidas incluye el nombre del elemento para que cada botón sea único: "Abrir Nova Logística".

## Accesibilidad

- **Rol:** button (elemento <button> nativo).
- **Nombre accesible:** La prop `label` (aria-label). El ícono lleva aria-hidden.
- **Teclado:** Enfocable con Tab; Enter y Espacio lo activan.
- **Anuncios:** En loading anuncia "ocupado" (aria-busy).

## Reglas de color

- **accent:** Nunca.
- **danger:** Nunca. Si la acción es destructiva, confírmala en un diálogo.

## Composición

- En el encabezado de una tarjeta, alineado arriba a la derecha junto a la etiqueta (primary, lg).
- Al final de una fila de tareas, después de la fecha (secondary, md).
- En una celda de acción de tabla (secondary, sm).

## Sí y no

| Sí | No |
| --- | --- |
| <IconButton icon={Phone} label="Llamar a Pago Claro" /> | <IconButton icon={Phone} label="Teléfono" /> |
| Un solo primary por widget (el "+"). | Todos los íconos de la fila en primary. |
| Button con texto si la acción no es obvia. | Un ícono ambiguo sin texto para "Enviar a revisión". |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `icon-button.size.sm / md / lg` | Diámetros. |
| `icon-button.icon-size` | Tamaño del ícono. |
| `icon-button.icon-stroke-width` | Grosor del trazo. |
| `icon-button.radius` | Radio (redondo). |
| `icon-button.primary.*` | background, background-hover, icon, icon-hover. |
| `icon-button.secondary.*` | background, background-hover, icon, icon-hover. |
| `icon-button.ghost.*` | background, background-hover, icon, icon-hover. |
| `icon-button.disabled-opacity` | Opacidad en disabled. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-iconbutton--primary`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-iconbutton--primary) | El "+" de un widget. |
| [`base-iconbutton--secondary`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-iconbutton--secondary) | Acción de fila. |
| [`base-iconbutton--ghost`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-iconbutton--ghost) | Cerrar. |
| [`base-iconbutton--sizes`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-iconbutton--sizes) | Los tres tamaños. |
| [`base-iconbutton--disabled`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-iconbutton--disabled) | Deshabilitado. |
| [`base-iconbutton--loading`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-iconbutton--loading) | Cargando. |
| [`base-iconbutton--keyboard`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-iconbutton--keyboard) | Teclado y foco. |

## Relacionados

- [Button](Button.md)
- [TaskRow](TaskRow.md)
