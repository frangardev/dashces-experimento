<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Select

**Categoría:** base · **Estado:** beta

Lista desplegable nativa para elegir una opción entre muchas: etapa de venta, responsable, origen del contacto.

```tsx
import { Select } from '@dashces/ui';
```

Lista desplegable nativa para elegir una opción entre muchas (etapa de venta, responsable).
Usa el `<select>` del navegador: teclado y lectores de pantalla funcionan sin trabajo extra.

```tsx
<Select label="Etapa" placeholder="Elige una etapa" options={[{ value: 'propuesta', label: 'Propuesta' }]} />
```

## Cuándo usarlo

- Elegir la etapa de una oportunidad (Prospecto, Diagnóstico, Propuesta, Negociación, Ganada).
- Asignar un responsable entre el equipo.
- Cualquier lista de 6 o más opciones.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Entre 2 y 5 opciones visibles a la vez (periodo). | SegmentedControl |
| Filtrar una lista por estado con conteos. | FilterTabs |
| Texto libre. | Input |

## Props

### SelectProps

Además acepta los atributos de `FieldBaseProps`, `Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children' | 'multiple' | 'size'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `options` | `SelectOption[]` | **obligatoria** | Opciones en el orden en que se muestran. |
| `placeholder?` | `string` | — | Texto de la opción vacía inicial ("Elige una etapa"). Si se omite, no hay opción vacía. |
| `className?` | `string` | — | Clases del contenedor externo. |
| `ref?` | `Ref<HTMLSelectElement>` | — | Referencia al `<select>`. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Etiqueta | Igual que Input. |
| Campo | Pill de 44 con el valor elegido y una flecha al final. |
| Opción vacía | Con `placeholder`, primera opción deshabilitada que invita a elegir. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `con placeholder` | Empieza vacío. | Cuando no hay un valor por defecto sensato. |
| `con valor` | Empieza con una opción elegida. | Cuando existe un valor por defecto (etapa inicial). |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Como Input. |
| focus | Borde `border-strong`. |
| error | Borde y mensaje `danger`. |
| disabled | Opacidad 0.4. |

## Comportamiento

**Mouse**

- Clic abre la lista del sistema operativo.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Flechas` | Cambian la opción. |
| `Espacio / Alt+Flecha abajo` | Abren la lista. |
| `Letras` | Saltan a la opción que empieza así. |

## Contenido

- Opciones con mayúscula inicial y en el orden natural (etapas en orden del embudo, personas en orden alfabético).
- Placeholder "Elige una etapa", no "Seleccione…".

## Accesibilidad

- **Rol:** combobox (select nativo).
- **Nombre accesible:** La etiqueta.
- **Teclado:** El del select nativo.
- **Anuncios:** Ayuda y error por aria-describedby.

## Reglas de color

- **accent:** Nunca.
- **danger:** Solo en error.

## Composición

- En formularios junto a Input y Textarea, con `space.4` entre campos.

## Sí y no

| Sí | No |
| --- | --- |
| Etapas en el orden del embudo. | Etapas en orden alfabético. |
| SegmentedControl para "Este mes / 3 meses / Este año". | Un Select con tres periodos. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `field.*` | Comparte los tokens de los campos. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-select--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-select--default) | Con placeholder. |
| [`base-select--with-value`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-select--with-value) | Con valor inicial. |
| [`base-select--error`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-select--error) | Con error. |
| [`base-select--disabled`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-select--disabled) | Deshabilitado. |
| [`base-select--keyboard`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-select--keyboard) | Selección con teclado. |

## Relacionados

- [Input](Input.md)
- [SegmentedControl](SegmentedControl.md)
- [StageStepper](StageStepper.md)
