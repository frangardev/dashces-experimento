<!-- GENERADO por scripts/generate-ai.mjs. No se edita a mano: cambia tokens, metadata o JSDoc y corre npm run ai:generate. -->

# Reglas de `@dashces/eslint-plugin`

Revisan el código de la app que consume el sistema. La configuración recomendada las activa todas como error:

```js
import dashces from '@dashces/eslint-plugin';
export default [dashces.configs.recommended];
```

## no-arbitrary-values

Prohíbe valores arbitrarios de Tailwind (p-[13px], bg-[#fff]) y variables que no son tokens del sistema.

Opciones: `allow`: Clases permitidas, como texto exacto.

Mensajes (entre llaves, lo que cambia en cada caso):

```text
Valor arbitrario de Tailwind "{{cls}}". Usa una utilidad del tema (sale de los tokens de @dashces/tokens: p-4, rounded-card, text-text-muted) o un componente del sistema.
La clase "{{cls}}" usa la variable {{name}}, que no es un token del sistema. Usa una utilidad del tema o una variable --ds-*.
```

## no-default-palette

Prohíbe los colores de la paleta por defecto de Tailwind (bg-gray-800, text-white): usa los colores del tema.

Mensajes (entre llaves, lo que cambia en cada caso):

```text
Color de la paleta de Tailwind "{{cls}}". Usa un color del tema por su función: bg-canvas, bg-surface, bg-surface-raised, text-text, text-text-muted, border-border, text-danger…
```

## no-raw-colors

Prohíbe colores escritos a mano (hex, rgb(), oklch()…) en estilos inline y atributos SVG: usa los colores del tema.

Mensajes (entre llaves, lo que cambia en cada caso):

```text
Color escrito a mano "{{text}}". Usa un color del tema: una clase (bg-surface, text-text-muted, fill-chart-1-ink) o var(--ds-color-…).
```

## no-style-values

Prohíbe estilos inline con decisiones visuales (color, tipografía, espaciado, radios, sombras): usa clases del tema o componentes.

Mensajes (entre llaves, lo que cambia en cada caso):

```text
Estilo inline "{{key}}: {{text}}". Usa una clase del tema (p-4, gap-3, rounded-card, text-label) o una variable var(--ds-…).
```

## prefer-components

Pide componentes del sistema en lugar de elementos sueltos (`<button>`, `<table>`, `<input>`, `<select>`, `<textarea>`, `<dialog>`, `<progress>`).

Opciones: `allow`: Elementos permitidos ("button", "table", "input:checkbox"…).

Mensajes (entre llaves, lo que cambia en cada caso):

```text
<{{element}}> suelto. Usa {{replacement}} de @dashces/ui: ya trae estilos del tema, estados y accesibilidad.
```
