<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Tokens y clases

Tres capas: primitivos (valores crudos, nadie los usa), semánticos (el tema: lo que una app usa) y de componente (para crear temas). Las apps usan las clases de Tailwind que salen de los semánticos; las variables `--ds-*` existen para casos que no tienen clase (`duration-(--ds-duration-fast)`). Valores por tema: `dashces-dark` / `dashces-light`.

## color

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `color.canvas` | `#262626` / `#f2f1ee` | `bg-canvas` `text-canvas` `border-canvas` | `--ds-color-canvas` | Fondo de la página. |
| `color.surface` | `#111111` / `#ffffff` | `bg-surface` `text-surface` `border-surface` | `--ds-color-surface` | Tarjetas y widgets. |
| `color.surface-raised` | `#262626` / `#f2f1ee` | `bg-surface-raised` `text-surface-raised` `border-surface-raised` | `--ds-color-surface-raised` | Bloque destacado dentro de una tarjeta: hero, pestaña o segmento activo. |
| `color.surface-sunken` | `#1c1c1c` / `#f7f6f3` | `bg-surface-sunken` `text-surface-sunken` `border-surface-sunken` | `--ds-color-surface-sunken` | Círculos de íconos, campos de búsqueda, chips. |
| `color.surface-hover` | `#161616` / `#fafaf8` | `bg-surface-hover` `text-surface-hover` `border-surface-hover` | `--ds-color-surface-hover` | Fila o elemento bajo el cursor. |
| `color.surface-inverse` | `#f5f5f5` / `#161616` | `bg-surface-inverse` `text-surface-inverse` `border-surface-inverse` | `--ds-color-surface-inverse` | Botón primario, pills de valor, check completado. |
| `color.border` | `#1f1f1f` / `#e7e5e0` | `bg-border` `text-border` `border-border` | `--ds-color-border` | Divisores dentro de tarjetas. |
| `color.border-strong` | `#4a4a4a` / `#8a867e` | `bg-border-strong` `text-border-strong` `border-border-strong` | `--ds-color-border-strong` | Bordes de controles: checks, inputs. |
| `color.text` | `#f5f5f5` / `#161616` | `bg-text` `text-text` `border-text` | `--ds-color-text` | Texto principal. |
| `color.text-muted` | `#8c8c8c` / `#545454` | `bg-text-muted` `text-text-muted` `border-text-muted` | `--ds-color-text-muted` | Texto secundario, metadatos, etiquetas. |
| `color.text-faint` | `#6e6e6e` / `#6b6b6b` | `bg-text-faint` `text-text-faint` `border-text-faint` | `--ds-color-text-faint` | Texto deshabilitado, completado o sin dato. |
| `color.text-inverse` | `#111111` / `#ffffff` | `bg-text-inverse` `text-text-inverse` `border-text-inverse` | `--ds-color-text-inverse` | Texto sobre surface-inverse o sobre accent. |
| `color.accent` | `#f5b24a` / `#2f5bea` | `bg-accent` `text-accent` `border-accent` | `--ds-color-accent` | Ámbar. SOLO para lo más importante y puntual de una vista: el progreso, el insight clave de una gráfica, una señal de compra. Máximo un uso por widget. Nunca decorativo, nunca para estados normales. |
| `color.danger` | `#ff8271` / `#c8372d` | `bg-danger` `text-danger` `border-danger` | `--ds-color-danger` | Coral. SOLO para estados vencidos o negativos (tarea vencida, seguimiento atrasado). |
| `color.surface-inverse-hover` | `#ffffff` / `#2b2926` | `bg-surface-inverse-hover` `text-surface-inverse-hover` `border-surface-inverse-hover` | `--ds-color-surface-inverse-hover` | Hover de elementos sobre surface-inverse (botón primario). |
| `color.transparent` | `rgb(0 0 0 / 0)` / `rgb(0 0 0 / 0)` | `bg-transparent` `text-transparent` `border-transparent` | `--ds-color-transparent` | Sin relleno (botón ghost). |
| `color.focus-ring` | `#f5f5f5` / `#161616` | `bg-focus-ring` `text-focus-ring` `border-focus-ring` | `--ds-color-focus-ring` | Anillo de foco visible. Nunca accent. |
| `color.shadow` | `rgb(0 0 0 / 0.5)` / `rgb(0 0 0 / 0.15)` | `bg-shadow` `text-shadow` `border-shadow` | `--ds-color-shadow` | Color de sombra de capas flotantes. |
| `color.chart-1-ink` | `#d6d6d6` / `#8a867e` | `bg-chart-1-ink` `text-chart-1-ink` `border-chart-1-ink` | `--ds-color-chart-1-ink` | Trazo de la textura 1. |
| `color.chart-1-base` | `#2a2a2a` / `#eeede9` | `bg-chart-1-base` `text-chart-1-base` `border-chart-1-base` | `--ds-color-chart-1-base` | Fondo de la textura 1. |
| `color.chart-2-ink` | `#bdbdbd` / `#77736b` | `bg-chart-2-ink` `text-chart-2-ink` `border-chart-2-ink` | `--ds-color-chart-2-ink` | Trazo de la textura 2. |
| `color.chart-2-base` | `#262626` / `#e6e4df` | `bg-chart-2-base` `text-chart-2-base` `border-chart-2-base` | `--ds-color-chart-2-base` | Fondo de la textura 2. |
| `color.chart-3-ink` | `#a6a6a6` / `#67635c` | `bg-chart-3-ink` `text-chart-3-ink` `border-chart-3-ink` | `--ds-color-chart-3-ink` | Trazo de la textura 3. |
| `color.chart-3-base` | `#232323` / `#dedbd5` | `bg-chart-3-base` `text-chart-3-base` `border-chart-3-base` | `--ds-color-chart-3-base` | Fondo de la textura 3. |
| `color.chart-4-ink` | `#929292` / `#57534d` | `bg-chart-4-ink` `text-chart-4-ink` `border-chart-4-ink` | `--ds-color-chart-4-ink` | Trazo de la textura 4. |
| `color.chart-4-base` | `#212121` / `#d3d0c9` | `bg-chart-4-base` `text-chart-4-base` `border-chart-4-base` | `--ds-color-chart-4-base` | Fondo de la textura 4. |
| `color.chart-5-ink` | `#808080` / `#47443f` | `bg-chart-5-ink` `text-chart-5-ink` `border-chart-5-ink` | `--ds-color-chart-5-ink` | Trazo de la textura 5. |
| `color.chart-5-base` | `#1f1f1f` / `#c7c3bb` | `bg-chart-5-base` `text-chart-5-base` `border-chart-5-base` | `--ds-color-chart-5-base` | Fondo de la textura 5. |
| `color.chart-6-ink` | `#707070` / `#3a3733` | `bg-chart-6-ink` `text-chart-6-ink` `border-chart-6-ink` | `--ds-color-chart-6-ink` | Trazo de la textura 6. |
| `color.chart-6-base` | `#1e1e1e` / `#bab6ad` | `bg-chart-6-base` `text-chart-6-base` `border-chart-6-base` | `--ds-color-chart-6-base` | Fondo de la textura 6. |
| `color.chart-7-ink` | `#666666` / `#2b2926` | `bg-chart-7-ink` `text-chart-7-ink` `border-chart-7-ink` | `--ds-color-chart-7-ink` | Trazo de la textura 7. |
| `color.chart-7-base` | `#1c1c1c` / `#ada99f` | `bg-chart-7-base` `text-chart-7-base` `border-chart-7-base` | `--ds-color-chart-7-base` | Fondo de la textura 7. |
| `color.ring` | `#3a3a3a` / `#d6d3cc` | `bg-ring` `text-ring` `border-ring` | `--ds-color-ring` | Halo alrededor de marcadores destacados (estado cliente). |
| `color.accent-border` | `rgb(245 178 74 / 0.4)` / `rgb(47 91 234 / 0.4)` | `bg-accent-border` `text-accent-border` `border-accent-border` | `--ds-color-accent-border` | Borde de elementos accent (SignalBadge). Mismas reglas que accent. |
| `color.scrim` | `rgb(0 0 0 / 0.5)` / `rgb(0 0 0 / 0.4)` | `bg-scrim` `text-scrim` `border-scrim` | `--ds-color-scrim` | Velo detrás de capas modales (Drawer). |

## font

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `font.family.base` | `"Inter Tight", system-ui, sans-serif` / `"IBM Plex Sans", system-ui, sans-serif` | `font-base` `font-sans` | `--ds-font-family-base` | Familia de toda la interfaz. |

## typography

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `typography.display` | `44px/700` / `44px/700` | `text-display` | `--ds-typography-display-font-size` | Número protagonista de un KPI. |
| `typography.headline` | `32px/700` / `32px/700` | `text-headline` | `--ds-typography-headline-font-size` | Frase principal de un hero: 'Hoy tienes 4 pendientes.' |
| `typography.title` | `20px/600` / `20px/600` | `text-title` | `--ds-typography-title-font-size` | Título de tarjeta o de página secundaria. |
| `typography.body` | `15px/500` / `15px/500` | `text-body` | `--ds-typography-body-font-size` | Título de fila, texto principal de listas. |
| `typography.label` | `14px/500` / `14px/500` | `text-label` | `--ds-typography-label-font-size` | Etiquetas de tarjeta, botones, celdas de tabla. |
| `typography.label-strong` | `14px/600` / `14px/600` | `text-label-strong` | `--ds-typography-label-strong-font-size` | Botones y elementos activos: label en semibold. |
| `typography.label-sm` | `13px/500` / `13px/500` | `text-label-sm` | `--ds-typography-label-sm-font-size` | Controles compactos: segmentos, pestañas de filtro. |
| `typography.label-sm-strong` | `13px/600` / `13px/600` | `text-label-sm-strong` | `--ds-typography-label-sm-strong-font-size` | Segmento activo. |
| `typography.caption` | `13px/400` / `13px/400` | `text-caption` | `--ds-typography-caption-font-size` | Metadatos bajo un título, fechas, conteos. |
| `typography.micro` | `12px/600` / `12px/600` | `text-micro` | `--ds-typography-micro-font-size` | Texto dentro de pills y badges. |
| `typography.body-strong` | `15px/600` / `15px/600` | `text-body-strong` | `--ds-typography-body-strong-font-size` | Título de fila de tarea, nombre de oportunidad: body en semibold. |

## space

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `space.0` | `0` / `0` | `p-0` `gap-0` `w-0` `h-0` | `--ds-space-0` |  |
| `space.1` | `4px` / `4px` | `p-1` `gap-1` `w-1` `h-1` | `--ds-space-1` |  |
| `space.2` | `8px` / `8px` | `p-2` `gap-2` `w-2` `h-2` | `--ds-space-2` |  |
| `space.3` | `12px` / `12px` | `p-3` `gap-3` `w-3` `h-3` | `--ds-space-3` |  |
| `space.4` | `16px` / `16px` | `p-4` `gap-4` `w-4` `h-4` | `--ds-space-4` |  |
| `space.5` | `20px` / `20px` | `p-5` `gap-5` `w-5` `h-5` | `--ds-space-5` |  |
| `space.6` | `24px` / `24px` | `p-6` `gap-6` `w-6` `h-6` | `--ds-space-6` |  |
| `space.8` | `32px` / `32px` | `p-8` `gap-8` `w-8` `h-8` | `--ds-space-8` |  |
| `space.10` | `40px` / `40px` | `p-10` `gap-10` `w-10` `h-10` | `--ds-space-10` |  |
| `space.12` | `48px` / `48px` | `p-12` `gap-12` `w-12` `h-12` | `--ds-space-12` |  |
| `space.1-5` | `6px` / `6px` | `p-1-5` `gap-1-5` `w-1-5` `h-1-5` | `--ds-space-1-5` |  |
| `space.2-5` | `10px` / `10px` | `p-2-5` `gap-2-5` `w-2-5` `h-2-5` | `--ds-space-2-5` |  |
| `space.3-5` | `14px` / `14px` | `p-3-5` `gap-3-5` `w-3-5` `h-3-5` | `--ds-space-3-5` |  |
| `space.4-5` | `18px` / `18px` | `p-4-5` `gap-4-5` `w-4-5` `h-4-5` | `--ds-space-4-5` |  |
| `space.card-padding` | `8px` / `8px` | `p-card-padding` `gap-card-padding` `w-card-padding` `h-card-padding` | `--ds-space-card-padding` | Padding interno de tarjetas. |
| `space.control-padding-x` | `18px` / `18px` | `p-control-padding-x` `gap-control-padding-x` `w-control-padding-x` `h-control-padding-x` | `--ds-space-control-padding-x` | Padding horizontal de controles de 44. |
| `space.control-padding-x-sm` | `16px` / `16px` | `p-control-padding-x-sm` `gap-control-padding-x-sm` `w-control-padding-x-sm` `h-control-padding-x-sm` | `--ds-space-control-padding-x-sm` | Padding horizontal de controles pequeños. |
| `space.panel-padding` | `22px` / `22px` | `p-panel-padding` `gap-panel-padding` `w-panel-padding` `h-panel-padding` | `--ds-space-panel-padding` | Padding interno de bloques destacados (HeroPanel). |

## radius

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `radius.none` | `0` / `0` | `rounded-none` | `--ds-radius-none` |  |
| `radius.checkbox` | `4px` / `3px` | `rounded-checkbox` | `--ds-radius-checkbox` | Checkbox cuadrado. |
| `radius.row` | `16px` / `8px` | `rounded-row` | `--ds-radius-row` | Filas con hover. |
| `radius.panel` | `22px` / `8px` | `rounded-panel` | `--ds-radius-panel` | Bloque destacado dentro de una tarjeta. |
| `radius.card` | `28px` / `12px` | `rounded-card` | `--ds-radius-card` | Tarjetas y widgets. |
| `radius.pill` | `999px` / `999px` | `rounded-pill` | `--ds-radius-pill` | Pills, botones, avatares, íconos circulares. |
| `radius.swatch` | `3px` / `2px` | `rounded-swatch` | `--ds-radius-swatch` | Muestra de textura o color en leyendas. |
| `radius.control` | `999px` / `8px` | `rounded-control` | `--ds-radius-control` | Controles: botones, campos, segmentos y pestañas. Separado de pill para que un tema pueda dar esquinas a los controles sin cambiar avatares ni puntos. |

## size

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `size.control` | `44px` / `44px` | `p-control` `gap-control` `w-control` `h-control` | `--ds-size-control` | Altura de inputs y botones; objetivo táctil mínimo. |
| `size.control-sm` | `36px` / `36px` | `p-control-sm` `gap-control-sm` `w-control-sm` `h-control-sm` | `--ds-size-control-sm` | Segmentos, tabs, botones de ícono. |
| `size.icon-circle` | `38px` / `38px` | `p-icon-circle` `gap-icon-circle` `w-icon-circle` `h-icon-circle` | `--ds-size-icon-circle` | Círculo de ícono en filas de tareas. |
| `size.check` | `22px` / `22px` | `p-check` `gap-check` `w-check` `h-check` | `--ds-size-check` | Check circular de tarea. |
| `size.widget` | `480px` / `480px` | `p-widget` `gap-widget` `w-widget` `h-widget` | `--ds-size-widget` | Ancho base de un widget de una columna. |
| `size.icon` | `16px` / `16px` | `p-icon` `gap-icon` `w-icon` `h-icon` | `--ds-size-icon` | Ícono dentro de controles. |
| `size.icon-sm` | `14px` / `14px` | `p-icon-sm` `gap-icon-sm` `w-icon-sm` `h-icon-sm` | `--ds-size-icon-sm` | Ícono pequeño (metadatos, controles sm). |
| `size.checkbox` | `20px` / `20px` | `p-checkbox` `gap-checkbox` `w-checkbox` `h-checkbox` | `--ds-size-checkbox` | Checkbox cuadrado de tablas. |
| `size.avatar` | `34px` / `34px` | `p-avatar` `gap-avatar` `w-avatar` `h-avatar` | `--ds-size-avatar` | Avatar de iniciales. |
| `size.dot` | `8px` / `8px` | `p-dot` `gap-dot` `w-dot` `h-dot` | `--ds-size-dot` | Punto de estado. |
| `size.dot-sm` | `6px` / `6px` | `p-dot-sm` `gap-dot-sm` `w-dot-sm` `h-dot-sm` | `--ds-size-dot-sm` | Punto dentro de badges. |
| `size.badge` | `26px` / `26px` | `p-badge` `gap-badge` `w-badge` `h-badge` | `--ds-size-badge` | Alto de badges. |
| `size.track` | `6px` / `6px` | `p-track` `gap-track` `w-track` `h-track` | `--ds-size-track` | Grosor de barras de progreso. |
| `size.column` | `288px` / `288px` | `p-column` `gap-column` `w-column` `h-column` | `--ds-size-column` | Ancho de columna de tablero (Kanban). |
| `size.chip` | `24px` / `24px` | `p-chip` `gap-chip` `w-chip` `h-chip` | `--ds-size-chip` | Alto de pills pequeñas de dato (conversión del embudo). |
| `size.pie` | `200px` / `200px` | `p-pie` `gap-pie` `w-pie` `h-pie` | `--ds-size-pie` | Diámetro máximo de una gráfica de pastel. |
| `size.chart-height` | `300px` / `300px` | `p-chart-height` `gap-chart-height` `w-chart-height` `h-chart-height` | `--ds-size-chart-height` | Alto de gráficas de área amplia (embudo). |
| `size.chart-min-width` | `680px` / `680px` | `p-chart-min-width` `gap-chart-min-width` `w-chart-min-width` `h-chart-min-width` | `--ds-size-chart-min-width` | Ancho mínimo de gráficas con muchas etapas; por debajo hacen scroll horizontal. |
| `size.sidebar` | `248px` / `248px` | `p-sidebar` `gap-sidebar` `w-sidebar` `h-sidebar` | `--ds-size-sidebar` | Ancho de la barra lateral de navegación. |
| `size.sidebar-collapsed` | `72px` / `72px` | `p-sidebar-collapsed` `gap-sidebar-collapsed` `w-sidebar-collapsed` `h-sidebar-collapsed` | `--ds-size-sidebar-collapsed` | Ancho de la barra lateral colapsada (solo íconos). |
| `size.content` | `1240px` / `1240px` | `p-content` `gap-content` `w-content` `h-content` | `--ds-size-content` | Ancho máximo del contenido de una página. |

## border

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `border.width.default` | `1px` / `1px` | `border-(length:--ds-border-width-default)` | `--ds-border-width-default` | Bordes y divisores. |
| `border.width.focus` | `2px` / `2px` | `border-(length:--ds-border-width-focus)` | `--ds-border-width-focus` | Grosor del anillo de foco. |
| `border.width.control` | `1.5px` / `1.5px` | `border-(length:--ds-border-width-control)` | `--ds-border-width-control` | Contorno de checks y marcadores. |
| `border.width.halo` | `3px` / `3px` | `border-(length:--ds-border-width-halo)` | `--ds-border-width-halo` | Halo alrededor de marcadores destacados. |
| `border.focus-offset` | `2px` / `2px` | `var(--ds-border-focus-offset)` | `--ds-border-focus-offset` | Separación del anillo de foco. |

## opacity

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `opacity.track` | `0.1` / `0.1` | `opacity-(--ds-opacity-track)` | `--ds-opacity-track` | Pista de barras de progreso sobre fondo oscuro. |
| `opacity.disabled` | `0.4` / `0.4` | `opacity-(--ds-opacity-disabled)` | `--ds-opacity-disabled` | Controles deshabilitados. |

## duration

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `duration.fast` | `120ms` / `120ms` | `duration-(--ds-duration-fast)` | `--ds-duration-fast` | Hover, foco, cambios de color. |
| `duration.base` | `200ms` / `200ms` | `duration-(--ds-duration-base)` | `--ds-duration-base` | Aparición de elementos pequeños. |
| `duration.slow` | `320ms` / `320ms` | `duration-(--ds-duration-slow)` | `--ds-duration-slow` | Drawers y paneles. |
| `duration.spin` | `1000ms` / `1000ms` | `duration-(--ds-duration-spin)` | `--ds-duration-spin` | Una vuelta del indicador de carga. |

## easing

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `easing.standard` | `cubic-bezier(0.2, 0, 0, 1)` / `cubic-bezier(0.2, 0, 0, 1)` | `ease-standard` | `--ds-easing-standard` |  |
| `easing.emphasized` | `cubic-bezier(0.3, 0, 0, 1)` / `cubic-bezier(0.3, 0, 0, 1)` | `ease-emphasized` | `--ds-easing-emphasized` |  |

## shadow

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `shadow.card` | `0 0 0 0 rgb(0 0 0 / 0)` / `0 0 0 0 rgb(0 0 0 / 0)` | `shadow-card` | `--ds-shadow-card` | Tarjetas: sin sombra en este tema. |
| `shadow.overlay` | `0 16px 48px 0 rgb(0 0 0 / 0.5)` / `0 16px 48px 0 rgb(0 0 0 / 0.15)` | `shadow-overlay` | `--ds-shadow-overlay` | Drawer, Toast y menús. |

## icon

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `icon.stroke-width` | `1.5` / `1.5` | `var(--ds-icon-stroke-width)` | `--ds-icon-stroke-width` | Grosor de trazo de los íconos (lucide). |

## texture

| Token | Valor | Clases | Variable | Uso |
| --- | --- | --- | --- | --- |
| `texture.1.kind` | `lines` / `lines` | `var(--ds-texture-1-kind)` | `--ds-texture-1-kind` | Forma: lines (líneas paralelas), crosshatch (cuadrícula de líneas) o dots (puntos). |
| `texture.1.spacing` | `6` / `6` | `var(--ds-texture-1-spacing)` | `--ds-texture-1-spacing` | Separación entre líneas o puntos, en unidades del SVG. |
| `texture.1.stroke-width` | `1.6` / `1.6` | `var(--ds-texture-1-stroke-width)` | `--ds-texture-1-stroke-width` | Grosor del trazo, en unidades del SVG. |
| `texture.1.angle` | `45` / `45` | `var(--ds-texture-1-angle)` | `--ds-texture-1-angle` | Dirección de las líneas en grados, sentido antihorario: 0 = horizontales, 90 = verticales, 45 = /, -45 = \. |
| `texture.2.kind` | `lines` / `lines` | `var(--ds-texture-2-kind)` | `--ds-texture-2-kind` | Forma: lines (líneas paralelas), crosshatch (cuadrícula de líneas) o dots (puntos). |
| `texture.2.spacing` | `5` / `5` | `var(--ds-texture-2-spacing)` | `--ds-texture-2-spacing` | Separación entre líneas o puntos, en unidades del SVG. |
| `texture.2.stroke-width` | `1.4` / `1.4` | `var(--ds-texture-2-stroke-width)` | `--ds-texture-2-stroke-width` | Grosor del trazo, en unidades del SVG. |
| `texture.2.angle` | `0` / `0` | `var(--ds-texture-2-angle)` | `--ds-texture-2-angle` | Dirección de las líneas en grados, sentido antihorario: 0 = horizontales, 90 = verticales, 45 = /, -45 = \. |
| `texture.3.kind` | `dots` / `dots` | `var(--ds-texture-3-kind)` | `--ds-texture-3-kind` | Forma: lines (líneas paralelas), crosshatch (cuadrícula de líneas) o dots (puntos). |
| `texture.3.spacing` | `6` / `6` | `var(--ds-texture-3-spacing)` | `--ds-texture-3-spacing` | Separación entre líneas o puntos, en unidades del SVG. |
| `texture.3.dot-radius` | `1.35` / `1.35` | `var(--ds-texture-3-dot-radius)` | `--ds-texture-3-dot-radius` | Radio de cada punto, en unidades del SVG. |
| `texture.4.kind` | `lines` / `lines` | `var(--ds-texture-4-kind)` | `--ds-texture-4-kind` | Forma: lines (líneas paralelas), crosshatch (cuadrícula de líneas) o dots (puntos). |
| `texture.4.spacing` | `5` / `5` | `var(--ds-texture-4-spacing)` | `--ds-texture-4-spacing` | Separación entre líneas o puntos, en unidades del SVG. |
| `texture.4.stroke-width` | `1.3` / `1.3` | `var(--ds-texture-4-stroke-width)` | `--ds-texture-4-stroke-width` | Grosor del trazo, en unidades del SVG. |
| `texture.4.angle` | `90` / `90` | `var(--ds-texture-4-angle)` | `--ds-texture-4-angle` | Dirección de las líneas en grados, sentido antihorario: 0 = horizontales, 90 = verticales, 45 = /, -45 = \. |
| `texture.5.kind` | `crosshatch` / `crosshatch` | `var(--ds-texture-5-kind)` | `--ds-texture-5-kind` | Forma: lines (líneas paralelas), crosshatch (cuadrícula de líneas) o dots (puntos). |
| `texture.5.spacing` | `8` / `8` | `var(--ds-texture-5-spacing)` | `--ds-texture-5-spacing` | Separación entre líneas o puntos, en unidades del SVG. |
| `texture.5.stroke-width` | `1.2` / `1.2` | `var(--ds-texture-5-stroke-width)` | `--ds-texture-5-stroke-width` | Grosor del trazo, en unidades del SVG. |
| `texture.5.angle` | `45` / `45` | `var(--ds-texture-5-angle)` | `--ds-texture-5-angle` | Dirección de las líneas en grados, sentido antihorario: 0 = horizontales, 90 = verticales, 45 = /, -45 = \. |
| `texture.6.kind` | `lines` / `lines` | `var(--ds-texture-6-kind)` | `--ds-texture-6-kind` | Forma: lines (líneas paralelas), crosshatch (cuadrícula de líneas) o dots (puntos). |
| `texture.6.spacing` | `7` / `7` | `var(--ds-texture-6-spacing)` | `--ds-texture-6-spacing` | Separación entre líneas o puntos, en unidades del SVG. |
| `texture.6.stroke-width` | `1.3` / `1.3` | `var(--ds-texture-6-stroke-width)` | `--ds-texture-6-stroke-width` | Grosor del trazo, en unidades del SVG. |
| `texture.6.angle` | `-45` / `-45` | `var(--ds-texture-6-angle)` | `--ds-texture-6-angle` | Dirección de las líneas en grados, sentido antihorario: 0 = horizontales, 90 = verticales, 45 = /, -45 = \. |
| `texture.7.kind` | `dots` / `dots` | `var(--ds-texture-7-kind)` | `--ds-texture-7-kind` | Forma: lines (líneas paralelas), crosshatch (cuadrícula de líneas) o dots (puntos). |
| `texture.7.spacing` | `4` / `4` | `var(--ds-texture-7-spacing)` | `--ds-texture-7-spacing` | Separación entre líneas o puntos, en unidades del SVG. |
| `texture.7.dot-radius` | `0.9` / `0.9` | `var(--ds-texture-7-dot-radius)` | `--ds-texture-7-dot-radius` | Radio de cada punto, en unidades del SVG. |
