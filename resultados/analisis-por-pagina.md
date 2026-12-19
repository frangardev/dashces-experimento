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

### 5. Desbordes horizontales: solo en A y B (salvo el bug de c-1)

Ancho de la captura completa (px); todo lo que pasa de 1440 se sale de la pantalla:

| Página | a-1 | a-2 | b-1 | b-2 | c-1 | c-2 | d-1 | d-2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Métricas | 1440 | 1440 | **1843** | 1440 | **4404** | 1440 | 1440 | 1440 |
| Empresas | **1702** | **1591** | 1440 | 1440 | 1440 | 1440 | 1440 | 1440 |
| Pipeline | 1440 | 1440 | **1818** | **1818** | 1440 | 1440 | 1440 | 1440 |

Hoy, Detalle de oportunidad y Proyectos miden 1440 en las 8 series.

- **A · Empresas:** la tabla propia no cabe y empuja la página (en a-1, 9 columnas). Los filtros, además, ocupan el ancho completo, uno debajo del otro.
- **B · Pipeline:** las dos series reimplementaron el kanban (ver `revision-duplicados.md`) y el tablero ensancha toda la página. En C y D, `KanbanBoard` se desplaza dentro de su contenedor y la página se queda en 1440.
- **b-1 · Métricas:** es el `gap-widget` del hallazgo 3.
- **c-1 · Métricas:** es la gráfica del hallazgo 1.

### 6. Pipeline: el kanban propio de B frente a `KanbanBoard`

Comparado entre b-2 y d-2:

- **b-2:** cada tarjeta lleva monto, días en la etapa con un ícono de reloj de arena, un ícono de calendario con la tarea, la fecha y, a veces, una etiqueta blanca "Estancada". Los íconos no se alinean con el texto y la tarjeta no tiene un punto de entrada claro. "Valor ponderado" va en `accent`: `DESIGN.md` reserva el acento para lo más importante y nunca para una cifra de resumen, pero B no tiene `DESIGN.md`. Coincide con la nota de la revisión a ciegas ("las tarjetas de tareas están muy malas, no hay correcto espaciado ni una jerarquía clara").
- **d-2:** `KanbanBoard` con tarjetas de tres niveles (servicio, empresa y días, próximo paso) y el monto abajo; los filtros van agrupados en una tarjeta.
- **En d-2:** los `Select` de filtro cortan su texto ("Todos los servicio", "Todos los respons"). En b-2, con los mismos filtros en una fila, caben.

### 7. Detalle de oportunidad: bien en todas, con redundancias en D

No se sale de la pantalla en ninguna serie y no se vio nada roto. En d-1:

- El estado actual sale dos veces: "Propuesta enviada" sobre la barra de `StageStepper` y otra vez en la columna de esa etapa.
- Cada etapa lleva un botón "Mover" (la revisión a ciegas de c-2 ya había notado botones que no hacen falta).
- Las tres tarjetas de arriba usan `StatCard` para un monto, una probabilidad y una fecha ("2 mar 2027"), con el mismo tamaño. Datos de la oportunidad, no indicadores, y todos con el mismo peso: es el problema de jerarquía de las tarjetas del sistema.

b-1 resolvió las etapas con un indicador propio, más compacto y sin repetir el estado.

## Conclusiones

1. **La capa para la IA es lo que cambia el resultado; el canal importa poco.** B tiene el sistema instalado y aun así reimplementa el kanban y el indicador de etapas, usa el acento donde no va y adivina tokens (`gap-widget`). C y D, con `AGENTS.md`, `DESIGN.md`, lint y la documentación (skill en C, MCP en D), usan los componentes del sistema, no duplican nada y no se salen de la pantalla, salvo un error de layout en una gráfica propia (c-1).
2. **Skill y MCP dan resultados parecidos; la skill es más barata.** En la revisión a ciegas de C contra D: 4.3 y 4.5, una diferencia que con 2 series por versión no alcanza para decir que D es mejor. D costó un 19 % más y tardó más, porque consulta el MCP componente por componente. Si se ofrecen las dos, la IA elige la skill (hallazgo de `protocolo.md`).
3. **Los errores del sistema pasan intactos a lo que construye la IA.** El desborde de `StatCard` aparece en B, C y D por igual, aunque el componente se use como se espera. La jerarquía plana de las tarjetas también. Ninguna capa para la IA corrige un componente con un error.
4. **La documentación tapa huecos que los tokens dejan abiertos.** `gap-widget` existe por cómo se publicaron los tokens, el lint no lo marca y solo lo usó la versión sin documentación.
5. **Nada vio la página renderizada.** El bug de c-1 compila, pasa el lint y no se ve sin abrir la página. Ninguna versión le dio a la IA una forma de ver lo que construyó. Es lo siguiente que conviene probar: una revisión visual (capturas) antes de terminar cada página.

### Para dashces 1.0.1

- `StatCard`: valores largos (tamaño adaptable, versión compacta o formato abreviado) y jerarquía cuando el dato no es un KPI.
- Sacar los tamaños (`widget` y los demás `--ds-size-*`) de la escala `--spacing-*`, o una regla de lint que solo los permita en `w-`, `h-`, `size-`, `min-*` y `max-*`.
- `Select`: revisar cómo se corta el texto cuando el filtro es angosto (d-2).
- Una gráfica de barras o de tendencia en el tiempo: las 8 series la armaron a mano para Métricas, y en c-1 se rompió.

### Limitaciones

- 2 series por versión. Las diferencias de la revisión visual entre C y D están dentro de lo que varía entre series de una misma versión.
- Una sola persona calificó, de forma rápida y solo con las capturas; la versión A se reconoce por su estilo.
- La revisión de C cambió entre la primera y la segunda ronda (4.0 y 4.3): las calificaciones de rondas distintas no se comparan directamente.
- Las capturas son a 1440×900; no se revisaron pantallas angostas.
