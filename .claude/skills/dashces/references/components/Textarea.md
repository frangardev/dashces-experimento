<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Textarea

**Categoría:** base · **Estado:** beta

Campo de varias líneas para notas de una llamada, descripción de una oportunidad o comentarios.

```tsx
import { Textarea } from '@dashces/ui';
```

Campo de texto de varias líneas: notas de una llamada, descripción de una oportunidad.

```tsx
<Textarea label="Notas de la llamada" hint="Lo que acordaron y siguientes pasos" />
```

## Cuándo usarlo

- Notas después de una llamada de diagnóstico.
- Descripción del alcance de una propuesta.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Un dato corto (nombre, monto). | Input |
| Elegir entre opciones. | Select |

## Props

### TextareaProps

Además acepta los atributos de `FieldBaseProps`, `TextareaHTMLAttributes<HTMLTextAreaElement>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `rows?` | `number` | `3` | Filas visibles al inicio. El usuario puede agrandarlo verticalmente. |
| `className?` | `string` | — | Clases del contenedor externo. |
| `ref?` | `Ref<HTMLTextAreaElement>` | — | Referencia al `<textarea>`. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Etiqueta | Igual que Input. |
| Campo | Rectángulo con radio `radius.row` (16) en `surface-sunken`, 3 filas por defecto, crece hacia abajo. |
| Ayuda / error | Igual que Input. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `única` | Multilínea redimensionable verticalmente. | Siempre. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Fondo `surface-sunken`. |
| focus | Borde `border-strong`. |
| error | Borde y mensaje `danger`. |
| disabled | Opacidad 0.4. |

## Comportamiento

**Mouse**

- Arrastrar la esquina cambia el alto.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Enter` | Nueva línea (no envía el formulario). |
| `Tab` | Sale del campo. |

## Contenido

- La ayuda dice qué escribir: "Lo que acordaron y siguientes pasos".

## Accesibilidad

- **Rol:** textbox multilínea.
- **Nombre accesible:** La etiqueta.
- **Teclado:** El del textarea nativo.
- **Anuncios:** Ayuda y error por aria-describedby.

## Reglas de color

- **accent:** Nunca.
- **danger:** Solo en error.

## Composición

- Al final de un formulario, antes de los botones.

## Sí y no

| Sí | No |
| --- | --- |
| Ayuda "Lo que acordaron y siguientes pasos". | Placeholder largo con instrucciones que desaparecen al escribir. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `field.radius-multiline` | Radio del campo multilínea. |
| `field.padding-y-multiline` | Padding vertical. |
| `field.*` | El resto se comparte con Input. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-textarea--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-textarea--default) | Con ayuda. |
| [`base-textarea--error`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-textarea--error) | Con error. |
| [`base-textarea--disabled`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-textarea--disabled) | Deshabilitado. |
| [`base-textarea--typing`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-textarea--typing) | Escritura con varias líneas. |

## Relacionados

- [Input](Input.md)
