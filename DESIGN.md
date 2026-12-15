---
version: "alpha"
name: "ds-dashces"
description: "Design system para interfaces de gestión (dashboards, CRM, herramientas internas). Escala de grises con un acento escaso, jerarquía por tamaño y peso, gráficas con texturas. Componentes React (@dashces/ui) y tokens con Tailwind v4 (@dashces/tokens)."
colors:
  primary: "{colors.dashces-dark.surface-inverse}"
  dashces-dark:
    canvas: "#262626"
    surface: "#111111"
    surface-raised: "#262626"
    surface-sunken: "#1c1c1c"
    surface-hover: "#161616"
    surface-inverse: "#f5f5f5"
    border: "#1f1f1f"
    border-strong: "#4a4a4a"
    text: "#f5f5f5"
    text-muted: "#8c8c8c"
    text-faint: "#6e6e6e"
    text-inverse: "#111111"
    accent: "#f5b24a"
    danger: "#ff8271"
    surface-inverse-hover: "#ffffff"
    transparent: "rgb(0 0 0 / 0)"
    focus-ring: "#f5f5f5"
    shadow: "rgb(0 0 0 / 0.5)"
    chart-1-ink: "#d6d6d6"
    chart-1-base: "#2a2a2a"
    chart-2-ink: "#bdbdbd"
    chart-2-base: "#262626"
    chart-3-ink: "#a6a6a6"
    chart-3-base: "#232323"
    chart-4-ink: "#929292"
    chart-4-base: "#212121"
    chart-5-ink: "#808080"
    chart-5-base: "#1f1f1f"
    chart-6-ink: "#707070"
    chart-6-base: "#1e1e1e"
    chart-7-ink: "#666666"
    chart-7-base: "#1c1c1c"
    ring: "#3a3a3a"
    accent-border: "rgb(245 178 74 / 0.4)"
    scrim: "rgb(0 0 0 / 0.5)"
  dashces-light:
    canvas: "#f2f1ee"
    surface: "#ffffff"
    surface-raised: "#f2f1ee"
    surface-sunken: "#f7f6f3"
    surface-hover: "#fafaf8"
    surface-inverse: "#161616"
    border: "#e7e5e0"
    border-strong: "#8a867e"
    text: "#161616"
    text-muted: "#545454"
    text-faint: "#6b6b6b"
    text-inverse: "#ffffff"
    accent: "#2f5bea"
    danger: "#c8372d"
    surface-inverse-hover: "#2b2926"
    transparent: "rgb(0 0 0 / 0)"
    focus-ring: "#161616"
    shadow: "rgb(0 0 0 / 0.15)"
    chart-1-ink: "#8a867e"
    chart-1-base: "#eeede9"
    chart-2-ink: "#77736b"
    chart-2-base: "#e6e4df"
    chart-3-ink: "#67635c"
    chart-3-base: "#dedbd5"
    chart-4-ink: "#57534d"
    chart-4-base: "#d3d0c9"
    chart-5-ink: "#47443f"
    chart-5-base: "#c7c3bb"
    chart-6-ink: "#3a3733"
    chart-6-base: "#bab6ad"
    chart-7-ink: "#2b2926"
    chart-7-base: "#ada99f"
    ring: "#d6d3cc"
    accent-border: "rgb(47 91 234 / 0.4)"
    scrim: "rgb(0 0 0 / 0.4)"
typography:
  dashces-dark:
    display:
      fontFamily: "Inter Tight"
      fontSize: "44px"
      fontWeight: 700
      lineHeight: 1.09
      letterSpacing: "-1.32px"
    headline:
      fontFamily: "Inter Tight"
      fontSize: "32px"
      fontWeight: 700
      lineHeight: 1.125
      letterSpacing: "-0.96px"
    title:
      fontFamily: "Inter Tight"
      fontSize: "20px"
      fontWeight: 600
      lineHeight: 1.2
      letterSpacing: "-0.4px"
    body:
      fontFamily: "Inter Tight"
      fontSize: "15px"
      fontWeight: 500
      lineHeight: 1.333
      letterSpacing: "0px"
    label:
      fontFamily: "Inter Tight"
      fontSize: "14px"
      fontWeight: 500
      lineHeight: 1.286
      letterSpacing: "0px"
    label-strong:
      fontFamily: "Inter Tight"
      fontSize: "14px"
      fontWeight: 600
      lineHeight: 1.286
      letterSpacing: "0px"
    label-sm:
      fontFamily: "Inter Tight"
      fontSize: "13px"
      fontWeight: 500
      lineHeight: 1.385
      letterSpacing: "0px"
    label-sm-strong:
      fontFamily: "Inter Tight"
      fontSize: "13px"
      fontWeight: 600
      lineHeight: 1.385
      letterSpacing: "0px"
    caption:
      fontFamily: "Inter Tight"
      fontSize: "13px"
      fontWeight: 400
      lineHeight: 1.385
      letterSpacing: "0px"
    micro:
      fontFamily: "Inter Tight"
      fontSize: "12px"
      fontWeight: 600
      lineHeight: 1.333
      letterSpacing: "0px"
    body-strong:
      fontFamily: "Inter Tight"
      fontSize: "15px"
      fontWeight: 600
      lineHeight: 1.333
      letterSpacing: "0px"
  dashces-light:
    display:
      fontFamily: "IBM Plex Sans"
      fontSize: "44px"
      fontWeight: 700
      lineHeight: 1.09
      letterSpacing: "-1.32px"
    headline:
      fontFamily: "IBM Plex Sans"
      fontSize: "32px"
      fontWeight: 700
      lineHeight: 1.125
      letterSpacing: "-0.96px"
    title:
      fontFamily: "IBM Plex Sans"
      fontSize: "20px"
      fontWeight: 600
      lineHeight: 1.2
      letterSpacing: "-0.4px"
    body:
      fontFamily: "IBM Plex Sans"
      fontSize: "15px"
      fontWeight: 500
      lineHeight: 1.333
      letterSpacing: "0px"
    label:
      fontFamily: "IBM Plex Sans"
      fontSize: "14px"
      fontWeight: 500
      lineHeight: 1.286
      letterSpacing: "0px"
    label-strong:
      fontFamily: "IBM Plex Sans"
      fontSize: "14px"
      fontWeight: 600
      lineHeight: 1.286
      letterSpacing: "0px"
    label-sm:
      fontFamily: "IBM Plex Sans"
      fontSize: "13px"
      fontWeight: 500
      lineHeight: 1.385
      letterSpacing: "0px"
    label-sm-strong:
      fontFamily: "IBM Plex Sans"
      fontSize: "13px"
      fontWeight: 600
      lineHeight: 1.385
      letterSpacing: "0px"
    caption:
      fontFamily: "IBM Plex Sans"
      fontSize: "13px"
      fontWeight: 400
      lineHeight: 1.385
      letterSpacing: "0px"
    micro:
      fontFamily: "IBM Plex Sans"
      fontSize: "12px"
      fontWeight: 600
      lineHeight: 1.333
      letterSpacing: "0px"
    body-strong:
      fontFamily: "IBM Plex Sans"
      fontSize: "15px"
      fontWeight: 600
      lineHeight: 1.333
      letterSpacing: "0px"
rounded:
  dashces-dark:
    none: "0px"
    checkbox: "4px"
    row: "16px"
    panel: "22px"
    card: "28px"
    pill: "999px"
    swatch: "3px"
    control: "999px"
  dashces-light:
    none: "0px"
    checkbox: "3px"
    row: "8px"
    panel: "8px"
    card: "12px"
    pill: "999px"
    swatch: "2px"
    control: "8px"
spacing:
  "0": "0px"
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "1-5": "6px"
  "2-5": "10px"
  "3-5": "14px"
  "4-5": "18px"
  card-padding: "8px"
  control-padding-x: "18px"
  control-padding-x-sm: "16px"
  panel-padding: "22px"
  size:
    control: "44px"
    control-sm: "36px"
    icon-circle: "38px"
    check: "22px"
    widget: "480px"
    icon: "16px"
    icon-sm: "14px"
    checkbox: "20px"
    avatar: "34px"
    dot: "8px"
    dot-sm: "6px"
    badge: "26px"
    track: "6px"
    column: "288px"
    chip: "24px"
    pie: "200px"
    chart-height: "300px"
    chart-min-width: "680px"
    sidebar: "248px"
    sidebar-collapsed: "72px"
    content: "1240px"
motion:
  state-change:
    duration: "120ms"
    delay: "0ms"
    timingFunction: "cubic-bezier(0.2, 0, 0, 1)"
  element-enter:
    duration: "200ms"
    delay: "0ms"
    timingFunction: "cubic-bezier(0.2, 0, 0, 1)"
  surface-enter:
    duration: "320ms"
    delay: "0ms"
    timingFunction: "cubic-bezier(0.3, 0, 0, 1)"
  spin:
    duration: "1000ms"
    delay: "0ms"
    timingFunction: "linear"
components:
  app-shell:
    backgroundColor: "{colors.dashces-dark.canvas}"
    padding: "{spacing.4}"
  app-shell-topbar:
    height: "{spacing.size.control}"
    padding: "{spacing.2}"
    typography: "{typography.dashces-dark.body-strong}"
  app-shell-skip-link:
    backgroundColor: "{colors.dashces-dark.surface-inverse}"
    textColor: "{colors.dashces-dark.text-inverse}"
    rounded: "{rounded.dashces-dark.control}"
    padding: "{spacing.control-padding-x}"
    height: "{spacing.size.control}"
    typography: "{typography.dashces-dark.label-strong}"
  avatar-md:
    size: "{spacing.size.avatar}"
  avatar-lg:
    size: "{spacing.size.control}"
  avatar:
    rounded: "{rounded.dashces-dark.pill}"
    backgroundColor: "{colors.dashces-dark.surface-sunken}"
    textColor: "{colors.dashces-dark.text-muted}"
    typography: "{typography.dashces-dark.micro}"
  button-md:
    height: "{spacing.size.control}"
    padding: "{spacing.control-padding-x}"
  button-sm:
    height: "{spacing.size.control-sm}"
    padding: "{spacing.control-padding-x-sm}"
  button:
    rounded: "{rounded.dashces-dark.control}"
    typography: "{typography.dashces-dark.label-strong}"
  button-primary:
    backgroundColor: "{colors.dashces-dark.surface-inverse}"
    textColor: "{colors.dashces-dark.text-inverse}"
  button-secondary:
    backgroundColor: "{colors.dashces-dark.surface-sunken}"
    textColor: "{colors.dashces-dark.text}"
  button-ghost:
    backgroundColor: "{colors.dashces-dark.transparent}"
    textColor: "{colors.dashces-dark.text}"
  card:
    backgroundColor: "{colors.dashces-dark.surface}"
    rounded: "{rounded.dashces-dark.card}"
  card-header-label:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  card-header-title:
    typography: "{typography.dashces-dark.title}"
    textColor: "{colors.dashces-dark.text}"
  card-header-meta:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  card-header-value:
    typography: "{typography.dashces-dark.display}"
    textColor: "{colors.dashces-dark.text}"
  card-header-subtitle:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  card-footer:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  chart-legend-header:
    typography: "{typography.dashces-dark.label-sm}"
    textColor: "{colors.dashces-dark.text-muted}"
  chart-legend-cell:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text}"
  chart-legend-highlight:
    textColor: "{colors.dashces-dark.accent}"
    typography: "{typography.dashces-dark.label-sm-strong}"
  checkbox:
    size: "{spacing.size.checkbox}"
    rounded: "{rounded.dashces-dark.checkbox}"
    backgroundColor: "{colors.dashces-dark.transparent}"
  checkbox-label:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text}"
  drawer:
    width: "{spacing.size.widget}"
    backgroundColor: "{colors.dashces-dark.surface}"
    rounded: "{rounded.dashces-dark.card}"
    padding: "{spacing.card-padding}"
  drawer-title:
    typography: "{typography.dashces-dark.title}"
    textColor: "{colors.dashces-dark.text}"
  drawer-description:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  empty-state:
    padding: "{spacing.5}"
  empty-state-title:
    typography: "{typography.dashces-dark.body-strong}"
    textColor: "{colors.dashces-dark.text}"
  empty-state-description:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  field:
    height: "{spacing.size.control}"
    padding: "{spacing.4}"
    rounded: "{rounded.dashces-dark.control}"
    backgroundColor: "{colors.dashces-dark.surface-sunken}"
    textColor: "{colors.dashces-dark.text}"
    typography: "{typography.dashces-dark.label}"
  field-label:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  field-hint:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  field-error:
    textColor: "{colors.dashces-dark.danger}"
  filter-tabs-tab:
    height: "{spacing.size.control-sm}"
    padding: "{spacing.3-5}"
    rounded: "{rounded.dashces-dark.control}"
    backgroundColor: "{colors.dashces-dark.transparent}"
    textColor: "{colors.dashces-dark.text-muted}"
    typography: "{typography.dashces-dark.label-sm}"
  filter-tabs-active:
    backgroundColor: "{colors.dashces-dark.surface-raised}"
    textColor: "{colors.dashces-dark.text}"
  funnel-chart-value:
    typography: "{typography.dashces-dark.title}"
    textColor: "{colors.dashces-dark.text}"
  funnel-chart-label:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  funnel-chart-pill:
    height: "{spacing.size.chip}"
    padding: "{spacing.2}"
    rounded: "{rounded.dashces-dark.pill}"
    typography: "{typography.dashces-dark.micro}"
    backgroundColor: "{colors.dashces-dark.surface-inverse}"
    textColor: "{colors.dashces-dark.text-inverse}"
  funnel-chart-pill-highlight:
    backgroundColor: "{colors.dashces-dark.accent}"
    textColor: "{colors.dashces-dark.text-inverse}"
  hero-panel:
    backgroundColor: "{colors.dashces-dark.surface-raised}"
    rounded: "{rounded.dashces-dark.panel}"
    padding: "{spacing.panel-padding}"
  hero-panel-label:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  hero-panel-headline:
    typography: "{typography.dashces-dark.headline}"
    textColor: "{colors.dashces-dark.text}"
  icon-button-sm:
    size: "{spacing.size.control-sm}"
  icon-button-md:
    size: "{spacing.size.icon-circle}"
  icon-button-lg:
    size: "{spacing.size.control}"
  icon-button:
    rounded: "{rounded.dashces-dark.control}"
  icon-button-primary:
    backgroundColor: "{colors.dashces-dark.surface-inverse}"
  icon-button-secondary:
    backgroundColor: "{colors.dashces-dark.surface-sunken}"
  icon-button-ghost:
    backgroundColor: "{colors.dashces-dark.transparent}"
  kanban-board-header-title:
    typography: "{typography.dashces-dark.label-strong}"
    textColor: "{colors.dashces-dark.text}"
  kanban-board-header-meta:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  kanban-board-empty:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  deal-card:
    backgroundColor: "{colors.dashces-dark.surface-raised}"
    rounded: "{rounded.dashces-dark.row}"
    padding: "{spacing.3-5}"
  deal-card-title:
    typography: "{typography.dashces-dark.body-strong}"
    textColor: "{colors.dashces-dark.text}"
  deal-card-company:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  deal-card-amount:
    typography: "{typography.dashces-dark.label-strong}"
    textColor: "{colors.dashces-dark.text}"
  deal-card-due:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  page-header:
    padding: "{spacing.1-5}"
  page-header-title:
    typography: "{typography.dashces-dark.headline}"
    textColor: "{colors.dashces-dark.text}"
  page-header-description:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  pie-chart:
    size: "{spacing.size.pie}"
    padding: "{spacing.5}"
  progress-bar:
    height: "{spacing.size.track}"
    rounded: "{rounded.dashces-dark.pill}"
  progress-bar-label:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  record-table-header:
    typography: "{typography.dashces-dark.label-sm}"
    textColor: "{colors.dashces-dark.text-muted}"
  record-table-cell:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text}"
  segmented-control:
    backgroundColor: "{colors.dashces-dark.surface}"
    padding: "{spacing.1}"
    rounded: "{rounded.dashces-dark.control}"
  segmented-control-item:
    height: "{spacing.size.control-sm}"
    padding: "{spacing.4}"
    textColor: "{colors.dashces-dark.text-muted}"
    typography: "{typography.dashces-dark.label-sm}"
  segmented-control-active:
    backgroundColor: "{colors.dashces-dark.surface-raised}"
    textColor: "{colors.dashces-dark.text}"
    typography: "{typography.dashces-dark.label-sm-strong}"
  sidebar:
    width: "{spacing.size.sidebar}"
    backgroundColor: "{colors.dashces-dark.surface}"
    rounded: "{rounded.dashces-dark.card}"
    padding: "{spacing.3}"
  sidebar-brand:
    height: "{spacing.size.control}"
    padding: "{spacing.0}"
    typography: "{typography.dashces-dark.title}"
    textColor: "{colors.dashces-dark.text}"
  sidebar-section-label:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
    padding: "{spacing.1}"
  sidebar-item:
    height: "{spacing.size.control}"
    rounded: "{rounded.dashces-dark.pill}"
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text-muted}"
  sidebar-item-count:
    typography: "{typography.dashces-dark.micro}"
    textColor: "{colors.dashces-dark.text-muted}"
  sidebar-item-active:
    textColor: "{colors.dashces-dark.text}"
    typography: "{typography.dashces-dark.label-strong}"
  sidebar-item-icon-box:
    size: "{spacing.size.control}"
    rounded: "{rounded.dashces-dark.pill}"
    backgroundColor: "{colors.dashces-dark.surface-sunken}"
  signal-badge:
    height: "{spacing.size.badge}"
    padding: "{spacing.2-5}"
    rounded: "{rounded.dashces-dark.pill}"
    textColor: "{colors.dashces-dark.accent}"
    typography: "{typography.dashces-dark.micro}"
  stage-stepper-label:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  stat-card-trend:
    typography: "{typography.dashces-dark.label}"
  status-label:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text}"
  task-check:
    size: "{spacing.size.check}"
    rounded: "{rounded.dashces-dark.pill}"
    backgroundColor: "{colors.dashces-dark.transparent}"
  task-row:
    padding: "{spacing.3-5}"
    rounded: "{rounded.dashces-dark.row}"
  task-row-title:
    typography: "{typography.dashces-dark.body-strong}"
    textColor: "{colors.dashces-dark.text}"
  task-row-meta:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  task-row-due:
    typography: "{typography.dashces-dark.label-sm-strong}"
    textColor: "{colors.dashces-dark.text-muted}"
  task-group:
    padding: "{spacing.3-5}"
  task-group-label:
    typography: "{typography.dashces-dark.label-sm-strong}"
    textColor: "{colors.dashces-dark.text-muted}"
  task-group-marker:
    size: "{spacing.size.dot-sm}"
  texture-swatch:
    size: "{spacing.size.icon-sm}"
    rounded: "{rounded.dashces-dark.swatch}"
  timeline-title:
    typography: "{typography.dashces-dark.label}"
    textColor: "{colors.dashces-dark.text}"
  timeline-description:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  timeline-time:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text-muted}"
  toast:
    backgroundColor: "{colors.dashces-dark.surface}"
    rounded: "{rounded.dashces-dark.row}"
    padding: "{spacing.3-5}"
  toast-title:
    typography: "{typography.dashces-dark.label-strong}"
    textColor: "{colors.dashces-dark.text}"
  toast-description:
    typography: "{typography.dashces-dark.caption}"
    textColor: "{colors.dashces-dark.text}"
---

<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# ds-dashces

## Overview

Sistema para interfaces de gestión: tableros de métricas, CRM, listas de empresas y tareas, herramientas internas. Se siente sobrio, denso y preciso: tarjetas grandes sobre un fondo neutro, números protagonistas y un solo acento para lo que importa ahora.

Los temas se aplican con `data-theme` en la raíz y cambian toda la apariencia (colores, tipografía, formas, espaciado, texturas) sin tocar componentes. Temas disponibles: `dashces-dark`, `dashces-light` (por defecto `dashces-dark`). Los valores de los tokens están en el front matter, agrupados por tema cuando cambian entre temas.

Reglas que valen en cualquier tema:

- **`accent` es escaso.** Solo para lo más importante y puntual de una vista: la barra de progreso, el insight clave de una gráfica, una señal de compra. Máximo un uso por widget. Nunca decorativo, nunca en estados normales ni en botones.
- **`danger` solo marca lo vencido o negativo**: tareas vencidas, montos negativos. Nunca para decorar ni para acciones destructivas por defecto.
- **Todo lo demás es escala de grises.** La jerarquía se hace con tamaño, peso y contraste (`text`, `text-muted`, `text-faint`), no con color.
- **Las gráficas distinguen categorías con texturas, no con colores** (líneas, cuadrícula, puntos), y deben verse claramente. Máximo 7 categorías.
- **Solo tokens.** Nada de hex, `rgb()`, px sueltos, nombres de fuente, valores arbitrarios de Tailwind (`p-[13px]`) ni colores de la paleta de Tailwind (`bg-gray-800`): no existen en el tema.
- **Componentes antes que elementos sueltos.** `Button` en vez de `<button>`, `RecordTable` en vez de `<table>`, `Input`/`Select`/`Textarea` en vez de controles nativos.

Instalación y uso en una app:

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

La guía completa para construir pantallas con el sistema es la skill `@skills/dashces/SKILL.md`.

## Colors

Escala de grises por función, un acento y un color de peligro. El nombre de cada token describe su función, nunca su apariencia. `primary` es la tinta de las acciones principales (`surface-inverse`): el botón primario no usa el acento.

| Token | Valor (dashces-dark / dashces-light) | Clases | Uso |
| --- | --- | --- | --- |
| `canvas` | `#262626` / `#f2f1ee` | `bg-canvas` `text-canvas` `border-canvas` | Fondo de la página. |
| `surface` | `#111111` / `#ffffff` | `bg-surface` `text-surface` `border-surface` | Tarjetas y widgets. |
| `surface-raised` | `#262626` / `#f2f1ee` | `bg-surface-raised` `text-surface-raised` `border-surface-raised` | Bloque destacado dentro de una tarjeta: hero, pestaña o segmento activo. |
| `surface-sunken` | `#1c1c1c` / `#f7f6f3` | `bg-surface-sunken` `text-surface-sunken` `border-surface-sunken` | Círculos de íconos, campos de búsqueda, chips. |
| `surface-hover` | `#161616` / `#fafaf8` | `bg-surface-hover` `text-surface-hover` `border-surface-hover` | Fila o elemento bajo el cursor. |
| `surface-inverse` | `#f5f5f5` / `#161616` | `bg-surface-inverse` `text-surface-inverse` `border-surface-inverse` | Botón primario, pills de valor, check completado. |
| `border` | `#1f1f1f` / `#e7e5e0` | `bg-border` `text-border` `border-border` | Divisores dentro de tarjetas. |
| `border-strong` | `#4a4a4a` / `#8a867e` | `bg-border-strong` `text-border-strong` `border-border-strong` | Bordes de controles: checks, inputs. |
| `text` | `#f5f5f5` / `#161616` | `bg-text` `text-text` `border-text` | Texto principal. |
| `text-muted` | `#8c8c8c` / `#545454` | `bg-text-muted` `text-text-muted` `border-text-muted` | Texto secundario, metadatos, etiquetas. |
| `text-faint` | `#6e6e6e` / `#6b6b6b` | `bg-text-faint` `text-text-faint` `border-text-faint` | Texto deshabilitado, completado o sin dato. |
| `text-inverse` | `#111111` / `#ffffff` | `bg-text-inverse` `text-text-inverse` `border-text-inverse` | Texto sobre surface-inverse o sobre accent. |
| `accent` | `#f5b24a` / `#2f5bea` | `bg-accent` `text-accent` `border-accent` | Ámbar. SOLO para lo más importante y puntual de una vista: el progreso, el insight clave de una gráfica, una señal de compra. Máximo un uso por widget. Nunca decorativo, nunca para estados normales. |
| `danger` | `#ff8271` / `#c8372d` | `bg-danger` `text-danger` `border-danger` | Coral. SOLO para estados vencidos o negativos (tarea vencida, seguimiento atrasado). |
| `surface-inverse-hover` | `#ffffff` / `#2b2926` | `bg-surface-inverse-hover` `text-surface-inverse-hover` `border-surface-inverse-hover` | Hover de elementos sobre surface-inverse (botón primario). |
| `transparent` | `rgb(0 0 0 / 0)` / `rgb(0 0 0 / 0)` | `bg-transparent` `text-transparent` `border-transparent` | Sin relleno (botón ghost). |
| `focus-ring` | `#f5f5f5` / `#161616` | `bg-focus-ring` `text-focus-ring` `border-focus-ring` | Anillo de foco visible. Nunca accent. |
| `shadow` | `rgb(0 0 0 / 0.5)` / `rgb(0 0 0 / 0.15)` | `bg-shadow` `text-shadow` `border-shadow` | Color de sombra de capas flotantes. |
| `ring` | `#3a3a3a` / `#d6d3cc` | `bg-ring` `text-ring` `border-ring` | Halo alrededor de marcadores destacados (estado cliente). |
| `accent-border` | `rgb(245 178 74 / 0.4)` / `rgb(47 91 234 / 0.4)` | `bg-accent-border` `text-accent-border` `border-accent-border` | Borde de elementos accent (SignalBadge). Mismas reglas que accent. |
| `scrim` | `rgb(0 0 0 / 0.5)` / `rgb(0 0 0 / 0.4)` | `bg-scrim` `text-scrim` `border-scrim` | Velo detrás de capas modales (Drawer). |

Las gráficas usan pares tinta/base por categoría (`chart-1-ink` … `chart-7-ink`, `chart-N-base`), en grises de claro a oscuro, y la forma de la textura sale de `texture.N.*` (líneas, cuadrícula o puntos, con separación, grosor y ángulo). No se pintan a mano: `TextureDefs`, `FunnelChart` y `PieChart` las arman desde los tokens.

## Typography

Una sola familia por tema (`dashces-dark`: Inter Tight, `dashces-light`: IBM Plex Sans). La jerarquía sale de tamaño y peso. Cada estilo es una clase `text-<estilo>` que fija tamaño, interlineado, tracking y peso; el color va aparte (`text-text-muted`).

| Estilo | Clase | Tamaño / peso (dashces-dark) | Uso |
| --- | --- | --- | --- |
| `display` | `text-display` | 44px / 700 | Número protagonista de un KPI. |
| `headline` | `text-headline` | 32px / 700 | Frase principal de un hero: 'Hoy tienes 4 pendientes.' |
| `title` | `text-title` | 20px / 600 | Título de tarjeta o de página secundaria. |
| `body` | `text-body` | 15px / 500 | Título de fila, texto principal de listas. |
| `label` | `text-label` | 14px / 500 | Etiquetas de tarjeta, botones, celdas de tabla. |
| `label-strong` | `text-label-strong` | 14px / 600 | Botones y elementos activos: label en semibold. |
| `label-sm` | `text-label-sm` | 13px / 500 | Controles compactos: segmentos, pestañas de filtro. |
| `label-sm-strong` | `text-label-sm-strong` | 13px / 600 | Segmento activo. |
| `caption` | `text-caption` | 13px / 400 | Metadatos bajo un título, fechas, conteos. |
| `micro` | `text-micro` | 12px / 600 | Texto dentro de pills y badges. |
| `body-strong` | `text-body-strong` | 15px / 600 | Título de fila de tarea, nombre de oportunidad: body en semibold. |

## Layout

Columna de contenido centrada de ancho máximo `1240px` dentro de `AppShell`, con barra lateral fija (`Sidebar`, 248px o 72px colapsada) y menú en panel en pantallas angostas. El contenido se organiza en filas de tarjetas con rejilla (`grid gap-4 lg:grid-cols-3`, la gráfica principal en `lg:col-span-2`).

Escala de espaciado (clases `p-*`, `gap-*`, `m-*`): `0` 0, `1` 4px, `2` 8px, `3` 12px, `4` 16px, `5` 20px, `6` 24px, `8` 32px, `10` 40px, `12` 48px, `1-5` 6px, `2-5` 10px, `3-5` 14px, `4-5` 18px, `card-padding` 8px, `control-padding-x` 18px, `control-padding-x-sm` 16px, `panel-padding` 22px.

| Tamaño | Valor (dashces-dark / dashces-light) | Clases | Uso |
| --- | --- | --- | --- |
| `control` | `44px` / `44px` | `w-control` `h-control` | Altura de inputs y botones; objetivo táctil mínimo. |
| `control-sm` | `36px` / `36px` | `w-control-sm` `h-control-sm` | Segmentos, tabs, botones de ícono. |
| `icon-circle` | `38px` / `38px` | `w-icon-circle` `h-icon-circle` | Círculo de ícono en filas de tareas. |
| `check` | `22px` / `22px` | `w-check` `h-check` | Check circular de tarea. |
| `widget` | `480px` / `480px` | `w-widget` `h-widget` | Ancho base de un widget de una columna. |
| `icon` | `16px` / `16px` | `w-icon` `h-icon` | Ícono dentro de controles. |
| `icon-sm` | `14px` / `14px` | `w-icon-sm` `h-icon-sm` | Ícono pequeño (metadatos, controles sm). |
| `checkbox` | `20px` / `20px` | `w-checkbox` `h-checkbox` | Checkbox cuadrado de tablas. |
| `avatar` | `34px` / `34px` | `w-avatar` `h-avatar` | Avatar de iniciales. |
| `dot` | `8px` / `8px` | `w-dot` `h-dot` | Punto de estado. |
| `dot-sm` | `6px` / `6px` | `w-dot-sm` `h-dot-sm` | Punto dentro de badges. |
| `badge` | `26px` / `26px` | `w-badge` `h-badge` | Alto de badges. |
| `track` | `6px` / `6px` | `w-track` `h-track` | Grosor de barras de progreso. |
| `column` | `288px` / `288px` | `w-column` `h-column` | Ancho de columna de tablero (Kanban). |
| `chip` | `24px` / `24px` | `w-chip` `h-chip` | Alto de pills pequeñas de dato (conversión del embudo). |
| `pie` | `200px` / `200px` | `w-pie` `h-pie` | Diámetro máximo de una gráfica de pastel. |
| `chart-height` | `300px` / `300px` | `w-chart-height` `h-chart-height` | Alto de gráficas de área amplia (embudo). |
| `chart-min-width` | `680px` / `680px` | `w-chart-min-width` `h-chart-min-width` | Ancho mínimo de gráficas con muchas etapas; por debajo hacen scroll horizontal. |
| `sidebar` | `248px` / `248px` | `w-sidebar` `h-sidebar` | Ancho de la barra lateral de navegación. |
| `sidebar-collapsed` | `72px` / `72px` | `w-sidebar-collapsed` `h-sidebar-collapsed` | Ancho de la barra lateral colapsada (solo íconos). |
| `content` | `1240px` / `1240px` | `w-content` `h-content` | Ancho máximo del contenido de una página. |

Controles de 44px de alto (objetivo táctil). Tarjetas con padding interno de 8px; el contenido de la tarjeta lleva su propia sangría (`Card inset`).

## Elevation & Depth

La profundidad se hace con capas tonales, no con sombras: `canvas` (fondo de la página) → `surface` (tarjetas) → `surface-raised` (bloques dentro de una tarjeta, como `HeroPanel`) y `surface-sunken` (pistas, campos). Las sombras se reservan para lo que flota sobre la página.

| Token | Valor (dashces-dark / dashces-light) | Uso |
| --- | --- | --- |
| `shadow.card` | `0 0 0 0 rgb(0 0 0 / 0)` / `0 0 0 0 rgb(0 0 0 / 0)` | Tarjetas: sin sombra en este tema. |
| `shadow.overlay` | `0 16px 48px 0 rgb(0 0 0 / 0.5)` / `0 16px 48px 0 rgb(0 0 0 / 0.15)` | Drawer, Toast y menús. |
| `border.width.default` | `1px` / `1px` | Bordes y divisores. |
| `border.width.focus` | `2px` / `2px` | Grosor del anillo de foco. |
| `border.width.control` | `1.5px` / `1.5px` | Contorno de checks y marcadores. |
| `border.width.halo` | `3px` / `3px` | Halo alrededor de marcadores destacados. |
| `border.focus-offset` | `2px` / `2px` | Separación del anillo de foco. |
| `opacity.track` | `0.1` / `0.1` | Pista de barras de progreso sobre fondo oscuro. |
| `opacity.disabled` | `0.4` / `0.4` | Controles deshabilitados. |

## Shapes

Tarjetas con radio grande, controles y pills según el tema, avatares y puntos siempre redondos. Clases `rounded-<token>`.

| Radio | Valor (dashces-dark / dashces-light) | Uso |
| --- | --- | --- |
| `none` | `0` / `0` |  |
| `checkbox` | `4px` / `3px` | Checkbox cuadrado. |
| `row` | `16px` / `8px` | Filas con hover. |
| `panel` | `22px` / `8px` | Bloque destacado dentro de una tarjeta. |
| `card` | `28px` / `12px` | Tarjetas y widgets. |
| `pill` | `999px` / `999px` | Pills, botones, avatares, íconos circulares. |
| `swatch` | `3px` / `2px` | Muestra de textura o color en leyendas. |
| `control` | `999px` / `8px` | Controles: botones, campos, segmentos y pestañas. Separado de pill para que un tema pueda dar esquinas a los controles sin cambiar avatares ni puntos. |

Íconos de lucide-react con trazo `1.5`.

## Motion & Micro-interaction

Movimiento breve y discreto: hover, foco y cambios de color en `duration.fast`; paneles (Drawer) en `duration.slow` con la curva `emphasized`. Nada se mueve solo por decorar y todo respeta `prefers-reduced-motion` (`motion-reduce:transition-none`). Clases: `duration-(--ds-duration-fast)`, `ease-standard`, `ease-emphasized`.

| Token | Valor | Uso |
| --- | --- | --- |
| `duration.fast` | `120ms` | Hover, foco, cambios de color. |
| `duration.base` | `200ms` | Aparición de elementos pequeños. |
| `duration.slow` | `320ms` | Drawers y paneles. |
| `duration.spin` | `1000ms` | Una vuelta del indicador de carga. |
| `easing.standard` | `cubic-bezier(0.2, 0, 0, 1)` |  |
| `easing.emphasized` | `cubic-bezier(0.3, 0, 0, 1)` |  |

## Voice & Content Strategy

- **Idioma:** español de México. Tono claro, directo y profesional; sin exclamaciones ni relleno.
- **Mayúsculas:** solo la inicial en títulos, botones, etiquetas y menús ("Agregar empresa", no "Agregar Empresa").
- **Acciones:** verbo + objeto que nombra el resultado ("Enviar propuesta", "Ver todas"), nunca "OK" o "Aceptar" a secas.
- **Números y montos:** formato es-MX con separador de miles: `$120,000`, `1,240`, `8.5%`.
- **Fechas:** cortas y relativas en listas ("Hoy · 11:30", "Ayer", "Hace 3 días", "Lun 18"); lo vencido se dice ("Vencido ayer") y va en `danger`.
- **Estados vacíos:** dicen qué falta y qué hacer ("Ninguna empresa coincide con este filtro.").
- **Términos del dominio:** empresas, contactos, oportunidades, etapas de venta (Conversación, Diagnóstico, Propuesta, Ganada), tareas, leads, fuentes.

Cada componente detalla sus reglas de texto en su referencia.

## Components

Componentes React de `@dashces/ui`. Las apps no reestilizan los componentes: eligen el componente y la variante correctos. Cada referencia trae cuándo usarlo y cuándo no, anatomía, variantes, estados, accesibilidad, reglas de color, props y ejemplos.

| Componente | Categoría | Qué es | Referencia |
| --- | --- | --- | --- |
| `AppShell` | estructura | Estructura de una vista: barra lateral fija, contenido centrado con ancho máximo y, en pantallas angostas, barra superior con menú. | `@skills/dashces/references/components/AppShell.md` |
| `PageHeader` | estructura | Encabezado de una vista: título grande (h1), descripción del alcance de los datos y acciones de la página. | `@skills/dashces/references/components/PageHeader.md` |
| `Sidebar` | estructura | Barra lateral de navegación principal: marca, grupos de destinos con ícono y conteo, pie con el usuario; se colapsa a solo íconos. | `@skills/dashces/references/components/Sidebar.md` |
| `Avatar` | base | Círculo con las iniciales de una persona o empresa, para reconocerla de un vistazo en listas y tablas. | `@skills/dashces/references/components/Avatar.md` |
| `Button` | base | Botón con texto que dispara una acción en la vista actual: guardar, agregar una tarea, enviar una propuesta. | `@skills/dashces/references/components/Button.md` |
| `Checkbox` | base | Casilla cuadrada para seleccionar filas de una tabla o activar una opción de un formulario. | `@skills/dashces/references/components/Checkbox.md` |
| `FilterTabs` | base | Pestañas de filtro con conteo para listas y tablas: "Todas 48", "En proceso 12", "Clientes 9". | `@skills/dashces/references/components/FilterTabs.md` |
| `IconButton` | base | Botón circular solo con ícono para acciones compactas: el "+" de un widget, llamar, abrir un documento o un registro desde una fila. | `@skills/dashces/references/components/IconButton.md` |
| `Input` | base | Campo de texto de una línea con etiqueta, ayuda y error, para capturar datos de una empresa, contacto u oportunidad. | `@skills/dashces/references/components/Input.md` |
| `ProgressBar` | base | Barra de avance con relleno accent y texto opcional: "1 de 6 hechas". | `@skills/dashces/references/components/ProgressBar.md` |
| `SearchInput` | base | Buscador en forma de pill con lupa y botón para limpiar, para filtrar listas y tablas mientras se escribe. | `@skills/dashces/references/components/SearchInput.md` |
| `SegmentedControl` | base | Elige una opción entre 2 y 5 excluyentes, siempre visibles: el periodo de una gráfica o la vista de una lista. | `@skills/dashces/references/components/SegmentedControl.md` |
| `Select` | base | Lista desplegable nativa para elegir una opción entre muchas: etapa de venta, responsable, origen del contacto. | `@skills/dashces/references/components/Select.md` |
| `SignalBadge` | base | Badge en accent que señala una intención de compra: la oportunidad más caliente de una lista. | `@skills/dashces/references/components/SignalBadge.md` |
| `StatusLabel` | base | Punto + texto para el estado comercial de una empresa: sin contacto, con contacto, en proceso, cliente o descartada. | `@skills/dashces/references/components/StatusLabel.md` |
| `TaskCheck` | base | Check circular para completar una tarea; distingue pendiente, vencida y completada. | `@skills/dashces/references/components/TaskCheck.md` |
| `Textarea` | base | Campo de varias líneas para notas de una llamada, descripción de una oportunidad o comentarios. | `@skills/dashces/references/components/Textarea.md` |
| `Card` | compuesto | Contenedor de un widget del tablero (`Card`), con encabezado opcional (`CardHeader`: etiqueta o título, valor grande, subtítulo y acciones) y pie (`CardFooter`: nota y enlace). | `@skills/dashces/references/components/Card.md` |
| `Drawer` | compuesto | Panel lateral modal para ver o editar un registro sin salir de la vista: detalle de una empresa, formulario de oportunidad. | `@skills/dashces/references/components/Drawer.md` |
| `EmptyState` | compuesto | Mensaje para una lista, tabla o vista sin datos: dice qué pasa, por qué y qué hacer. | `@skills/dashces/references/components/EmptyState.md` |
| `HeroPanel` | compuesto | Bloque destacado `surface-raised` dentro de una tarjeta que resume el estado del widget en una frase grande. | `@skills/dashces/references/components/HeroPanel.md` |
| `KanbanBoard` | compuesto | Tablero de oportunidades por etapa (`KanbanBoard`) con tarjetas de oportunidad (`DealCard`) que se mueven arrastrando o con Alt + flechas. | `@skills/dashces/references/components/KanbanBoard.md` |
| `RecordTable` | compuesto | Tabla de registros (empresas, contactos, oportunidades) con columnas configurables, selección de filas, acción por fila, estado vacío y scroll horizontal propio. | `@skills/dashces/references/components/RecordTable.md` |
| `StageStepper` | compuesto | Muestra en qué etapa de venta va una oportunidad: un segmento por etapa, con la actual resaltada. | `@skills/dashces/references/components/StageStepper.md` |
| `StatCard` | compuesto | Tarjeta de un indicador (KPI): etiqueta, valor grande, subtítulo y tendencia respecto al periodo anterior. | `@skills/dashces/references/components/StatCard.md` |
| `TaskRow` | compuesto | Fila de tarea (`TaskRow`: check, título, metadatos, fecha y acción) agrupada por día o estado con `TaskGroup` (Vencidas, Hoy, Lunes 18), como en el widget de próximos pasos. | `@skills/dashces/references/components/TaskRow.md` |
| `Timeline` | compuesto | Historial de actividad de un registro: llamadas, correos, propuestas y cambios de etapa, del más reciente al más antiguo. | `@skills/dashces/references/components/Timeline.md` |
| `Toast` | compuesto | Aviso breve y temporal del resultado de una acción ("Tarea completada"), con acción opcional ("Deshacer"). Se muestra con `useToast()` dentro de `ToastProvider`. | `@skills/dashces/references/components/Toast.md` |
| `FunnelChart` | gráfica | Embudo de etapas de venta: cada etapa con su textura, su cantidad, su conversión desde la anterior en una pill y su nombre; la mayor caída se marca con accent. | `@skills/dashces/references/components/FunnelChart.md` |
| `PieChart` | gráfica | Gráfica de pastel con una textura por categoría, acompañada de `ChartLegend`: una tabla que repite la textura, nombra cada categoría y da sus valores. | `@skills/dashces/references/components/PieChart.md` |
| `TextureDefs` | gráfica | Texturas de gráficas generadas desde los tokens: `TextureDefs` define los `<pattern>` SVG y `TextureSwatch` muestra una textura suelta (leyendas, fundamentos). | `@skills/dashces/references/components/TextureDefs.md` |

Composiciones completas (tablero, tabla con filtros, widget de próximos pasos): `@skills/dashces/references/patterns.md`.

## Do's and Don'ts

- Do usar `accent` una sola vez por widget, en el dato que importa ahora (la mayor caída del embudo, la fuente que mejor cierra, el progreso del día).
- Don't usar `accent` en botones, íconos, estados normales ni decoración.
- Do marcar lo vencido con `danger` (texto o punto), nunca toda la fila.
- Don't distinguir categorías de una gráfica por color: usa `FunnelChart`, `PieChart` y `ChartLegend`, que usan texturas.
- Do hacer la jerarquía con tamaño y peso (`text-display`, `text-headline`, `text-title`) y grises (`text-text`, `text-text-muted`).
- Don't escribir hex, px, fuentes ni valores arbitrarios de Tailwind; `@dashces/eslint-plugin` lo detecta.
- Do usar `Button` primary para una sola acción principal por vista; secondary o ghost para el resto.
- Don't crear botones, tablas o campos con elementos sueltos: usa los componentes, que ya traen foco visible, estados y accesibilidad.
- Do escribir en español de México con montos y fechas en formato es-MX.
