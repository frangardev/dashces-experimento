<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# SegmentedControl

**Categoría:** base · **Estado:** beta

Elige una opción entre 2 y 5 excluyentes, siempre visibles: el periodo de una gráfica o la vista de una lista.

```tsx
import { SegmentedControl } from '@dashces/ui';
```

Elige una opción entre pocas excluyentes, como el periodo de una gráfica.
Se comporta como un grupo de radios: Tab entra a la opción elegida y las flechas cambian la selección.

```tsx
<SegmentedControl aria-label="Periodo" options={[{ value: 'mes', label: 'Este mes' }, { value: 'tri', label: '3 meses' }]} />
```

## Cuándo usarlo

- Periodo de un reporte: "Este mes", "3 meses", "Este año".
- Cambiar entre vista de tabla y de tablero.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Filtrar una lista mostrando conteos por estado. | FilterTabs |
| Más de 5 opciones. | Select |
| Una acción (no una selección). | Button |

## Props

### SegmentedControlProps

Además acepta los atributos de `Omit< HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' >`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `options` | `SegmentedOption<T>[]` | **obligatoria** | Entre 2 y 5 opciones excluyentes. |
| `value?` | `T` | — | Valor elegido (controlado). |
| `defaultValue?` | `T` | — | Valor inicial si no es controlado. Por defecto, la primera opción habilitada. |
| `onValueChange?` | `(value: T) => void` | — | Se llama con el valor nuevo al elegir una opción. |
| `'aria-label'` | `string` | **obligatoria** | Nombre accesible del grupo ("Periodo"). Obligatorio. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Contenedor | Pill en `surface` con padding y separación de 4. |
| Segmento | Botón de 36 de alto, `typography.label-sm` en `text-muted`. |
| Segmento activo | Fondo `surface-raised`, texto `text` en semibold. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `única` | Pill con segmentos. | Siempre. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| activo | `surface-raised` + `text` semibold. |
| hover | Texto `text` en segmentos inactivos. |
| focus | Anillo `focus-ring` en el segmento enfocado. |
| disabled | Segmento con opacidad 0.4; las flechas lo saltan. |

## Comportamiento

**Mouse**

- Clic elige el segmento y llama a `onValueChange(value)` si cambió.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Entra al segmento elegido (un solo punto de tabulación para todo el grupo). |
| `Flecha derecha / abajo` | Elige el siguiente (vuelve al inicio al final). |
| `Flecha izquierda / arriba` | Elige el anterior. |
| `Inicio / Fin` | Elige el primero / el último. |

## Contenido

- Etiquetas de 1 a 2 palabras, del mismo tipo y en orden natural ("Este mes", "3 meses", "Este año").

## Accesibilidad

- **Rol:** radiogroup con radios.
- **Nombre accesible:** `aria-label` del grupo ("Periodo"); cada segmento, su texto.
- **Teclado:** Foco itinerante con flechas.
- **Anuncios:** El segmento elegido se anuncia como "seleccionado".

## Reglas de color

- **accent:** Nunca.
- **danger:** Nunca.

## Composición

- En el encabezado de una tarjeta de gráfica, alineado a la derecha.

## Sí y no

| Sí | No |
| --- | --- |
| Tres periodos excluyentes. | Un segmento "Exportar" junto a los periodos. |
| Segmento activo en gris claro. | Segmento activo en accent. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `segmented-control.background / padding / gap / radius` | Contenedor. |
| `segmented-control.item.*` | height, padding-x, text, text-hover, typography. |
| `segmented-control.active.*` | background, text, typography. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-segmentedcontrol--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-segmentedcontrol--default) | Periodos. |
| [`base-segmentedcontrol--keyboard`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-segmentedcontrol--keyboard) | Flechas, Inicio y Fin. |
| [`base-segmentedcontrol--with-disabled`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-segmentedcontrol--with-disabled) | Con un segmento deshabilitado. |

## Relacionados

- [FilterTabs](FilterTabs.md)
- [Select](Select.md)
