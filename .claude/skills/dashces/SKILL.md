---
name: dashces
description: Construye interfaces de gestión (dashboards, CRM, herramientas internas) con el design system ds-dashces — componentes React de @dashces/ui, tokens de @dashces/tokens y Tailwind v4. Úsala al crear o cambiar pantallas, tarjetas, tablas, formularios, gráficas o navegación en una app que importa @dashces/ui, o al crear un tema nuevo.
---

<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# ds-dashces

Design system para interfaces de gestión. Las pantallas se arman con componentes de `@dashces/ui` y clases de Tailwind que salen de los tokens. Nunca se escriben colores, medidas ni fuentes a mano: la apariencia completa cambia con el tema (`data-theme`).

## Instalación

```sh
npm install @dashces/ui @dashces/tokens lucide-react
npm install -D @dashces/eslint-plugin
```

```css
/* app/globals.css (Next.js + Tailwind v4) */
@import "tailwindcss";
@import "@dashces/tokens/theme.css";
@source "../node_modules/@dashces/ui";
```

```html
<html lang="es-MX" data-theme="dashces-dark">
```

La app carga la fuente del tema (`dashces-dark`: Inter Tight, `dashces-light`: IBM Plex Sans) con `next/font` o `@font-face`, con el mismo nombre de familia. Sin `data-theme`, se aplica `dashces-dark`.

```js
// eslint.config.js
import dashces from '@dashces/eslint-plugin';
export default [dashces.configs.recommended];
```

Storybook público, con cada componente, sus stories y su documentación: https://main--6b1d6a55b8c116bd1e6df473.chromatic.com

## Reglas

- **`accent` es escaso.** Solo para lo más importante y puntual de una vista: la barra de progreso, el insight clave de una gráfica, una señal de compra. Máximo un uso por widget. Nunca decorativo, nunca en estados normales ni en botones.
- **`danger` solo marca lo vencido o negativo**: tareas vencidas, montos negativos. Nunca para decorar ni para acciones destructivas por defecto.
- **Todo lo demás es escala de grises.** La jerarquía se hace con tamaño, peso y contraste (`text`, `text-muted`, `text-faint`), no con color.
- **Las gráficas distinguen categorías con texturas, no con colores** (líneas, cuadrícula, puntos), y deben verse claramente. Máximo 7 categorías.
- **Solo tokens.** Nada de hex, `rgb()`, px sueltos, nombres de fuente, valores arbitrarios de Tailwind (`p-[13px]`) ni colores de la paleta de Tailwind (`bg-gray-800`): no existen en el tema.
- **Componentes antes que elementos sueltos.** `Button` en vez de `<button>`, `RecordTable` en vez de `<table>`, `Input`/`Select`/`Textarea` en vez de controles nativos.

## Cómo construir una vista

- `AppShell` en la raíz, con `Sidebar` (navegación) y `PageHeader` (título h1, descripción y acciones de la vista: periodo, acción primaria).
- Filas de `Card` con rejilla: `grid gap-4 md:grid-cols-3` para `StatCard`; gráfica principal en `lg:col-span-2` junto a una secundaria.
- Cada tarjeta: `CardHeader` (título, valor grande, subtítulo, acciones) + contenido + `CardFooter` (nota y acción secundaria).
- Listas de registros con `RecordTable` (+ `SearchInput`, `FilterTabs`, `Button`); tareas con `TaskGroup` + `TaskRow`; detalle en `Drawer`.
- Revisa la referencia del componente antes de usarlo: dice cuándo no usarlo y qué usar en su lugar.
- Corre ESLint con la configuración recomendada: detecta valores sueltos y elementos que deberían ser componentes.

## Componentes

| Componente | Qué es | Referencia |
| --- | --- | --- |
| `AppShell` | Estructura de una vista: barra lateral fija, contenido centrado con ancho máximo y, en pantallas angostas, barra superior con menú. | [AppShell.md](references/components/AppShell.md) |
| `PageHeader` | Encabezado de una vista: título grande (h1), descripción del alcance de los datos y acciones de la página. | [PageHeader.md](references/components/PageHeader.md) |
| `Sidebar` | Barra lateral de navegación principal: marca, grupos de destinos con ícono y conteo, pie con el usuario; se colapsa a solo íconos. | [Sidebar.md](references/components/Sidebar.md) |
| `Avatar` | Círculo con las iniciales de una persona o empresa, para reconocerla de un vistazo en listas y tablas. | [Avatar.md](references/components/Avatar.md) |
| `Button` | Botón con texto que dispara una acción en la vista actual: guardar, agregar una tarea, enviar una propuesta. | [Button.md](references/components/Button.md) |
| `Checkbox` | Casilla cuadrada para seleccionar filas de una tabla o activar una opción de un formulario. | [Checkbox.md](references/components/Checkbox.md) |
| `FilterTabs` | Pestañas de filtro con conteo para listas y tablas: "Todas 48", "En proceso 12", "Clientes 9". | [FilterTabs.md](references/components/FilterTabs.md) |
| `IconButton` | Botón circular solo con ícono para acciones compactas: el "+" de un widget, llamar, abrir un documento o un registro desde una fila. | [IconButton.md](references/components/IconButton.md) |
| `Input` | Campo de texto de una línea con etiqueta, ayuda y error, para capturar datos de una empresa, contacto u oportunidad. | [Input.md](references/components/Input.md) |
| `ProgressBar` | Barra de avance con relleno accent y texto opcional: "1 de 6 hechas". | [ProgressBar.md](references/components/ProgressBar.md) |
| `SearchInput` | Buscador en forma de pill con lupa y botón para limpiar, para filtrar listas y tablas mientras se escribe. | [SearchInput.md](references/components/SearchInput.md) |
| `SegmentedControl` | Elige una opción entre 2 y 5 excluyentes, siempre visibles: el periodo de una gráfica o la vista de una lista. | [SegmentedControl.md](references/components/SegmentedControl.md) |
| `Select` | Lista desplegable nativa para elegir una opción entre muchas: etapa de venta, responsable, origen del contacto. | [Select.md](references/components/Select.md) |
| `SignalBadge` | Badge en accent que señala una intención de compra: la oportunidad más caliente de una lista. | [SignalBadge.md](references/components/SignalBadge.md) |
| `StatusLabel` | Punto + texto para el estado comercial de una empresa: sin contacto, con contacto, en proceso, cliente o descartada. | [StatusLabel.md](references/components/StatusLabel.md) |
| `TaskCheck` | Check circular para completar una tarea; distingue pendiente, vencida y completada. | [TaskCheck.md](references/components/TaskCheck.md) |
| `Textarea` | Campo de varias líneas para notas de una llamada, descripción de una oportunidad o comentarios. | [Textarea.md](references/components/Textarea.md) |
| `Card` | Contenedor de un widget del tablero (`Card`), con encabezado opcional (`CardHeader`: etiqueta o título, valor grande, subtítulo y acciones) y pie (`CardFooter`: nota y enlace). Incluye `CardHeader`, `CardFooter`. | [Card.md](references/components/Card.md) |
| `Drawer` | Panel lateral modal para ver o editar un registro sin salir de la vista: detalle de una empresa, formulario de oportunidad. | [Drawer.md](references/components/Drawer.md) |
| `EmptyState` | Mensaje para una lista, tabla o vista sin datos: dice qué pasa, por qué y qué hacer. | [EmptyState.md](references/components/EmptyState.md) |
| `HeroPanel` | Bloque destacado `surface-raised` dentro de una tarjeta que resume el estado del widget en una frase grande. | [HeroPanel.md](references/components/HeroPanel.md) |
| `KanbanBoard` | Tablero de oportunidades por etapa (`KanbanBoard`) con tarjetas de oportunidad (`DealCard`) que se mueven arrastrando o con Alt + flechas. Incluye `KanbanBoard`. | [KanbanBoard.md](references/components/KanbanBoard.md) |
| `RecordTable` | Tabla de registros (empresas, contactos, oportunidades) con columnas configurables, selección de filas, acción por fila, estado vacío y scroll horizontal propio. | [RecordTable.md](references/components/RecordTable.md) |
| `StageStepper` | Muestra en qué etapa de venta va una oportunidad: un segmento por etapa, con la actual resaltada. | [StageStepper.md](references/components/StageStepper.md) |
| `StatCard` | Tarjeta de un indicador (KPI): etiqueta, valor grande, subtítulo y tendencia respecto al periodo anterior. | [StatCard.md](references/components/StatCard.md) |
| `TaskRow` | Fila de tarea (`TaskRow`: check, título, metadatos, fecha y acción) agrupada por día o estado con `TaskGroup` (Vencidas, Hoy, Lunes 18), como en el widget de próximos pasos. Incluye `TaskGroup`. | [TaskRow.md](references/components/TaskRow.md) |
| `Timeline` | Historial de actividad de un registro: llamadas, correos, propuestas y cambios de etapa, del más reciente al más antiguo. | [Timeline.md](references/components/Timeline.md) |
| `Toast` | Aviso breve y temporal del resultado de una acción ("Tarea completada"), con acción opcional ("Deshacer"). Se muestra con `useToast()` dentro de `ToastProvider`. Incluye `ToastProvider`. | [Toast.md](references/components/Toast.md) |
| `FunnelChart` | Embudo de etapas de venta: cada etapa con su textura, su cantidad, su conversión desde la anterior en una pill y su nombre; la mayor caída se marca con accent. | [FunnelChart.md](references/components/FunnelChart.md) |
| `PieChart` | Gráfica de pastel con una textura por categoría, acompañada de `ChartLegend`: una tabla que repite la textura, nombra cada categoría y da sus valores. Incluye `ChartLegend`. | [PieChart.md](references/components/PieChart.md) |
| `TextureDefs` | Texturas de gráficas generadas desde los tokens: `TextureDefs` define los `<pattern>` SVG y `TextureSwatch` muestra una textura suelta (leyendas, fundamentos). Incluye `TextureSwatch`. | [TextureDefs.md](references/components/TextureDefs.md) |

## Clases más usadas

- Fondos: `bg-canvas` `bg-surface` `bg-surface-raised` `bg-surface-sunken` `bg-surface-inverse`
- Texto: `text-text` `text-text-muted` `text-text-faint` `text-text-inverse` `text-danger` `text-accent` (accent y danger con sus reglas)
- Tipografía: `text-display` `text-headline` `text-title` `text-body` `text-label` `text-label-strong` `text-label-sm` `text-label-sm-strong` `text-caption` `text-micro` `text-body-strong`
- Radios: `rounded-none` `rounded-checkbox` `rounded-row` `rounded-panel` `rounded-card` `rounded-pill` `rounded-swatch` `rounded-control`
- Espaciado: `gap-0` `gap-1` `gap-2` `gap-3` `gap-4` `gap-5` `gap-6` `gap-8` `gap-10` `gap-12` `gap-1-5` `gap-2-5` `gap-3-5` `gap-4-5` (y `p-*`, `m-*`)

## Más referencias

- [Tokens y clases](references/tokens.md): todos los tokens semánticos con valor por tema, clase y uso.
- [Patrones](references/patterns.md): código completo de un tablero, una tabla con filtros y el widget de próximos pasos.
- [Crear un tema](references/theming.md): cambiar marca, colores, tipografía y formas solo con tokens.
- [Reglas de lint](references/lint.md): qué revisa `@dashces/eslint-plugin`.
- DESIGN.md (`ai/DESIGN.md` en el repositorio del sistema): el mismo sistema en el formato abierto DESIGN.md.
