<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Avatar

**Categoría:** base · **Estado:** beta

Círculo con las iniciales de una persona o empresa, para reconocerla de un vistazo en listas y tablas.

```tsx
import { Avatar } from '@dashces/ui';
```

Círculo con las iniciales de una persona o empresa. Solo grises.

```tsx
<Avatar name="Clínica Vértice" />
```

## Cuándo usarlo

- Primera columna de la tabla de empresas, junto al nombre.
- Responsable de una oportunidad en una DealCard.
- Encabezado del detalle de un contacto (tamaño lg).

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Una acción con ícono. | IconButton |
| Un estado. | StatusLabel |

## Props

### AvatarProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLSpanElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `name` | `string` | **obligatoria** | Nombre de la persona o empresa ("Andrea Ruiz", "Clínica Vértice"). Se usa para las iniciales y el nombre accesible. |
| `size?` | `AvatarSize` | `'md'` | Diámetro: `md` = 34 (tablas y listas), `lg` = 44 (encabezados de registro). |
| `decorative?` | `boolean` | `false` | Si el nombre ya está escrito junto al avatar, márcalo decorativo para que el lector no lo repita. |

## Tipos

| Tipo | Valores | Qué es |
| --- | --- | --- |
| `AvatarSize` | `'md' \| 'lg'` | Tamaños del avatar. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Círculo | 34 (md) o 44 (lg) en `surface-sunken`. |
| Iniciales | `typography.micro` (12, semibold) en `text-muted`. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `md` | Diámetro 34. | Tablas y listas. |
| `lg` | Diámetro 44. | Encabezados de registro. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Sin estados interactivos. |

## Comportamiento

**Mouse**

- No es interactivo.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `—` | No recibe foco. |

## Contenido

- Iniciales: primera letra de las dos primeras palabras ("Andrea Ruiz" → AR, "Clínica Vértice" → CV); con una sola palabra, sus dos primeras letras ("Orbe" → OR).
- Se conservan acentos y ñ. Sin nombre se muestra "?".

## Accesibilidad

- **Rol:** img con aria-label = nombre, o aria-hidden si es decorativo.
- **Nombre accesible:** `name`.
- **Teclado:** No aplica.
- **Anuncios:** Usa `decorative` cuando el nombre ya está escrito al lado, para no repetirlo.

## Reglas de color

- **accent:** Nunca.
- **danger:** Nunca.

## Composición

- A la izquierda del nombre, separados por `space.3`, con el avatar `decorative`.

## Sí y no

| Sí | No |
| --- | --- |
| <Avatar name="Terra Agro" decorative /> junto al texto "Terra Agro". | Avatar con nombre accesible y el mismo texto al lado (se lee dos veces). |
| Todos los avatares en gris. | Un color distinto por persona. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `avatar.size.md / lg` | Diámetros. |
| `avatar.radius` | Radio. |
| `avatar.background / text / typography` | Fondo e iniciales. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`base-avatar--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-avatar--default) | Persona. |
| [`base-avatar--company`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-avatar--company) | Empresa. |
| [`base-avatar--sizes`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-avatar--sizes) | Tamaños. |
| [`base-avatar--with-name`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/base-avatar--with-name) | Decorativo junto al nombre. |

## Relacionados

- [RecordTable](RecordTable.md)
- `DealCard`
