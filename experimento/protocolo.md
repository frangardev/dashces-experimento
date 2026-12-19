# Protocolo del experimento

## Pregunta

¿Cambia la consistencia de la interfaz que construye una IA cuando el proyecto tiene un design system, y cuando además tiene la capa que le explica cómo usarlo?

## Versiones

| Versión | Rama | Qué tiene |
| --- | --- | --- |
| A | `desde-cero` | Next.js + datos |
| B | `sin-sistema` | A + `@dashces/ui` y `@dashces/tokens` 1.0.0 instalados |
| C | `con-sistema` | B + `AGENTS.md`, skill, `DESIGN.md`, MCP y `@dashces/eslint-plugin` |
| D | `con-mcp` | C sin la skill: `AGENTS.md` y `DESIGN.md` mandan a consultar el sistema solo con el MCP |

La diferencia entre B y C es solo la capa para la IA. D se agregó después de medir A, B y C, por el hallazgo descrito en [El MCP no se usó en C](#el-mcp-no-se-usó-en-c). En B, el paquete trae tipos, JSDoc y la metadata exportada dentro de `node_modules`, como cualquier paquete publicado. Si en una corrida de B la IA lee `node_modules` para entender los componentes, se anota como observación.

## Qué se mantiene igual

- Las mismas 6 páginas, en el mismo orden: Hoy, Métricas, Empresas, Pipeline, Detalle de oportunidad y Proyectos. Proyectos es la prueba de generalización: va al final y reutiliza lo construido.
- El mismo prompt por página: `prompts/plantilla.md` con `00-contexto.md` más el archivo de la página. Los prompts no mencionan el design system ni el experimento.
- El mismo modelo y la misma configuración en todas las corridas. Se anota en `resultados/<serie>/serie.json`.
- Los mismos datos (`data/`) y la misma fecha de hoy (15 de enero de 2027).
- Sin correcciones a mano entre páginas.

## Una serie

Una serie es una versión construida completa: las 6 páginas, una tras otra, cada página en una **sesión nueva** de Claude Code. El único contexto entre páginas es el código que quedó en el repo. Se hacen 2 o 3 series por versión.

`npm run serie -- --version b --n 1` ejecuta `scripts/correr-serie.mjs`:

1. Clona solo la rama de la versión (`git clone --single-branch`) en `../corridas/<versión>-<n>`, fuera de esta carpeta, y crea la rama `run/<versión>-<n>`.
2. `npm install`.
3. **Verificación de aislamiento:** antes de la primera página, le pregunta a Claude Code qué instrucciones de proyecto, skills y servidores MCP tiene disponibles, y guarda la respuesta en `resultados/<serie>/aislamiento.txt`. En A y B no debe haber ninguno; en C, solo los del proyecto.
4. Por cada página, en orden:
   - Arma el prompt con la plantilla.
   - Corre Claude Code en modo headless (`-p`) con salida JSON y estas condiciones:
     - Modelo fijo.
     - Memoria automática apagada (`CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`).
     - Solo la configuración del proyecto (`--setting-sources project`).
     - Solo los servidores MCP indicados (`--strict-mcp-config`, más `--mcp-config .mcp.json` únicamente en C).
     - Permisos para editar archivos y correr npm y git sin preguntar, limitados a la carpeta de la corrida.
     
     Antes de escribir el script, revisa las banderas exactas en la documentación oficial de Claude Code.
   - Guarda la salida JSON (tokens, costo, duración y turnos) en `resultados/<serie>/<página>.json`.
   - Hace commit de la página en la rama de la corrida.
5. Sube la rama `run/<versión>-<n>`.
6. Ejecuta `medir.mjs`.

Antes de la primera serie, revisa que no haya instrucciones personales que se cuelen: `~/.claude/CLAUDE.md` y `~/.claude/skills/`. Si existen, renómbralos mientras corre el experimento.

## Qué se mide

`scripts/medir.mjs` analiza la carpeta de una corrida y escribe `resultados/<serie>/metricas.json`:

| Métrica | Cómo |
| --- | --- |
| Valores escritos a mano | Las reglas de `@dashces/eslint-plugin` (instalado en `main`, no en la corrida) sobre el código de la app, en todas las versiones. Conteo por regla: `no-raw-colors`, `no-arbitrary-values`, `no-default-palette`, `no-style-values`, `prefer-components` |
| Uso del sistema | Importaciones de `@dashces/ui`: componentes distintos usados y número total de usos |
| Componentes propios | Archivos de componentes que creó la IA y cuántos duplican un componente del sistema (por nombre o por función) |
| Compila | Resultado de `npm run build` |
| Tamaño | Líneas de código de la app (sin `data/` ni `node_modules`) |
| Costo | Tokens, costo y duración por página, de la salida JSON |
| Capturas | Playwright a 1440×900 de cada ruta con `next start`, en `resultados/<serie>/capturas/` |

En A, la reutilización se mide contra los componentes que la propia IA creó en las páginas anteriores de la serie.

`scripts/resumen.mjs` junta todas las series en `resultados/resumen.csv` y actualiza la tabla de resultados del README, con enlaces a la rama de cada corrida, su preview y sus métricas.

## Revisión visual a ciegas

Las reglas de `@dashces/eslint-plugin` miden "valores escritos a mano", pero en C la IA tiene esas mismas reglas y su `AGENTS.md` le pide corregir todos los errores: C tiende a 0 por cómo está armada. Esa métrica no basta para comparar la calidad visual, así que, cuando todas las series estén medidas, se califican las capturas sin saber de qué versión es cada una:

1. `npm run revision:preparar` copia las capturas de todas las series a `resultados/revision-ciega/` con un código al azar por serie (por ejemplo `S3F2A`), en orden al azar, y crea la galería `index.html` y la hoja `calificaciones.csv`. La clave código → serie queda en `.clave.json` y no se abre hasta terminar.
2. Se califica cada serie del 1 al 5, mirando sus 6 páginas juntas, en cinco criterios:

   | Criterio | Pregunta |
   | --- | --- |
   | `consistencia` | ¿Las 6 páginas se sienten del mismo producto? Mismos patrones para lo mismo |
   | `jerarquia` | ¿Se entiende de un vistazo qué es lo más importante y en qué orden leer? |
   | `color` | ¿El color se usa con intención y con moderación? |
   | `espaciado` | ¿Márgenes, separaciones y alineaciones son parejos? |
   | `acabado` | ¿Se ve como un producto terminado? Nada roto, cortado o desbordado |

3. `npm run revision:revelar` revela la clave y guarda las calificaciones en `resultados/<serie>/revision.json`. `npm run resumen` agrega el promedio a la tabla del README.

Limitación: la versión A se reconoce por su estilo (no usa el tema de dashces), así que la revisión es ciega sobre todo entre B y C. Las series de una misma versión no se distinguen entre sí.

## Notas de la configuración

Decisiones tomadas al preparar el repositorio (15 de diciembre de 2026) que pueden afectar los resultados:

- **MCP en `main`.** `.mcp.json` de `con-sistema` apunta al Storybook de `main` del design system: `https://main--6b1d6a55b8c116bd1e6df473.chromatic.com/mcp` (no hay rama `v1` en Chromatic). Si `main` avanza, el MCP puede describir componentes distintos a los de `@dashces/ui@1.0.0`. Para detectarlo, cada serie anota en `serie.json` el commit de `main` del design system al empezar y al terminar (`designSystemMain`); si cambia, lo agrega a `observaciones`. Durante el experimento no se publican cambios en `main` del design system.
- **Instalación del design system.** El tag `v1.0.0` no tiene README en la raíz; la rama `sin-sistema` sigue la sección "Instalación" del README de `main` del design system, que coincide con el README publicado de `@dashces/ui@1.0.0`.
- **`AGENTS.md` de Next.js apagado.** Next.js 16.5 crea un `AGENTS.md` con instrucciones para IAs al generar el proyecto y lo vuelve a escribir cada vez que corre `next dev`. Se quitó y se puso `agentRules: false` en `next.config.ts` (en `base`, y por lo tanto en las tres versiones) para que no aparezca a media corrida. En C, el único `AGENTS.md` es el del design system.
- **Versiones fijadas.** Next.js 16.5.1, React 19.3.1, Tailwind CSS 4.3.3; `@dashces/ui`, `@dashces/tokens` y `@dashces/eslint-plugin` 1.0.0. Las corridas instalan con `npm ci` sobre el `package-lock.json` de cada rama.
- **Banderas de Claude Code** (revisadas con `claude --help` 2.1.347 y la [referencia de la CLI](https://code.claude.com/docs/en/cli-reference)):
  - `-p --output-format stream-json --verbose --model <modelo> --setting-sources project --strict-mcp-config --permission-mode acceptEdits --no-session-persistence`, más `--mcp-config .mcp.json` solo en C.
  - `--allowedTools "Bash(npm *)" "Bash(git *)" "PowerShell(npm *)" "PowerShell(git *)" Skill "mcp__dashces__*"`: la misma lista en todas las versiones (en A y B no hay skill ni MCP que usar, y en D no hay skill). `acceptEdits` solo aprueba ediciones dentro de la carpeta de la corrida; en modo `-p`, lo que pediría permiso y no está en la lista se niega.
  - Variables de entorno `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` y `MCP_TIMEOUT=120000`. En la serie de prueba (`c-99`), con el tiempo de espera por defecto de 30 s el MCP empezó como `failed` y Claude lo tuvo que reconectar.
  - Los comandos que no son npm ni git (`node -e`, `sed`, `grep` por Bash) se niegan; Claude sigue con las herramientas de lectura. Se cuentan por página en `metricas.json` (`permisosNegados`). En `c-99` fueron de 2 a 8 por página.
  - Las skills que trae Claude Code (`dataviz`, `code-review`, `run`…) están disponibles en todas las versiones; las skills sincronizadas de `~/.claude/skills/synced` no se cargaron con `--setting-sources project`.
  - El prompt se pasa por la entrada estándar.
  - Cada página guarda la sesión completa en `resultados/<serie>/<página>.jsonl` (stream-json) y el resultado final en `<página>.json`. Con eso `medir.mjs` cuenta qué herramientas usó la IA (`herramientas` en `metricas.json`): llamadas al MCP, uso de la skill, lecturas de `DESIGN.md` y `AGENTS.md`, y consultas a `node_modules/@dashces` (la observación de B).
  - En C, si el MCP no conecta al arrancar una página (`system/init`), se descartan los cambios de esa página y se repite, hasta 3 intentos; los intentos quedan en `serie.json`.
  - La documentación no aclara si `--setting-sources project` excluye `~/.claude/CLAUDE.md` y `~/.claude/skills/`, por eso `correr-serie.mjs` se detiene si los encuentra (salvo `~/.claude/skills/synced`, que se comprobó que no se carga), y la verificación de aislamiento guarda también el evento `system/init` (`aislamiento-init.json`).
- **Nombres.** La serie `<versión>-<n>` usa la letra de la versión: `a-1`, `b-2`, `c-1`. Su carpeta de corrida es `../corridas/<versión>-<n>`, su rama `run/<versión>-<n>` y sus resultados `resultados/<versión>-<n>/`.
- **Preview de Vercel.** El repositorio no está conectado a Vercel: subir una rama no genera un preview. Al terminar el experimento (19 de diciembre de 2026) cada corrida se publicó desde su carpeta con la CLI de Vercel, en un solo proyecto (`dashces-experimento`): `vercel link --project dashces-experimento` y `vercel deploy`. El primer despliegue (a-1) quedó como producción del proyecto (`dashces-experimento.vercel.app`) y los otros siete como previews. Se desactivó la autenticación de Vercel en ese proyecto para que los previews se abran sin cuenta. La URL de cada despliegue está en el campo `preview` de `serie.json` (también se puede pasar con `--preview <url>` a `correr-serie.mjs`), y `npm run resumen` la pone en la tabla.
- **Medición.**
  - `medir.mjs` corre las reglas con `allowInlineConfig: false`, para que un `eslint-disable` en la corrida no oculte valores escritos a mano. Los `eslint-disable` se cuentan aparte (`desactivaciones`).
  - "Duplica un componente del sistema" es una heurística (nombre igual o palabra clave de función, por ejemplo `MetricCard` → `StatCard`) y se revisa a mano.
  - "Reutilizados" son los componentes propios a los que llegan por importaciones dos o más páginas (o un layout).
  - Las capturas se toman a 1440×900: una del viewport (`<página>.png`) y otra de la página completa (`<página>-completa.png`). La página de detalle usa `/oportunidades/opp-001`.

## El MCP no se usó en C

Hallazgo al revisar las series c-1 y c-2 (18 de diciembre de 2026), después de medirlas y de la revisión a ciegas.

- **El MCP funcionó.** En las 12 páginas de C, el evento `system/init` muestra el servidor `dashces` como `connected` al primer intento, con sus 3 herramientas (`docs-list`, `docs-show`, `docs-show-story`).
- **No se llamó nunca.** Cero llamadas a `mcp__dashces__*` en las 12 sesiones, y la IA no lo menciona en ninguna parte de su texto.
- **Usó la skill en su lugar.** La invocó en 11 de las 12 páginas (todas menos Proyectos en c-1) y después leyó sus referencias por componente: 12 lecturas en c-1 y 13 en c-2.

Por qué:

1. `AGENTS.md` ofrece las dos fuentes como equivalentes: "con el servidor MCP `dashces` (…) **o** con la skill `dashces`".
2. La skill trae lo mismo en archivos locales: una referencia por componente (31) con cuándo usarlo y cuándo no, props y enlaces a las stories, más patrones, tokens y lint. `DESIGN.md` también apunta a esas referencias. Leer un archivo local resuelve lo que el MCP resolvería.
3. La skill no menciona el MCP: una vez cargada, nada lleva a consultarlo.

Consecuencia: en C se midió `AGENTS.md` + skill + `DESIGN.md` + lint. Las diferencias entre B y C no se pueden atribuir al MCP. Para medirlo se agregó la versión D.

## Versión D: solo MCP

`con-mcp` sale de `con-sistema` con tres cambios y nada más:

- Se quitó la skill (`.claude/skills/dashces/`).
- `AGENTS.md` manda a consultar los componentes solo con el MCP: `docs-list` para ver qué hay, `docs-show` para la documentación de cada uno y `docs-show-story` para un ejemplo.
- `DESIGN.md`, en lugar de apuntar a las referencias de la skill, da el id del MCP de cada componente (`docs-show` con id `base-button`, por ejemplo) y el de los patrones (`patrones`). `TextureDefs` no tiene entrada propia en el MCP; se explica en las de `PieChart` y `FunnelChart`.

Antes de crear la rama se comprobó que el MCP sirve lo que daba la skill: cuándo usar y cuándo no, props, stories y patrones. Lo que la skill tenía aparte de las fichas (tokens, temas y reglas de lint) ya está en `DESIGN.md`.

Se corre igual que las demás: `npm run serie -- --version d --n 1`. Usa las mismas banderas que C, incluidos `--mcp-config .mcp.json` y el reintento si el MCP no conecta. Comparaciones:

- **C contra D:** skill contra MCP, con todo lo demás igual.
- **B contra D:** el efecto de la capa para la IA cuando la documentación llega solo por el MCP.

Revisión visual: una segunda revisión a ciegas solo con C y D, para no tocar la primera:

```sh
npm run revision:preparar -- --nombre mcp --series c-1,c-2,d-1,d-2
npm run revision:revelar -- --nombre mcp
```

Guarda `resultados/<serie>/revision-mcp.json` en las cuatro series. Las de D, que no tenían revisión, también reciben `revision.json` para la tabla del README. En la tabla, C conserva la calificación de la primera revisión; la segunda sirve para comparar C y D en la misma sesión de calificación.

## Fase 2 (opcional)

Con la versión C: comparar "implementa este diseño" a partir de una captura contra el mismo pedido con el link de Figma por MCP.
