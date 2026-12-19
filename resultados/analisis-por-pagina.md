# Análisis por página

La revisión visual a ciegas califica cada serie completa. Este análisis baja al nivel de página: busca en el código y en la página renderizada la causa de lo que se vio en las capturas. Empezó el 19 de diciembre de 2026, después de las series de D.

## Lo medido por página

Alto de la captura completa (px), a 1440 de ancho:

| Página | a-1 | a-2 | b-1 | b-2 | c-1 | c-2 | d-1 | d-2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hoy | 2676 | 2489 | **3330** | 2455 | 2455 | 2072 | 2394 | 2394 |
| Métricas | 2750 | 2236 | **6197** | 2073 | 2066 | 2635 | 2562 | 2479 |
| Empresas | 3625 | 3411 | 2903 | 2876 | 3077 | 3016 | 2916 | 2957 |
| Pipeline | 2026 | 2232 | 2360 | 2136 | 2128 | 2094 | 1930 | 2162 |
| Detalle de oportunidad | 1476 | 1358 | 1757 | 1411 | 1629 | 1608 | 1843 | 1494 |
| Proyectos | 900 | 943 | 1058 | 900 | 907 | 934 | 900 | 924 |

Las 48 páginas responden 200. Costo y turnos por página están en `metricas.json` (`costo.porPagina`).

## Hallazgos

### 1. c-1 · Métricas: la gráfica de tendencia se sale de la página

Es "las barras de la gráfica se ponen al lado de la página" de la revisión a ciegas. La captura completa mide 4404 px de ancho.

- **Causa:** el sistema no tiene gráfica de barras (solo `FunnelChart` y `PieChart`), así que la IA la armó en `components/metricas/Tendencia.tsx` con `TextureDefs` y un `<svg>` por barra. Cada `<svg>` va en un contenedor flex con `flex-1`, pero sin ancho. Un `<svg>` sin ancho mide 300 px por defecto, y como un hijo de flex no se encoge por debajo de su ancho mínimo (`min-width: auto`), los 12 `<svg>` (6 meses × 2 series) suman unos 3600 px.
- **Arreglo:** `min-w-0` en cada `<svg>`, o darles un ancho.
- **De paso:** el alto de la gráfica usa `h-pie`, el token del tamaño de `PieChart`, en una gráfica de barras.
- **También en esa página:** en "Motivos de pérdida" se cortan los montos ("$134,0…").

Lo que no lo detectó: compila, el lint no ve el layout y la IA no tenía forma de ver la página.

### 2. Métricas: "$1,844,000" se sale de su tarjeta (B, C y D)

Es "se desbordan números en las tarjetas" de c-2 y d-1. Revisado en b-2, c-2, d-1 y d-2: pasa igual en las cuatro, también en d-2, que tuvo la mejor calificación (4.8).

- **Causa: el design system, no la IA.** Las seis series de B, C y D usan `StatCard` de `@dashces/ui` en una cuadrícula `sm:grid-cols-2 xl:grid-cols-4`, el patrón esperado. `StatCard` pinta el valor en `CardHeader` con `text-card-header-value-typography`, sin reducir el tamaño ni recortar. A 1440 px con la barra lateral, cada columna mide unos 265 px y "$1,844,000" no cabe ni se puede partir.
- **Para dashces:** `StatCard` necesita manejar valores largos (tamaño que se adapte al ancho, versión compacta o un formato abreviado como "$1.8 M"). Es un error de `@dashces/ui@1.0.0`, no de las corridas.

### 3. b-1 · Métricas y Hoy: `gap-widget` separa los bloques con 480 px

Es "demasiado espaciado" de b-1 (la nota fue "es consistente pero no es correcto que haya tanto espacio entre componentes"). Métricas mide 6197 px de alto y 1843 de ancho, y las tarjetas de KPI salen aplastadas, con el texto partido palabra por palabra.

- **Causa:** `widget` es un token de **tamaño** (`--ds-size-widget: 480px`, "ancho base de un widget de una columna", para `w-widget`). `@dashces/tokens` lo publica también en la escala de espaciado (`--spacing-widget`), así que Tailwind genera `gap-widget` = 480 px. La IA de b-1, sin documentación, lo usó como "espacio entre widgets" en `PaginaMetricas.tsx` y `PaginaHoy.tsx`. Medido en la página renderizada: la cuadrícula de KPI tiene 4 columnas de **0 px**, porque tres huecos de 480 px ya pasan de los 1112 px disponibles.
- **Por qué solo en b-1:** ninguna otra serie usa `gap-widget`; todas separan los widgets con `gap-4`. En C y D, `DESIGN.md` documenta `widget` como tamaño (`w-widget`, `h-widget`). B no tiene esa documentación.
- **Para dashces:** publicar los tamaños en la escala de espaciado permite `gap-widget`, `p-widget` o `m-widget`, que no tienen sentido. El lint tampoco lo marca, porque es un token válido. Convendría sacar los tamaños de `--spacing-*` o agregar una regla que solo permita los tamaños en `w-`, `h-`, `size-`, `min-*` y `max-*`.

### 4. b-2 · Pipeline: el costo está bien, pero turnos y duración están mal medidos

`metricas.json` dice 1 turno y 3.6 s; fueron 64 turnos y unos 7.6 minutos. La IA dejó `next dev` corriendo en segundo plano; cuando ese proceso llegó a su tiempo máximo, la sesión despertó y escribió un turno más, con un segundo evento `result`. `medir.mjs` toma solo el último. El costo sale bien porque ese evento lo trae acumulado.

Solo pasó en esta página de las 48. Los tokens también salían mal (190 de salida en lugar de 49,702), porque `usage` tampoco viene acumulado.

**Corregido (19 de diciembre de 2026).** `medir.mjs` ahora lee todos los eventos `result` del `.jsonl`: suma turnos, duración, tokens y permisos negados, y toma el costo del último. Se volvió a medir b-2 con `--sin-capturas` (las capturas de la revisión a ciegas no cambiaron). Totales de b-2: 300 → 363 turnos, 34.5 → 42.1 minutos, 222,958 → 272,470 tokens de salida y 42 → 51 permisos negados; el costo sigue en US$16.55. Las otras 7 series tienen un solo `result` por página y no cambian.

## Pendiente

- Revisar el resto de las páginas, sobre todo Pipeline (b-2 usa un kanban propio y fue la página peor anotada de esa serie) y Detalle de oportunidad.
