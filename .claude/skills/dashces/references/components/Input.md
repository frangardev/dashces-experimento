<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Input

**Categoría:** base · **Estado:** beta

Campo de texto de una línea con etiqueta, ayuda y error, para capturar datos de una empresa, contacto u oportunidad.

```tsx
import { Input } from '@dashces/ui';
```

Campo de texto de una línea con etiqueta, ayuda y error.

```tsx
<Input label="Empresa" placeholder="Nova Logística" />
<Input label="Correo" type="email" error="Escribe un correo válido" />
```

## Cuándo usarlo

- Datos cortos en formularios: nombre de la empresa, correo del contacto, teléfono, monto estimado.
- Fechas y horas con `type="date"` o `type="time"` cuando no hace falta un calendario propio.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Buscar o filtrar una lista. | SearchInput |
| Textos de varias líneas (notas de una llamada). | Textarea |
| Elegir entre opciones conocidas (etapa de venta). | Select |
| Sí / no. | Checkbox |

## Props

### InputProps

Además acepta los atributos de `FieldBaseProps`, `Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `type?` | `'text' \| 'email' \| 'tel' \| 'url' \| 'number' \| 'password' \| 'date' \| 'time'` | `'text'` | Tipo nativo. Para búsquedas usa `SearchInput`. |
| `icon?` | `LucideIcon` | — | Ícono decorativo de `lucide-react` al inicio del campo. |
| `className?` | `string` | — | Clases del contenedor externo (etiqueta + campo + ayuda). |
| `ref?` | `Ref<HTMLInputElement>` | — | Referencia al `<input>`. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Etiqueta | `typography.label` en `text-muted`, encima del campo. Puede ocultarse visualmente con `hideLabel`. |
| Campo | Pill de 44 en `surface-sunken` con borde transparente; ícono opcional al inicio. |
| Ayuda | Texto `caption` en `text-muted` bajo el campo. |
| Error | Texto `caption` en `danger` bajo el campo; el borde también usa `danger`. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `sin ícono` | Solo texto. | Por defecto. |
| `con ícono` | Ícono decorativo al inicio. | Cuando el ícono aclara el dato: correo, teléfono, monto. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Fondo `surface-sunken`, borde transparente. |
| hover | Borde `border-strong`. |
| focus | Borde `border-strong` mientras el campo tiene el foco. |
| error | Borde `danger`, mensaje en `danger`, `aria-invalid="true"`. |
| disabled | Opacidad 0.4 en el campo, cursor no permitido. |

## Comportamiento

**Mouse**

- Clic en la etiqueta o en el campo enfoca el campo.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab / Shift+Tab` | Entra y sale del campo. |

## Contenido

- Etiqueta: sustantivo corto con mayúscula inicial ("Empresa", "Monto estimado"). Sin dos puntos.
- Placeholder: un ejemplo real ("Nova Logística"), nunca la etiqueta repetida ni instrucciones importantes.
- Ayuda: una frase que evita errores ("Monto sin IVA, en pesos").
- Error: qué pasó y cómo corregirlo ("Escribe un correo válido, como ana@pagoclaro.mx").
- Montos en formato de México: $120,000; fechas como "lun 18 nov".

## Accesibilidad

- **Rol:** textbox (input nativo).
- **Nombre accesible:** La etiqueta, conectada con for/id.
- **Teclado:** El del input nativo.
- **Anuncios:** La ayuda y el error se leen como descripción (aria-describedby). El error marca aria-invalid.
- `hideLabel` mantiene la etiqueta para lectores de pantalla.

## Reglas de color

- **accent:** Nunca.
- **danger:** Solo para el estado de error: borde y mensaje.

## Composición

- En formularios, apilados con `space.4` entre campos.
- Dos campos cortos (teléfono y correo) pueden ir lado a lado en pantallas anchas.

## Sí y no

| Sí | No |
| --- | --- |
| Etiqueta "Correo del contacto" y placeholder "ana@pagoclaro.mx". | Sin etiqueta y con placeholder "Correo". |
| Error "Escribe un monto mayor a $0". | Error "Campo inválido". |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `field.height` | Alto del campo. |
| `field.padding-x / gap` | Espaciado interno. |
| `field.radius` | Radio (pill). |
| `field.background / border / border-hover / border-focus / border-error` | Colores del contenedor. |
| `field.text / placeholder / icon` | Colores de texto e ícono. |
| `field.typography` | Texto del valor. |
| `field.label.* / field.hint.* / field.error.text` | Etiqueta, ayuda y error. |
| `field.disabled-opacity` | Opacidad en disabled. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-input--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-input--default) | Campo con etiqueta. |
| [`base-input--with-icon-and-hint`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-input--with-icon-and-hint) | Con ícono y ayuda. |
| [`base-input--error`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-input--error) | Con error. |
| [`base-input--disabled`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-input--disabled) | Deshabilitado. |
| [`base-input--typing`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-input--typing) | Escritura y foco con teclado. |

## Relacionados

- [SearchInput](SearchInput.md)
- [Select](Select.md)
- [Textarea](Textarea.md)
