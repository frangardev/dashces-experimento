<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# AppShell

**Categoría:** estructura · **Estado:** beta

Estructura de una vista: barra lateral fija, contenido centrado con ancho máximo y, en pantallas angostas, barra superior con menú.

```tsx
import { AppShell } from '@dashces/ui';
```

Estructura de una vista: barra lateral de navegación, contenido centrado con ancho máximo
y, en pantallas angostas, barra superior con un botón que abre la navegación en un menú.
Incluye un enlace para saltar al contenido con teclado.

```tsx
<AppShell sidebar={<Sidebar sections={…} currentId="metricas" />} brand="Estudio Norte">
  <PageHeader title="Métricas" description="Últimos 3 meses" />
  …
</AppShell>
```

## Cuándo usarlo

- La raíz de cada vista de una app de gestión: tablero de métricas, lista de empresas, tareas.
- Cuando la app tiene navegación principal persistente (`Sidebar`).

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Una pantalla sin navegación (inicio de sesión, error). | Un contenedor propio con `bg-canvas` |
| Un panel lateral de detalle. | Drawer |
| Agrupar contenido dentro de una vista. | Card |

## Props

### AppShellProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLDivElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `sidebar` | `ReactNode` | **obligatoria** | Navegación: un `Sidebar`. Fija a la izquierda desde md; en pantallas angostas, dentro de un menú. Obligatorio. |
| `children` | `ReactNode` | **obligatoria** | Contenido de la página: `PageHeader` y las filas de tarjetas. Obligatorio. |
| `brand?` | `ReactNode` | — | Marca en la barra superior de pantallas angostas (logo y nombre). |
| `menuLabel?` | `string` | `'Abrir menú'` | Nombre accesible del botón que abre el menú en pantallas angostas. |
| `menuTitle?` | `string` | `'Menú'` | Título del menú en pantallas angostas. |
| `skipLinkLabel?` | `string` | `'Saltar al contenido'` | Texto del enlace para saltar la navegación con teclado. |
| `ref?` | `Ref<HTMLDivElement>` | — | Referencia al elemento raíz. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Enlace "Saltar al contenido" | Oculto hasta recibir foco; lleva el foco al contenido. |
| Barra lateral | El `sidebar`, fijo a la izquierda desde md, con margen de 8. |
| Barra superior | Solo en pantallas angostas: botón de menú y marca. |
| Menú | Drawer desde la izquierda con la misma `Sidebar`; se cierra al navegar. |
| Contenido | `main`, centrado, ancho máximo `size.content` (1240), bloques separados por 16. |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `ancha (md en adelante)` | Barra lateral fija y contenido a la derecha. | Automático. |
| `angosta` | Barra superior y menú en panel. | Automático por debajo de md. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Fondo `canvas`, barra y contenido. |
| menú abierto | Panel modal con la navegación; el resto queda inerte. |
| foco en el salto | El enlace aparece arriba a la izquierda, en `surface-inverse`. |

## Comportamiento

**Mouse**

- Botón de menú (angosta): abre la navegación; elegir un destino la cierra.
- Clic fuera del menú lo cierra.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab (primero)` | Enfoca "Saltar al contenido"; Enter lleva el foco al contenido. |
| `Escape` | Cierra el menú y devuelve el foco al botón. |

## Contenido

- La marca de la barra superior es corta: logo y nombre ("Estudio Norte").
- El título de la vista va en `PageHeader`, no en la barra.

## Accesibilidad

- **Rol:** `main` para el contenido; `navigation` dentro de la barra; `dialog` para el menú.
- **Nombre accesible:** Botón de menú: `menuLabel` ("Abrir menú"). Menú: `menuTitle` ("Menú").
- **Teclado:** Enlace de salto como primera parada; menú modal con foco atrapado.
- **Anuncios:** El menú se anuncia como diálogo con su título.

## Reglas de color

- **accent:** Nunca en la estructura.
- **danger:** Nunca en la estructura.

## Composición

- `<AppShell sidebar={<Sidebar … />} brand={…}>` con `PageHeader` y filas de `Card` como hijos.
- Filas con rejilla: `grid gap-4 md:grid-cols-3` para tres StatCard; embudo y pastel con `lg:grid-cols-3` y el embudo en `lg:col-span-2` (2/3 + 1/3).
- El tablero completo está en Storybook, en Patrones/Tablero.

## Sí y no

| Sí | No |
| --- | --- |
| Una sola AppShell por vista, en la raíz. | Anidar AppShell dentro de una tarjeta. |
| Dejar que AppShell lleve la Sidebar al menú en móvil. | Renderizar otra navegación para móvil. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `app-shell.background` | Fondo de la página. |
| `app-shell.sidebar-inset` | Margen alrededor de la barra lateral. |
| `app-shell.content-max-width / padding-x / padding-x-wide / padding-top / padding-bottom / gap` | Contenido. |
| `app-shell.topbar.*` | Barra superior de pantallas angostas. |
| `app-shell.skip-link.*` | Enlace "Saltar al contenido". |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`estructura-appshell--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-appshell--default) | Vista con barra, encabezado y tarjetas. |
| [`estructura-appshell--mobile-menu`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-appshell--mobile-menu) | Menú en pantallas angostas. |
| [`estructura-appshell--skip-link`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-appshell--skip-link) | Saltar al contenido con teclado. |

## Relacionados

- [Sidebar](Sidebar.md)
- [PageHeader](PageHeader.md)
- [Drawer](Drawer.md)
- [Card](Card.md)
