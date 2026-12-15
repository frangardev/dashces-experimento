<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# PageHeader

**Categoría:** estructura · **Estado:** beta

Encabezado de una vista: título grande (h1), descripción del alcance de los datos y acciones de la página.

```tsx
import { PageHeader } from '@dashces/ui';
```

Encabezado de una vista: título grande, descripción y acciones de la página.

```tsx
<PageHeader
  title="Métricas"
  description="Datos de los últimos 3 meses."
  actions={<SegmentedControl aria-label="Periodo" options={…} />}
/>
```

## Cuándo usarlo

- Arriba de cada vista dentro de AppShell: "Métricas", "Empresas", "Tareas".
- Para los controles que afectan a toda la vista: periodo (SegmentedControl), "Agregar empresa".

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| El título de un widget o tarjeta. | CardHeader |
| Un dato grande con su explicación. | StatCard o el valor de CardHeader |
| El título de un panel lateral. | El `title` de Drawer |

## Props

### PageHeaderProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLElement>, 'title'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `title` | `ReactNode` | **obligatoria** | Título de la página ("Métricas", "Empresas"). Es el encabezado principal. Obligatorio. |
| `description?` | `ReactNode` | — | Texto bajo el título: el periodo o el alcance de los datos ("Últimos 3 meses · 40 empresas"). |
| `actions?` | `ReactNode` | — | Controles de la página a la derecha: `SegmentedControl` de periodo, `Button` primario. Bajan de línea si no caben. |
| `headingLevel?` | `1 \| 2` | `1` | Nivel del encabezado. Una página tiene un solo `h1`. |
| `ref?` | `Ref<HTMLElement>` | — | Referencia al elemento raíz. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Título | `headline` (32 bold en dashces-dark). Es el `h1` de la página. |
| Descripción | `label` en `text-muted`: periodo, alcance o fuente de los datos. |
| Acciones | A la derecha, alineadas abajo; bajan de línea si no caben. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `con periodo` | SegmentedControl en acciones. | Tableros que cambian de periodo. |
| `con acción principal` | Un Button primary. | Listas donde se crea un registro. |
| `solo título` | Sin descripción ni acciones. | Ajustes y vistas simples. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Título y descripción a la izquierda, acciones a la derecha. |
| título largo | El título se parte en varias líneas; las acciones bajan. |

## Comportamiento

**Mouse**

- No es interactivo; solo sus acciones.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab` | Llega a las acciones. |

## Contenido

- Título de una a tres palabras, sustantivo: "Métricas", "Empresas".
- Descripción que diga qué se ve: "Datos de los últimos 3 meses.", "40 empresas · 15 en proceso".
- Máximo una acción primaria.

## Accesibilidad

- **Rol:** `header` dentro de `main` (sin rol de banner), con un encabezado `h1`.
- **Nombre accesible:** El título es el encabezado principal de la página.
- **Teclado:** Sin paradas propias.
- **Anuncios:** Ninguno.
- Usa `headingLevel={2}` solo si la vista ya tiene otro h1.

## Reglas de color

- **accent:** Nunca.
- **danger:** Nunca.

## Composición

- Primer hijo de AppShell.
- Acciones: SegmentedControl, Button, SearchInput.

## Sí y no

| Sí | No |
| --- | --- |
| Un PageHeader por vista con un solo h1. | Repetir el título de la vista en la primera tarjeta. |
| Poner el periodo en las acciones. | Poner filtros de una sola tarjeta en el encabezado de la página. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `page-header.title.* / description.*` | Tipografía y color. |
| `page-header.gap-x / gap-y / padding-* / description.gap` | Espaciado. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`estructura-pageheader--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-pageheader--default) | Título y descripción. |
| [`estructura-pageheader--with-period`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-pageheader--with-period) | Con periodo. |
| [`estructura-pageheader--with-primary-action`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-pageheader--with-primary-action) | Con acción primaria. |
| [`estructura-pageheader--title-only`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-pageheader--title-only) | Solo título. |
| [`estructura-pageheader--long-title`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-pageheader--long-title) | Título largo. |

## Relacionados

- [AppShell](AppShell.md)
- [Sidebar](Sidebar.md)
- `CardHeader`
- [SegmentedControl](SegmentedControl.md)
