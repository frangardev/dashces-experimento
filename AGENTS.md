# Cómo construir interfaces en este proyecto

Este proyecto usa el design system **dashces**: componentes de `@dashces/ui` y tokens de `@dashces/tokens` con Tailwind CSS v4.

## Antes de construir

- Consulta qué componentes existen y cómo se usan con el servidor MCP `dashces`: `docs-list` para ver los componentes y patrones disponibles, `docs-show` para la documentación de cada uno y `docs-show-story` para ver un ejemplo concreto.
- Lee "cuándo usar" y "cuándo no usar" del componente antes de elegirlo.

## Al construir

- Arma las pantallas con componentes de `@dashces/ui`. Si no existe un componente para algo, compón con los que hay y con las clases de los tokens. No crees un componente que duplique uno del sistema.
- Estilos solo con las clases que salen de los tokens (`bg-surface`, `text-text-muted`, `rounded-card`, `p-4`…). Prohibido: colores escritos a mano, valores arbitrarios (`p-[13px]`), la paleta por defecto de Tailwind y estilos inline con valores visuales.
- `accent` es escaso: máximo un uso por widget, solo para lo más importante, nunca en botones. `danger` solo marca lo vencido o negativo. Todo lo demás es escala de grises.
- Las gráficas distinguen categorías con texturas, no con colores.

## Antes de terminar

- Corre `npm run lint` y corrige todos los errores.
- Corre `npm run build` y confirma que compila.

La referencia completa del sistema está en `DESIGN.md`.
