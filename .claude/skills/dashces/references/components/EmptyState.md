<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# EmptyState

**Categoría:** compuesto · **Estado:** beta

Mensaje para una lista, tabla o vista sin datos: dice qué pasa, por qué y qué hacer.

```tsx
import { EmptyState } from '@dashces/ui';
```

Mensaje para una lista, tabla o vista sin datos: ícono, título, explicación y una acción.

```tsx
<EmptyState icon={Building2} title="Ninguna empresa coincide" description="Prueba con otro filtro." action={<Button variant="secondary">Quitar filtros</Button>} />
```

## Cuándo usarlo

- Una tabla filtrada sin resultados: "Ninguna empresa coincide".
- Una lista de tareas vacía: "Sin tareas para hoy".
- Una vista nueva sin registros, con la acción para crear el primero.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Un error al cargar o guardar. | Toast tone="danger" |
| Datos que todavía se están cargando. | El estado loading del componente que carga |
| Una celda sin dato dentro de una fila. | Una raya "—" en `text-muted` |

## Props

### EmptyStateProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'title'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `title` | `string` | **obligatoria** | Qué pasa, en una frase corta ("Sin tareas para hoy", "Ninguna empresa coincide"). Obligatorio. |
| `description?` | `ReactNode` | — | Por qué está vacío o qué hacer ahora ("Prueba con otro filtro o agrega una empresa."). |
| `icon?` | `LucideIcon` | — | Ícono de `lucide-react` que ilustra el contenido que falta (decorativo). |
| `action?` | `ReactNode` | — | Acción para salir del vacío: un `Button` ("Agregar empresa") o `Button` ghost ("Quitar filtros"). |
| `size?` | `'md' \| 'compact'` | `'md'` | Tamaño. `md` para vistas y tarjetas; `compact` dentro de tablas, columnas o listas. |
| `headingLevel?` | `2 \| 3 \| 4` | `3` | Nivel del encabezado del título. |
| `ref?` | `Ref<HTMLDivElement>` | — | Referencia al elemento raíz. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Ícono | Opcional, en un círculo `surface-sunken` de 44. Decorativo. |
| Título | Encabezado (`h3` por defecto) en body-strong. |
| Descripción | Opcional, en `text-muted`. |
| Acción | Opcional: Button para salir del vacío. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `md` | Padding vertical de 40. | Vistas y tarjetas completas. |
| `compact` | Padding vertical de 24. | Dentro de tablas, columnas de Kanban o listas. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| sin filtro | Invita a crear: "Agregar empresa". |
| con filtro | Invita a cambiar el filtro: "Quitar filtros". |

## Comportamiento

**Mouse**

- Solo la acción es interactiva.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Llega a la acción. |

## Contenido

- Título breve y concreto, sin culpas: "Ninguna empresa coincide", no "Error: 0 resultados".
- La descripción sugiere el siguiente paso: "Prueba con otro filtro o agrega una empresa nueva."
- Botón con verbo: "Agregar empresa", "Quitar filtros".

## Accesibilidad

- **Rol:** Sin rol; el título es un encabezado.
- **Nombre accesible:** No aplica.
- **Teclado:** Sin paradas propias.
- **Anuncios:** Si aparece al filtrar, el cambio lo anuncia el conteo de resultados de la vista ("Mostrando 0 de 40") en una región `status`.

## Reglas de color

- **accent:** Nunca.
- **danger:** Nunca: un vacío no es un error.

## Composición

- En `RecordTable` con la prop `empty` y `size="compact"`.
- Dentro de una Card cuando la vista no tiene datos todavía.

## Sí y no

| Sí | No |
| --- | --- |
| Explicar por qué está vacío y qué hacer. | Dejar una tabla en blanco sin mensaje. |
| Una sola acción. | Tres botones que compiten. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `empty-state.padding-y / padding-y-compact / padding-x / gap` | Espaciado. |
| `empty-state.icon-*` | Círculo, color, tamaño y trazo del ícono. |
| `empty-state.title.* / description.*` | Tipografía y color. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`compuestos-emptystate--with-action`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-emptystate--with-action) | Con ícono, descripción y acción. |
| [`compuestos-emptystate--no-tasks`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-emptystate--no-tasks) | Lista de tareas vacía. |
| [`compuestos-emptystate--compact`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-emptystate--compact) | Compacto. |
| [`compuestos-emptystate--title-only`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/compuestos-emptystate--title-only) | Solo título. |

## Relacionados

- [RecordTable](RecordTable.md)
- [KanbanBoard](KanbanBoard.md)
- [Timeline](Timeline.md)
- [Button](Button.md)
