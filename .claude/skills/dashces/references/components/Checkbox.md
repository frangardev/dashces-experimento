<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Checkbox

**Categoría:** base · **Estado:** beta

Casilla cuadrada para seleccionar filas de una tabla o activar una opción de un formulario.

```tsx
import { Checkbox } from '@dashces/ui';
```

Casilla cuadrada para seleccionar filas o activar opciones. Para completar tareas usa `TaskCheck`.

```tsx
<Checkbox label="Seleccionar Nova Logística" hideLabel onCheckedChange={toggle} />
```

## Cuándo usarlo

- Seleccionar empresas en una tabla para una acción en lote ("Asignar a Andrea").
- La casilla "seleccionar todas" del encabezado de una tabla, con estado mixto.
- Opciones independientes en un formulario: "Enviar copia al contacto".

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Marcar una tarea como hecha. | TaskCheck |
| Elegir una sola opción entre varias. | SegmentedControl o Select |

## Props

### CheckboxProps

Además acepta los atributos de `Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size' | 'onChange'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `label` | `string` | **obligatoria** | Texto de la casilla ("Seleccionar Nova Logística"). Es su nombre accesible. Obligatorio. |
| `hideLabel?` | `boolean` | `false` | Oculta el texto visualmente (queda para lectores de pantalla). Úsalo en celdas de tabla. |
| `checked?` | `boolean` | — | Estado controlado. |
| `defaultChecked?` | `boolean` | — | Estado inicial si no es controlado. |
| `indeterminate?` | `boolean` | `false` | Estado mixto: algunos elementos seleccionados (casilla "seleccionar todo" de una tabla). Se muestra con un guion y lo anuncia como "mixto". |
| `onCheckedChange?` | `(checked: boolean) => void` | — | Se llama con el nuevo estado al marcar o desmarcar. |
| `ref?` | `Ref<HTMLInputElement>` | — | Referencia al `<input>`. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Casilla | Cuadro de 20 con radio 4 y borde `border-strong` de 1.5. |
| Marca | Palomita (marcado) o guion (mixto) en `text-inverse` sobre fondo `surface-inverse`. |
| Texto | `typography.label` a la derecha. En tablas se oculta visualmente con `hideLabel`. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `con texto` | Casilla + texto visible. | Formularios. |
| `solo casilla` | Texto oculto visualmente. | Celdas de tabla. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| sin marcar | Borde `border-strong`, fondo transparente. |
| hover | Borde `text-muted`. |
| marcado | Fondo `surface-inverse` con palomita. |
| mixto | Fondo `surface-inverse` con guion; se anuncia como "mixto". |
| focus | Anillo `focus-ring`, solo con teclado. |
| disabled | Opacidad 0.4. |

## Comportamiento

**Mouse**

- Clic en la casilla o en el texto alterna el estado y llama a `onCheckedChange(checked)`.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Enfoca la casilla. |
| `Espacio` | Alterna el estado. |

## Contenido

- En tablas, el texto oculto nombra la fila: "Seleccionar Nova Logística".
- En formularios, una afirmación en positivo: "Enviar copia al contacto".

## Accesibilidad

- **Rol:** checkbox (input nativo).
- **Nombre accesible:** `label` (visible u oculto).
- **Teclado:** Espacio alterna.
- **Anuncios:** Marcado, no marcado o mixto (indeterminate).

## Reglas de color

- **accent:** Nunca.
- **danger:** Nunca.

## Composición

- Primera columna de RecordTable; la del encabezado usa `indeterminate` cuando hay selección parcial.

## Sí y no

| Sí | No |
| --- | --- |
| TaskCheck (circular) para completar tareas. | Checkbox cuadrado en una lista de tareas. |
| "Seleccionar Nova Logística" como texto oculto en la fila. | Todas las filas con el texto "Seleccionar". |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `checkbox.size / radius / border-width` | Forma. |
| `checkbox.border / border-hover / background` | Colores sin marcar. |
| `checkbox.checked-background / checked-icon` | Colores marcado y mixto. |
| `checkbox.icon-size / icon-stroke-width` | Marca. |
| `checkbox.label.*` | Texto. |
| `checkbox.disabled-opacity` | Disabled. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-checkbox--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-checkbox--default) | Con texto. |
| [`base-checkbox--checked`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-checkbox--checked) | Marcado. |
| [`base-checkbox--indeterminate`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-checkbox--indeterminate) | Mixto. |
| [`base-checkbox--hidden-label`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-checkbox--hidden-label) | Solo casilla (tabla). |
| [`base-checkbox--disabled`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-checkbox--disabled) | Deshabilitado. |

## Relacionados

- [TaskCheck](TaskCheck.md)
- [RecordTable](RecordTable.md)
