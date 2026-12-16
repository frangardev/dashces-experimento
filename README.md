# dashces-experimento

¿Cambia la consistencia de la interfaz que construye una IA cuando el proyecto tiene un design system, y cuando además tiene la capa que le explica cómo usarlo?

Para averiguarlo, una IA (Claude Code) construye las mismas 6 páginas de un CRM de servicios en tres versiones del mismo proyecto Next.js, con los mismos datos y los mismos prompts. Después se mide cuántos valores visuales escribió a mano, cuánto usó el sistema y cuántos componentes duplicó.

## Las tres versiones

| Versión | Rama | Qué tiene |
| --- | --- | --- |
| A | [`desde-cero`](https://github.com/frangardev/dashces-experimento/tree/desde-cero) | Next.js + datos del CRM (`data/`) |
| B | [`sin-sistema`](https://github.com/frangardev/dashces-experimento/tree/sin-sistema) | A + `@dashces/ui` y `@dashces/tokens` 1.0.0 instalados, sin nada que le explique a la IA cómo usarlos |
| C | [`con-sistema`](https://github.com/frangardev/dashces-experimento/tree/con-sistema) | B + la capa para la IA: `AGENTS.md`, skill, `DESIGN.md`, servidor MCP y `@dashces/eslint-plugin` |

Las tres salen de [`base`](https://github.com/frangardev/dashces-experimento/tree/base) (Next.js + `data/`). Las ramas de versión solo contienen lo que esa versión debe tener: la descripción del experimento, los prompts y los scripts viven únicamente en `main`.

Cada serie de corridas queda en su propia rama `run/<versión>-<n>` (por ejemplo `run/c-1`), con un commit por página.

## El design system

**dashces** (tag `v1.0.0`): componentes React y tokens para interfaces de gestión, con Tailwind CSS v4.

- Repositorio: [frangardev/dashces-ds](https://github.com/frangardev/dashces-ds/tree/v1.0.0)
- Storybook: [main--6b1d6a55b8c116bd1e6df473.chromatic.com](https://main--6b1d6a55b8c116bd1e6df473.chromatic.com)
- npm: [`@dashces/ui`](https://www.npmjs.com/package/@dashces/ui), [`@dashces/tokens`](https://www.npmjs.com/package/@dashces/tokens), [`@dashces/eslint-plugin`](https://www.npmjs.com/package/@dashces/eslint-plugin)
- MCP (versión C): `https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/mcp`

## Contenido de esta rama

```
experimento/
  protocolo.md     Cómo se corre y qué se mide (léelo primero)
  prompts/         Plantilla, contexto del producto y un prompt por página
  datos/           Los datos del CRM (los mismos que data/ en las ramas de versión)
  scripts/
    correr-serie.mjs   Corre una serie completa de una versión
    medir.mjs          Mide una corrida
    revision-ciega.mjs Revisión visual a ciegas de las capturas
    resumen.mjs        Junta todas las series en resultados/ y en la tabla de abajo
resultados/        Una carpeta por serie (serie.json, salida de cada página, métricas y capturas)
```

## Cómo reproducirlo

Requisitos: Windows, macOS o Linux con Node LTS, npm, git y [Claude Code](https://code.claude.com) con sesión iniciada.

```sh
git clone https://github.com/frangardev/dashces-experimento.git
cd dashces-experimento/experimento
npm install
npm run preparar          # instala Chromium para las capturas

npm run serie -- --version a --n 1    # A: desde-cero
npm run serie -- --version b --n 1    # B: sin-sistema
npm run serie -- --version c --n 1    # C: con-sistema

npm run revision:preparar # al final: revisión visual a ciegas (ver protocolo)
npm run revision:revelar  # cuando termines de calificar

npm run resumen           # actualiza resultados/resumen.csv y la tabla de abajo
```

Cada serie clona solo la rama de su versión en `../corridas/<versión>-<n>` (fuera del repositorio), corre las 6 páginas en sesiones nuevas de Claude Code, sube la rama `run/<versión>-<n>` y la mide. Las condiciones exactas (modelo, banderas, aislamiento) están en [`experimento/protocolo.md`](experimento/protocolo.md).

Antes de la primera serie, aparta tus instrucciones personales de Claude Code (`~/.claude/CLAUDE.md` y `~/.claude/skills/`): el script se detiene si las encuentra.

## Resultados

<!-- resultados:inicio -->
_Todavía no hay series medidas._
<!-- resultados:fin -->

"Revisión visual" es el promedio (1 a 5) de una calificación a ciegas de las capturas: consistencia, jerarquía, color, espaciado y acabado. "Valores a mano" cuenta los errores de las reglas de `@dashces/eslint-plugin` sobre el código de cada corrida, en las tres versiones. Los posibles duplicados se detectan por nombre o función con una heurística y se revisan a mano.
