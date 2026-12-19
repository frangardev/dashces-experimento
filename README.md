# dashces-experimento

¿Cambia la consistencia de la interfaz que construye una IA cuando el proyecto tiene un design system, y cuando además tiene la capa que le explica cómo usarlo?

Para averiguarlo, una IA (Claude Code) construye las mismas 6 páginas de un CRM de servicios en varias versiones del mismo proyecto Next.js, con los mismos datos y los mismos prompts. Después se mide cuántos valores visuales escribió a mano, cuánto usó el sistema y cuántos componentes duplicó.

## Las versiones

| Versión | Rama | Qué tiene |
| --- | --- | --- |
| A | [`desde-cero`](https://github.com/frangardev/dashces-experimento/tree/desde-cero) | Next.js + datos del CRM (`data/`) |
| B | [`sin-sistema`](https://github.com/frangardev/dashces-experimento/tree/sin-sistema) | A + `@dashces/ui` y `@dashces/tokens` 1.0.0 instalados, sin nada que le explique a la IA cómo usarlos |
| C | [`con-sistema`](https://github.com/frangardev/dashces-experimento/tree/con-sistema) | B + la capa para la IA: `AGENTS.md`, skill, `DESIGN.md`, servidor MCP y `@dashces/eslint-plugin` |
| D | [`con-mcp`](https://github.com/frangardev/dashces-experimento/tree/con-mcp) | C sin la skill: la documentación del sistema llega solo por el servidor MCP |

**Hallazgo:** en C el MCP se conectó en todas las páginas, pero la IA nunca lo usó. `AGENTS.md` le ofrecía "el MCP o la skill" y siempre eligió la skill, que trae lo mismo en archivos locales. Por eso se agregó D, para medir el MCP por separado. Detalle en [El MCP no se usó en C](experimento/protocolo.md#el-mcp-no-se-usó-en-c).

A, B y C salen de [`base`](https://github.com/frangardev/dashces-experimento/tree/base) (Next.js + `data/`); D sale de `con-sistema`. Las ramas de versión solo contienen lo que esa versión debe tener: la descripción del experimento, los prompts y los scripts viven únicamente en `main`.

Cada serie de corridas queda en su propia rama `run/<versión>-<n>` (por ejemplo `run/c-1`), con un commit por página.

## El design system

**dashces** (tag `v1.0.0`): componentes React y tokens para interfaces de gestión, con Tailwind CSS v4.

- Repositorio: [frangardev/dashces-ds](https://github.com/frangardev/dashces-ds/tree/v1.0.0)
- Storybook tal como lo vieron las corridas (commit `5f30ee9` de `main`): [5f30ee9--6b1d6a55b8c116bd1e6df473.chromatic.com](https://5f30ee9--6b1d6a55b8c116bd1e6df473.chromatic.com)
- npm: [`@dashces/ui@1.0.0`](https://www.npmjs.com/package/@dashces/ui/v/1.0.0), [`@dashces/tokens@1.0.0`](https://www.npmjs.com/package/@dashces/tokens/v/1.0.0), [`@dashces/eslint-plugin@1.0.0`](https://www.npmjs.com/package/@dashces/eslint-plugin/v/1.0.0)
- MCP (versiones C y D): `https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/mcp`. Durante todas las series `main` estuvo en `5f30ee9`; la misma documentación queda fija en `https://5f30ee9--6b1d6a55b8c116bd1e6df473.chromatic.com/mcp`.

**Versión medida:** todas las series instalaron `@dashces/ui`, `@dashces/tokens` y `@dashces/eslint-plugin` 1.0.0, y el MCP sirvió la documentación del commit `5f30ee9`. Las correcciones que salieron de este experimento (ver [Para dashces 1.0.1](resultados/analisis-por-pagina.md#para-dashces-101)) van en versiones posteriores y no cambian estos resultados.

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
npm run serie -- --version d --n 1    # D: con-mcp (C sin la skill)

npm run revision:preparar # al final: revisión visual a ciegas (ver protocolo)
npm run revision:revelar  # cuando termines de calificar

npm run resumen           # actualiza resultados/resumen.csv y la tabla de abajo
```

Cada serie clona solo la rama de su versión en `../corridas/<versión>-<n>` (fuera del repositorio), corre las 6 páginas en sesiones nuevas de Claude Code, sube la rama `run/<versión>-<n>` y la mide. Las condiciones exactas (modelo, banderas, aislamiento) están en [`experimento/protocolo.md`](experimento/protocolo.md).

Antes de la primera serie, aparta tus instrucciones personales de Claude Code (`~/.claude/CLAUDE.md` y `~/.claude/skills/`): el script se detiene si las encuentra.

## Resultados

<!-- resultados:inicio -->
### Por serie

| Serie | Versión | Compila | Revisión visual (1–5) | Valores a mano | Componentes del sistema (distintos / usos) | Componentes propios (posibles duplicados / reutilizados) | Consultas al sistema (MCP / skill / DESIGN.md / node_modules) | Líneas agregadas | Costo (US$) | Minutos | Enlaces |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| a-1 | A · `desde-cero` | sí | 2.4 | 766 | 0 / 0 | 16 (5 / 7) | 0 / 3 / 0 / 0 | 8753 | 11.04 | 34.4 | [rama](https://github.com/frangardev/dashces-experimento/tree/run/a-1) · [preview](https://dashces-experimento-p9qtrrsuy-frangardevs-projects.vercel.app) · [métricas](resultados/a-1/metricas.json) |
| a-2 | A · `desde-cero` | sí | 3.8 | 902 | 0 / 0 | 28 (11 / 5) | 0 / 1 / 0 / 0 | 8921 | 10.57 | 34 | [rama](https://github.com/frangardev/dashces-experimento/tree/run/a-2) · [preview](https://dashces-experimento-f3jg0q46q-frangardevs-projects.vercel.app) · [métricas](resultados/a-2/metricas.json) |
| b-1 | B · `sin-sistema` | sí | 2.4 | 16 | 29 / 269 | 19 (7 / 8) | 0 / 3 / 0 / 60 | 8622 | 14.92 | 39.9 | [rama](https://github.com/frangardev/dashces-experimento/tree/run/b-1) · [preview](https://dashces-experimento-i4tgaxbii-frangardevs-projects.vercel.app) · [métricas](resultados/b-1/metricas.json) |
| b-2 | B · `sin-sistema` | sí | 4.2 | 10 | 31 / 328 | 41 (18 / 6) | 0 / 2 / 0 / 66 | 8722 | 16.55 | 42.1 | [rama](https://github.com/frangardev/dashces-experimento/tree/run/b-2) · [preview](https://dashces-experimento-9zmbtcn0x-frangardevs-projects.vercel.app) · [métricas](resultados/b-2/metricas.json) |
| c-1 | C · `con-sistema` | sí | 3.8 | 0 | 30 / 352 | 30 (3 / 6) | 0 / 31 / 1 / 25 | 6755 | 13.84 | 36.1 | [rama](https://github.com/frangardev/dashces-experimento/tree/run/c-1) · [preview](https://dashces-experimento-ri6t7a2a5-frangardevs-projects.vercel.app) · [métricas](resultados/c-1/metricas.json) |
| c-2 | C · `con-sistema` | sí | 4.2 | 0 | 33 / 345 | 9 (0 / 3) | 0 / 35 / 0 / 43 | 7243 | 13.58 | 36.2 | [rama](https://github.com/frangardev/dashces-experimento/tree/run/c-2) · [preview](https://dashces-experimento-pveiwazf8-frangardevs-projects.vercel.app) · [métricas](resultados/c-2/metricas.json) |
| d-1 | D · `con-mcp` | sí | 4.2 | 0 | 33 / 318 | 32 (16 / 5) | 82 / 2 / 9 / 30 | 7682 | 15.91 | 43.1 | [rama](https://github.com/frangardev/dashces-experimento/tree/run/d-1) · [preview](https://dashces-experimento-g331v4t3f-frangardevs-projects.vercel.app) · [métricas](resultados/d-1/metricas.json) |
| d-2 | D · `con-mcp` | sí | 4.8 | 0 | 31 / 345 | 34 (7 / 8) | 83 / 1 / 8 / 38 | 8667 | 16.63 | 49.6 | [rama](https://github.com/frangardev/dashces-experimento/tree/run/d-2) · [preview](https://dashces-experimento-ix3l1ufb2-frangardevs-projects.vercel.app) · [métricas](resultados/d-2/metricas.json) |

### Promedio por versión

| Versión | Series | Revisión visual (1–5) | Valores a mano | `no-raw-colors` | `no-arbitrary-values` | `no-default-palette` | `no-style-values` | `prefer-components` | Componentes del sistema | Componentes propios | Posibles duplicados | Costo (US$) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A · `desde-cero` | 2 | 3.10 | 834.0 | 0.0 | 19.5 | 676.5 | 0.0 | 138.0 | 0.0 | 22.0 | 8.0 | 10.80 |
| B · `sin-sistema` | 2 | 3.30 | 13.0 | 0.0 | 6.0 | 0.0 | 0.0 | 7.0 | 30.0 | 30.0 | 12.5 | 15.73 |
| C · `con-sistema` | 2 | 4.00 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 31.5 | 19.5 | 1.5 | 13.71 |
| D · `con-mcp` | 2 | 4.50 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 32.0 | 33.0 | 11.5 | 16.27 |
<!-- resultados:fin -->

**Análisis:** las causas de lo que se ve en las capturas, las conclusiones y los errores que el experimento encontró en dashces 1.0.0 están en [`resultados/analisis-por-pagina.md`](resultados/analisis-por-pagina.md). La revisión manual de los posibles duplicados está en [`resultados/revision-duplicados.md`](resultados/revision-duplicados.md).

**Ojo con la revisión visual de D.** La calificación de D viene de una segunda revisión a ciegas, hecha solo con C y D; la de A, B y C, de la primera. En la segunda, C sacó 4.2 (c-1) y 4.4 (c-2), más que en la primera (3.8 y 4.2). Para comparar C con D, usa la segunda revisión: C 4.3 contra D 4.5 (`resultados/revision-ciega-mcp/resultado.json`).

"Revisión visual" es el promedio (1 a 5) de una calificación a ciegas de las capturas: consistencia, jerarquía, color, espaciado y acabado. "Valores a mano" cuenta los errores de las reglas de `@dashces/eslint-plugin` sobre el código de cada corrida, en todas las versiones. Los posibles duplicados se detectan por nombre o función con una heurística y se revisan a mano.
