<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Sidebar

**Categoría:** estructura · **Estado:** beta

Barra lateral de navegación principal: marca, grupos de destinos con ícono y conteo, pie con el usuario; se colapsa a solo íconos.

```tsx
import { Sidebar } from '@dashces/ui';
```

Barra lateral de navegación principal: marca, grupos de destinos con ícono y pie.
Se colapsa a solo íconos. Dentro de `AppShell`, en pantallas angostas, se muestra en un menú.

```tsx
<Sidebar
  brand={{ name: 'Estudio Norte', logo: <Avatar name="Estudio Norte" /> }}
  currentId="empresas"
  sections={[{ id: 'principal', items: [
    { id: 'inicio', label: 'Inicio', icon: Home, href: '/' },
    { id: 'empresas', label: 'Empresas', icon: Building2, href: '/empresas', count: 40 },
  ] }]}
/>
```

## Cuándo usarlo

- Navegación principal de la app: Inicio, Tareas, Métricas, Empresas, Oportunidades, Ajustes.
- Dentro de `AppShell` (prop `sidebar`), que la fija a la izquierda y la lleva a un menú en pantallas angostas.

## Cuándo no usarlo

| Situación | Usa en su lugar |
| --- | --- |
| Cambiar entre vistas de una misma tarjeta (Este mes / 3 meses). | SegmentedControl |
| Filtrar una lista por estado. | FilterTabs |
| Mostrar el detalle de un registro a un lado. | Drawer |
| Más de ~10 destinos o niveles anidados. | Agrupa en secciones; la barra no tiene submenús |

## Props

### SidebarProps

Además acepta los atributos de `Omit<HTMLAttributes<HTMLElement>, 'children'>`.

| Prop | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `sections` | `SidebarSection[]` | **obligatoria** | Grupos de destinos, en orden. Obligatorio. |
| `currentId?` | `string` | — | `id` del destino de la página actual: se marca y se anuncia con `aria-current="page"`. |
| `onNavigate?` | `(item: SidebarItem, event: MouseEvent<HTMLElement>) => void` | — | Se llama al elegir un destino, con el ítem. Con `href`, el enlace navega igual. |
| `brand?` | `{ name: string; logo: ReactNode }` | — | Marca arriba: `logo` siempre visible y `name` que se oculta al colapsar. |
| `footer?` | `ReactNode \| ((state: { collapsed: boolean }) => ReactNode)` | — | Pie (usuario actual, ayuda). Puede ser una función que recibe si la barra está colapsada. |
| `label?` | `string` | `'Principal'` | Nombre accesible de la navegación. |
| `collapsed?` | `boolean` | — | Colapsada a solo íconos (controlado). |
| `defaultCollapsed?` | `boolean` | `false` | Estado inicial si no es controlado. |
| `onCollapsedChange?` | `(collapsed: boolean) => void` | — | Se llama al colapsar o expandir con el botón. |
| `collapsible?` | `boolean` | `true` | Muestra el botón para colapsar. Dentro del menú de pantallas angostas nunca se muestra. |
| `collapseLabels?` | `{ collapse: string; expand: string }` | `{ collapse: 'Colapsar menú', expand: 'Expandir menú' }` | Nombres del botón de colapsar. |
| `linkAs?` | `ElementType` | `'a'` | Componente de enlace para los ítems con `href` (el `Link` de Next.js, por ejemplo). Recibe `href`, `className`, `aria-current`, `title`, `onClick` y `children`. |
| `ref?` | `Ref<HTMLElement>` | — | Referencia al elemento raíz. |

## Anatomía

| Parte | Qué hace |
| --- | --- |
| Marca | Logo (siempre visible) y nombre (se oculta al colapsar), estilo `title`. El logo se centra en una caja del ancho de los círculos de los ítems. |
| Sección | Título opcional en `caption` gris y su lista de destinos. |
| Ítem | Ícono de 16 dentro de un círculo de 44 con fondo `surface-sunken` (como IconButton secondary) + nombre + conteo opcional. Colapsada, el ítem es solo el círculo. |
| Pie | Usuario actual (Avatar + nombre) y el botón circular de colapsar (IconButton secondary de 44). |

## Variantes

| Variante | Cómo se ve | Cuándo elegirla |
| --- | --- | --- |
| `expandida` | Ancho `size.sidebar` (248), con nombres. | Por defecto. |
| `colapsada` | Ancho `size.sidebar-collapsed` (72), solo íconos; el nombre se ve al pasar el mouse. | Vistas densas (tablas anchas, kanban) donde el espacio horizontal importa. |
| `con enlaces` | Ítems con `href` y `linkAs` (Link de Next.js). | Apps con rutas. |
| `en menú` | Dentro de AppShell en pantallas angostas: sin fondo propio ni botón de colapsar. | Automático. |

## Estados

| Estado | Cómo se ve |
| --- | --- |
| default | Ítems en `text-muted`. |
| hover | El círculo pasa a `surface-raised` y el ícono y el nombre a `text`. |
| focus | Anillo de foco visible alrededor del ítem. |
| actual | `aria-current="page"`: círculo invertido (`surface-inverse` con ícono `text-inverse`) y nombre en `text` seminegrita. Nunca accent. |
| colapsada | Nombres, títulos y conteos quedan solo para lector de pantalla. |

## Comportamiento

**Mouse**

- Clic en un ítem: llama a `onNavigate(item)` y, si tiene `href`, navega.
- El botón del pie colapsa o expande.

**Teclado**

| Teclas | Acción |
| --- | --- |
| `Tab / Shift+Tab` | Recorre los destinos y el botón de colapsar. |
| `Enter` | Elige el destino (enlace o botón). |
| `Espacio` | Elige el destino cuando es botón; colapsa o expande. |

## Contenido

- Nombres de una o dos palabras, en mayúscula inicial: "Empresas", "Oportunidades", no "Listado de empresas".
- Conteos solo si piden acción (tareas pendientes, leads nuevos); con separador de miles: "1,240".
- Títulos de sección cortos: "Ventas", "Cuenta".

## Accesibilidad

- **Rol:** `complementary` (aside) con `navigation` dentro.
- **Nombre accesible:** Navegación: `label` ("Principal"). Cada ítem: su nombre y conteo ("Empresas 40").
- **Teclado:** Orden natural de tabulación; botón de colapsar con nombre que cambia ("Colapsar menú" / "Expandir menú").
- **Anuncios:** El destino actual se anuncia como "página actual" (`aria-current`).
- Colapsada, los nombres siguen disponibles para lector de pantalla y como `title` al pasar el mouse.

## Reglas de color

- **accent:** Nunca: el destino actual se marca con el círculo invertido y el peso, no con accent.
- **danger:** Nunca. Un conteo de vencidas no va en coral aquí; el detalle vive en la vista de tareas.

## Composición

- En `AppShell` como `sidebar`.
- Logo de la marca con `Avatar` o una imagen de 34; pie con `Avatar` + nombre del usuario.
- Controlada desde el router: `currentId` = ruta actual; `onNavigate` para cerrar paneles o registrar analítica.

## Sí y no

| Sí | No |
| --- | --- |
| Marcar la página actual con `currentId`. | Pintar el ítem activo de accent. |
| Agrupar destinos en secciones con título. | Una lista larga de 15 destinos sin grupos. |
| Usar íconos de lucide con trazo del sistema. | Ítems sin ícono: colapsada no se distinguirían. |

## Tokens para temas

| Token | Qué controla |
| --- | --- |
| `sidebar.width / width-collapsed` | Anchos expandida y colapsada. |
| `sidebar.background / radius / padding / gap` | Panel. |
| `sidebar.brand.*` | Marca. |
| `sidebar.section.*` | Títulos de sección y espacio entre ítems. |
| `sidebar.item.* / item.icon-box.* / item.active.* / item.count.*` | Ítems, círculo del ícono, actual y conteo. |
| `sidebar.transition-duration / transition-easing` | Animación al colapsar. |

## Ejemplos en Storybook

| Story | Qué muestra |
| --- | --- |
| [`estructura-sidebar--default`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-sidebar--default) | Barra con marca, secciones y pie. |
| [`estructura-sidebar--navigate`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-sidebar--navigate) | Cambiar de destino con mouse y teclado. |
| [`estructura-sidebar--collapsible`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-sidebar--collapsible) | Colapsar y expandir. |
| [`estructura-sidebar--collapsed`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-sidebar--collapsed) | Colapsada desde el inicio. |
| [`estructura-sidebar--with-links`](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/?path=/story/estructura-sidebar--with-links) | Ítems con enlaces. |

## Relacionados

- [AppShell](AppShell.md)
- [PageHeader](PageHeader.md)
- [Avatar](Avatar.md)
- [Drawer](Drawer.md)
