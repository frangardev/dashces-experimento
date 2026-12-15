<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Button

**Categoría:** base · **Estado:** beta

Botón con texto que dispara una acción en la vista actual: guardar, agregar una tarea, enviar una propuesta.

```tsx
import { Button } from '@dashces/ui';
```

Botón de acción con texto. Tres pesos (primary, secondary, ghost), dos tamaños,
ícono opcional y estados disabled y loading. Nunca usa `accent`.

```tsx
<Button icon={Plus}>Agregar tarea</Button>
<Button variant="ghost" icon={ArrowRight} iconPosition="end">Ver todas</Button>
```

## Cuándo usarlo

- La acción principal de un formulario o de un widget: "Guardar oportunidad", "Agregar tarea".
- Acciones de apoyo junto a la principal: "Cancelar", "Exportar".
- Enlaces de acción al pie de una tarjeta, con variante ghost: "Ver todas →".
- Acciones que tardan (enviar una cotización) y necesitan mostrar que están en proceso con `loading`.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Acción representada solo con un ícono (el "+" de un widget, abrir una fila). | IconButton |
| Navegar a otra página o a un registro. | Un enlace (<a>) estilizado, no un botón |
| Elegir una opción entre dos a cinco excluyentes (Semana / Mes / Año). | SegmentedControl |
| Filtrar una lista por estado mostrando conteos. | FilterTabs |
| Marcar una tarea como hecha. | TaskCheck |

## Props

### ButtonProps

Además acepta los atributos de `Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `children` | `ReactNode` | **obligatoria** | Texto del botón: un verbo en infinitivo o imperativo corto ("Guardar", "Agregar tarea"). Obligatorio: para un botón solo con ícono usa `IconButton`. |
| `variant?` | `ButtonVariant` | `'primary'` | Peso visual. - `primary`: la acción principal de la vista (fondo `surface-inverse`). Una por vista o por widget. - `secondary`: acciones de apoyo (fondo `surface-sunken`). - `ghost`: acciones terciarias o dentro de filas y pies de tarjeta (sin fondo). |
| `size?` | `ButtonSize` | `'md'` | Altura del control. `md` = 44 (objetivo táctil), `sm` = 36 para barras densas. |
| `icon?` | `LucideIcon` | — | Ícono de `lucide-react` que acompaña al texto. Es decorativo: el nombre accesible sale del texto. |
| `iconPosition?` | `'start' \| 'end'` | `'start'` | Lado del ícono respecto al texto. Usa `end` para flechas de "Ver todas →". |
| `loading?` | `boolean` | `false` | Muestra un indicador de carga, marca el botón como ocupado (`aria-busy`) e ignora los clics. El botón sigue siendo enfocable. |
| `fullWidth?` | `boolean` | `false` | Ocupa todo el ancho del contenedor. |
| `type?` | `'button' \| 'submit' \| 'reset'` | `'button'` | Tipo nativo. Por defecto `button` para no enviar formularios por accidente. |
| `ref?` | `Ref<HTMLButtonElement>` | — | Referencia al elemento `<button>`. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `ButtonVariant` | `'primary' \| 'secondary' \| 'ghost'` | Variantes visuales del botón. |
| `ButtonSize` | `'md' \| 'sm'` | Tamaños del botón. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Contenedor | Pill totalmente redondo de 44 (md) o 36 (sm) de alto. Su fondo define la variante. |
| Ícono (opcional) | Ícono de lucide de 16 con trazo 1.5, antes o después del texto. Decorativo. |
| Texto | Etiqueta de la acción en `typography.label-strong` (14, semibold). Es el nombre accesible. |
| Indicador de carga | Círculo giratorio que reemplaza al ícono mientras `loading` es verdadero. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `primary` | Fondo `surface-inverse` (claro) y texto `text-inverse`. El elemento de mayor contraste de la vista. | La acción principal. Máximo uno por vista o por widget. |
| `secondary` | Fondo `surface-sunken` y texto `text`. Se integra con la tarjeta. | Acciones de apoyo junto a la principal, o cuando hay varias acciones del mismo peso. |
| `ghost` | Sin fondo; texto `text-muted` que pasa a `text` en hover. | Acciones terciarias, pies de tarjeta ("Ver todas") y acciones dentro de filas. |
| `md` | Alto 44, padding horizontal 18. | Por defecto. Es el objetivo táctil mínimo. |
| `sm` | Alto 36, padding horizontal 16. | Barras de herramientas densas y encabezados de tarjeta. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Fondo y texto de su variante. |
| hover | primary se aclara a blanco; secondary sube a `surface-raised`; ghost toma `surface-hover` y texto `text`. |
| focus | Anillo `focus-ring` de 2 con separación de 2, solo con teclado (`:focus-visible`). |
| disabled | Opacidad `opacity.disabled` (0.4), cursor no permitido, no recibe foco ni clics. |
| cargando | El ícono se reemplaza por un indicador giratorio, `aria-busy="true"`, los clics se ignoran pero el botón conserva el foco. |

## Comportamiento

**Mouse**

- Clic dispara `onClick`, salvo en disabled o loading.
- El cambio de fondo en hover dura `duration.fast` (120 ms).

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab / Shift+Tab` | Mueve el foco al botón y muestra el anillo de foco. |
| `Enter` | Activa el botón. |
| `Espacio` | Activa el botón al soltar la tecla. |

## Contenido

- Empieza con un verbo: "Agregar tarea", "Enviar propuesta", "Guardar". Nunca "Aceptar" u "OK" si puedes nombrar la acción.
- Una a tres palabras. Mayúscula solo en la primera palabra y en nombres propios.
- Sin punto final ni signos de exclamación.
- Si incluye montos o fechas, en español de México: "Cobrar $85,000", "Agendar para el lun 18".
- En loading, el texto no cambia; si quieres reforzarlo usa gerundio: "Enviando…".

## Accesibilidad

- **Rol:** button (elemento <button> nativo).
- **Nombre accesible:** El texto visible. El ícono lleva aria-hidden.
- **Teclado:** Enfocable con Tab; se activa con Enter y Espacio. En disabled sale del orden de tabulación.
- **Anuncios:** En loading anuncia "ocupado" por aria-busy. Comunica el resultado de la acción con Toast, no con el botón.
- `type` es "button" por defecto para no enviar formularios por accidente.

## Reglas de color

- **accent:** Nunca. Los botones no usan accent en ninguna variante ni estado.
- **danger:** No en este componente. Las acciones destructivas se confirman en un diálogo; el color coral solo marca lo vencido o negativo.
- La jerarquía entre botones se hace con la variante (contraste), no con color.

## Composición

- En un pie de formulario: secondary ("Cancelar") a la izquierda y primary ("Guardar") a la derecha, separados por `space.2`.
- En el pie de una tarjeta: un ghost con ícono al final ("Ver todas →") alineado a la derecha.
- Dentro de un Drawer: la acción principal en primary y de ancho completo (`fullWidth`) en móvil.

## Sí y no

| Sí | No |
| --- | --- |
| Un solo primary por widget: "Agregar tarea" en el widget de próximos pasos. | Tres botones primary seguidos ("Guardar", "Enviar", "Exportar"). |
| "Enviar propuesta" como texto del botón. | "Clic aquí" u "OK". |
| Usar IconButton para el "+" circular del encabezado de una tarjeta. | Un Button con texto vacío y solo ícono. |
| Mostrar loading mientras se envía una cotización. | Deshabilitar el botón sin explicar por qué ni mostrar progreso. |
| Hover y foco en grises, como todo el sistema. | Pintar el botón con accent para que "resalte". |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `button.height.md` | Alto del tamaño md. |
| `button.height.sm` | Alto del tamaño sm. |
| `button.padding-x.md` | Padding horizontal del tamaño md. |
| `button.padding-x.sm` | Padding horizontal del tamaño sm. |
| `button.gap` | Separación entre ícono y texto. |
| `button.icon-size` | Tamaño del ícono. |
| `button.icon-stroke-width` | Grosor del trazo del ícono. |
| `button.radius` | Radio del contenedor. |
| `button.typography` | Estilo de texto. |
| `button.primary.background` | Fondo de primary. |
| `button.primary.background-hover` | Fondo de primary en hover. |
| `button.primary.text` | Texto de primary. |
| `button.secondary.background` | Fondo de secondary. |
| `button.secondary.background-hover` | Fondo de secondary en hover. |
| `button.secondary.text` | Texto de secondary. |
| `button.ghost.background` | Fondo de ghost. |
| `button.ghost.background-hover` | Fondo de ghost en hover. |
| `button.ghost.text` | Texto de ghost. |
| `button.ghost.text-hover` | Texto de ghost en hover. |
| `button.focus-ring` | Color del anillo de foco. |
| `button.disabled-opacity` | Opacidad en disabled. |
| `button.transition-duration` | Duración del cambio de color. |
| `button.transition-easing` | Curva del cambio de color. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-button--primary`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--primary) | Acción principal. |
| [`base-button--secondary`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--secondary) | Acción de apoyo. |
| [`base-button--ghost`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--ghost) | Acción terciaria con flecha al final. |
| [`base-button--small`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--small) | Tamaño sm. |
| [`base-button--with-icon`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--with-icon) | Con ícono al inicio. |
| [`base-button--disabled`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--disabled) | Deshabilitado. |
| [`base-button--loading`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--loading) | Cargando. |
| [`base-button--keyboard`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--keyboard) | Activación con teclado y foco visible. |
| [`base-button--form-footer`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--form-footer) | Pie de formulario: secondary + primary. |
| [`base-button--long-text`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-button--long-text) | Texto largo: el botón crece sin partir la línea. |

## Relacionados

- [IconButton](IconButton.md)
- [SegmentedControl](SegmentedControl.md)
- [FilterTabs](FilterTabs.md)
- [Toast](Toast.md)
