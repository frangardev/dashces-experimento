<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# SearchInput

**Categoría:** base · **Estado:** beta

Buscador en forma de pill con lupa y botón para limpiar, para filtrar listas y tablas mientras se escribe.

```tsx
import { SearchInput } from '@dashces/ui';
```

Buscador en forma de pill con lupa y botón para limpiar. Escape también limpia.

```tsx
<SearchInput placeholder="Buscar empresa o contacto" onValueChange={setQuery} />
```

## Cuándo usarlo

- La barra de herramientas de una tabla de empresas: "Buscar empresa o contacto".
- Filtrar una lista larga de oportunidades o tareas.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Capturar un dato de un formulario. | Input |
| Filtrar por pocas categorías fijas (estado). | FilterTabs |

## Props

### SearchInputProps

Además acepta los atributos de `Omit<FieldBaseProps, 'label'>`, `Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'defaultValue' | 'onChange' | 'size'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `label?` | `string` | `'Buscar'` | Nombre accesible. |
| `hideLabel?` | `boolean` | `true` | Oculta la etiqueta visualmente. En un buscador el ícono y el placeholder ya dan el contexto. |
| `value?` | `string` | — | Valor controlado. |
| `defaultValue?` | `string` | — | Valor inicial si no es controlado. |
| `onValueChange?` | `(value: string) => void` | — | Se llama con el texto nuevo cada vez que cambia (al escribir, limpiar o presionar Escape). |
| `clearLabel?` | `string` | `'Limpiar búsqueda'` | Texto del botón para limpiar (nombre accesible). |
| `className?` | `string` | — | Clases del contenedor externo. |
| `ref?` | `Ref<HTMLInputElement>` | — | Referencia al `<input>`. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Lupa | Ícono decorativo al inicio en `text-muted`. |
| Campo | Pill de 44 en `surface-sunken`; el borde pasa a `border-strong` con el foco. |
| Botón limpiar | Aparece cuando hay texto; borra y regresa el foco al campo. |
| Etiqueta | Oculta visualmente por defecto ("Buscar"); queda para lectores de pantalla. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `única` | Pill con lupa. | Siempre. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| vacío | Placeholder en `text-muted`, sin botón limpiar. |
| con texto | Muestra el botón limpiar. |
| focus | Borde `border-strong`. |
| disabled | Opacidad 0.4; no muestra el botón limpiar. |

## Comportamiento

**Mouse**

- Escribir llama a `onValueChange` con cada cambio.
- Clic en limpiar borra el texto y enfoca el campo.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Escape` | Borra el texto si hay alguno. |
| `Tab` | Pasa del campo al botón limpiar (si está visible). |

## Contenido

- Placeholder que diga qué se busca: "Buscar empresa o contacto".
- El estado sin resultados lo muestra la lista o tabla (EmptyState), no el buscador.

## Accesibilidad

- **Rol:** searchbox.
- **Nombre accesible:** `label` ("Buscar" por defecto), oculta visualmente.
- **Teclado:** Escape limpia; el botón limpiar es enfocable.
- **Anuncios:** Anuncia el número de resultados desde la lista con una región aria-live, no desde el buscador.

## Reglas de color

- **accent:** Nunca.
- **danger:** Solo si hay `error`.

## Composición

- En la barra de una tabla, a la izquierda; botones de acción a la derecha.
- Junto a FilterTabs para combinar texto y estado.

## Sí y no

| Sí | No |
| --- | --- |
| Filtrar mientras se escribe. | Pedir un botón "Buscar" aparte para listas pequeñas. |
| Placeholder "Buscar empresa o contacto". | Placeholder "Escribe aquí". |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `field.*` | Comparte los tokens de los campos (alto, fondo, borde, radio, texto, ícono). |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-searchinput--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-searchinput--default) | Vacío. |
| [`base-searchinput--with-value`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-searchinput--with-value) | Con texto y botón limpiar. |
| [`base-searchinput--clear-with-escape`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-searchinput--clear-with-escape) | Escape y botón limpiar. |
| [`base-searchinput--disabled`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-searchinput--disabled) | Deshabilitado. |

## Relacionados

- [Input](Input.md)
- [FilterTabs](FilterTabs.md)
- [RecordTable](RecordTable.md)
