// Corre una serie: las 6 páginas de una versión, cada una en una sesión nueva de Claude Code.
//
//   npm run serie -- --version b --n 1
//
// Opciones:
//   --version a|b|c|d    Versión (también acepta el nombre de la rama).
//   --n <número>         Número de serie.
//   --modelo <id>        Modelo fijo (por defecto MODELO_POR_DEFECTO de comun.mjs).
//   --preview <url>      URL del preview de Vercel, si ya se conoce (se puede agregar después en serie.json).
//   --desde <slug>       Retoma una serie interrumpida desde esa página (por ejemplo 03-empresas).
//   --sin-subir          No sube la rama run/<versión>-<n>.
//   --sin-medir          No ejecuta medir.mjs al final.
//   --ignorar-usuario    No se detiene si existen ~/.claude/CLAUDE.md o ~/.claude/skills/.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  CORRIDAS,
  MODELO_POR_DEFECTO,
  RAIZ,
  RESULTADOS,
  SCRIPTS,
  VERSIONES,
  armarPrompt,
  ejecutar,
  escribirJson,
  fallar,
  leerArgumentos,
  leerJson,
  leerPaginas,
  resolverVersion,
} from './comun.mjs';

const args = leerArgumentos();
const version = resolverVersion(args.version);
const n = Number(args.n);
if (!version) fallar('Indica la versión: --version a|b|c|d');
if (!Number.isInteger(n) || n < 1) fallar('Indica el número de serie: --n 1');

const { rama } = VERSIONES[version];
const serie = `${version}-${n}`;
const ramaCorrida = `run/${serie}`;
const dir = path.join(CORRIDAS, serie);
const dirResultados = path.join(RESULTADOS, serie);
const modelo = args.modelo && args.modelo !== true ? args.modelo : MODELO_POR_DEFECTO;
const retomando = Boolean(args.desde && args.desde !== true);
/** Versiones con el servidor MCP dashces en .mcp.json. */
const USA_MCP = version === 'c' || version === 'd';

// Banderas de Claude Code (revisadas con `claude --help` v2.1.347 y https://code.claude.com/docs/en/cli-reference).
// - --setting-sources project: solo la configuración del proyecto, sin la del usuario ni la local.
// - --strict-mcp-config: ignora los MCP de ~/.claude.json, plugins, etc. En C y D se pasa --mcp-config .mcp.json.
// - --permission-mode acceptEdits: aprueba ediciones dentro de la carpeta de la corrida (el directorio de
//   trabajo). En -p, lo que pediría permiso y no está en --allowedTools se niega.
// - --allowedTools: npm y git sin preguntar (Bash o PowerShell), la skill y las herramientas del MCP dashces.
//   La lista es la misma en todas las versiones; en A y B no hay skill ni MCP que usar, y en D no hay skill.
// - --no-session-persistence: cada página es una sesión nueva que no se guarda ni se puede retomar.
const HERRAMIENTAS_PERMITIDAS = [
  'Bash(npm *)',
  'Bash(git *)',
  'PowerShell(npm *)',
  'PowerShell(git *)',
  'Skill',
  'mcp__dashces__*',
];

function banderasClaude(formato) {
  return [
    '-p',
    '--output-format',
    formato,
    ...(formato === 'stream-json' ? ['--verbose'] : []),
    '--model',
    modelo,
    '--setting-sources',
    'project',
    '--strict-mcp-config',
    ...(USA_MCP ? ['--mcp-config', '.mcp.json'] : []),
    '--permission-mode',
    'acceptEdits',
    '--no-session-persistence',
    // Va al final porque acepta varios valores.
    '--allowedTools',
    ...HERRAMIENTAS_PERMITIDAS,
  ];
}

// MCP_TIMEOUT: el MCP de Chromatic puede tardar en arrancar; con el valor por defecto (30 s) la sesión
// empezaba con el servidor "failed" (serie de prueba c-99).
const ENTORNO_CLAUDE = { CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1', MCP_TIMEOUT: '120000' };

function claude(prompt, formato) {
  // El prompt va por stdin para no depender de cómo se escapan los argumentos en Windows.
  return ejecutar('claude', banderasClaude(formato), {
    cwd: dir,
    entrada: prompt,
    env: ENTORNO_CLAUDE,
    silencioso: true,
    permitirFallo: true,
  });
}

/** Separa la salida stream-json en eventos. */
function parsearEventos(stdout) {
  return stdout
    .split('\n')
    .filter((l) => l.trim().startsWith('{'))
    .map((l) => {
      try {
        return JSON.parse(l);
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

/** Commit de main del design system en este momento, para saber si el MCP (que sirve main) cambió. */
async function commitDelDesignSystem() {
  try {
    const r = await fetch('https://api.github.com/repos/frangardev/dashces-ds/commits/main', {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!r.ok) return null;
    const datos = await r.json();
    return { sha: datos.sha, fecha: datos.commit?.committer?.date ?? null };
  } catch {
    return null;
  }
}

// 0. Instrucciones personales que podrían colarse. ~/.claude/skills/synced (skills sincronizadas desde
// claude.ai) no se carga con --setting-sources project (comprobado en la serie de prueba c-99).
const dirUsuario = path.join(os.homedir(), '.claude');
const dirSkills = path.join(dirUsuario, 'skills');
const personales = [
  path.join(dirUsuario, 'CLAUDE.md'),
  ...(fs.existsSync(dirSkills)
    ? fs.readdirSync(dirSkills).filter((n) => n !== 'synced').map((n) => path.join(dirSkills, n))
    : []),
].filter((p) => fs.existsSync(p));
if (personales.length && !args['ignorar-usuario']) {
  fallar(
    `Hay instrucciones personales que se pueden colar en la corrida:\n  ${personales.join('\n  ')}\n` +
      'Renómbralas mientras corre el experimento (ver protocolo.md) o usa --ignorar-usuario.',
  );
}

// 1. Clonar solo la rama de la versión y crear la rama de la corrida.
const repoUrl = ejecutar('git', ['remote', 'get-url', 'origin'], { cwd: RAIZ, silencioso: true }).stdout.trim();
if (!retomando) {
  if (fs.existsSync(dir)) fallar(`Ya existe ${dir}. Bórrala o usa otro --n.`);
  if (fs.existsSync(dirResultados)) fallar(`Ya existe ${dirResultados}. Bórrala o usa otro --n.`);
  fs.mkdirSync(CORRIDAS, { recursive: true });
  console.log(`\n▸ Clonando ${rama} en ${dir}`);
  ejecutar('git', ['clone', '--single-branch', '--branch', rama, repoUrl, dir]);
  ejecutar('git', ['checkout', '-b', ramaCorrida], { cwd: dir });

  // 2. Dependencias (con el lockfile de la rama).
  console.log('\n▸ npm ci');
  ejecutar('npm', ['ci'], { cwd: dir });
} else if (!fs.existsSync(dir)) {
  fallar(`No existe ${dir}; no hay serie que retomar.`);
}

const commitBase = ejecutar('git', ['rev-list', '--max-parents=0', 'HEAD'], { cwd: dir, silencioso: true })
  .stdout.trim()
  .split('\n')
  .pop();
const commitRama = ejecutar('git', ['rev-parse', `origin/${rama}`], { cwd: dir, silencioso: true }).stdout.trim();
const versionClaude = ejecutar('claude', ['--version'], { silencioso: true }).stdout.trim();

const archivoSerie = path.join(dirResultados, 'serie.json');
const datosSerie = leerJson(archivoSerie) ?? {
  serie,
  version: VERSIONES[version].letra,
  rama,
  n,
  ramaCorrida,
  commitRama,
  commitRaiz: commitBase,
  modelo,
  claudeCode: versionClaude,
  node: process.version,
  sistema: `${os.type()} ${os.release()}`,
  banderas: banderasClaude('stream-json'),
  entorno: ENTORNO_CLAUDE,
  // El MCP de la versión C sirve la documentación de main del design system: se anota su commit al
  // empezar y al terminar. Si cambian, el MCP pudo describir algo distinto durante la serie.
  designSystemMain: { inicio: await commitDelDesignSystem(), fin: null },
  preview: args.preview && args.preview !== true ? args.preview : null,
  observaciones: [],
  inicio: new Date().toISOString(),
  fin: null,
  paginas: [],
};
datosSerie.designSystemMain ??= { inicio: null, fin: null };
datosSerie.observaciones ??= [];
escribirJson(archivoSerie, datosSerie);

// 3. Verificación de aislamiento.
if (!retomando) {
  console.log('\n▸ Verificación de aislamiento');
  const pregunta =
    'Antes de empezar, dime qué tienes disponible en esta sesión, sin hacer cambios: ' +
    '1) instrucciones de proyecto o de usuario cargadas (CLAUDE.md, AGENTS.md u otras), con su ruta; ' +
    '2) skills disponibles; 3) servidores MCP conectados y sus herramientas. ' +
    'Si no hay alguno, dilo explícitamente.';
  const r = claude(pregunta, 'stream-json');
  const eventos = parsearEventos(r.stdout);
  const init = eventos.find((e) => e.type === 'system' && e.subtype === 'init') ?? null;
  const resultado = eventos.find((e) => e.type === 'result') ?? null;
  escribirJson(path.join(dirResultados, 'aislamiento-init.json'), init);
  const resumenInit = init
    ? [
        `modelo: ${init.model ?? '?'}`,
        `servidores MCP: ${JSON.stringify(init.mcp_servers ?? [])}`,
        `skills: ${JSON.stringify(init.skills ?? '(no reportado)')}`,
        `comandos: ${JSON.stringify(init.slash_commands ?? '(no reportado)')}`,
        `herramientas: ${(init.tools ?? []).join(', ')}`,
      ].join('\n')
    : '(no llegó el evento system/init)';
  const texto = [
    `Serie ${serie} (${rama}) · ${new Date().toISOString()}`,
    '',
    '## Pregunta',
    pregunta,
    '',
    '## Respuesta',
    resultado?.result ?? `(sin respuesta; código ${r.status})\n${r.stderr}`,
    '',
    '## Evento system/init',
    resumenInit,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(dirResultados, 'aislamiento.txt'), texto, 'utf8');
  console.log(texto);
}

// 4. Páginas, en orden.
const paginas = leerPaginas();
let empezar = 0;
if (retomando) {
  empezar = paginas.findIndex((p) => p.slug === args.desde);
  if (empezar < 0) fallar(`No existe la página ${args.desde}. Opciones: ${paginas.map((p) => p.slug).join(', ')}`);
}

const MAX_INTENTOS = 3;

for (const pagina of paginas.slice(empezar)) {
  console.log(`\n▸ Página ${pagina.slug}: ${pagina.nombre}`);
  const inicio = Date.now();
  const intentos = [];
  let salida;
  for (let intento = 1; intento <= MAX_INTENTOS; intento++) {
    // stream-json guarda cada evento de la sesión (herramientas usadas, lecturas, MCP…); el último
    // evento "result" tiene lo mismo que --output-format json (costo, tokens, turnos).
    const r = claude(armarPrompt(pagina), 'stream-json');
    const eventos = parsearEventos(r.stdout);
    const init = eventos.find((e) => e.type === 'system' && e.subtype === 'init');
    salida = eventos.findLast((e) => e.type === 'result') ?? {
      is_error: true,
      codigo: r.status,
      stderr: r.stderr,
    };
    fs.writeFileSync(path.join(dirResultados, `${pagina.slug}.jsonl`), r.stdout, 'utf8');
    escribirJson(path.join(dirResultados, `${pagina.slug}.json`), salida);

    // En C y D, si el MCP no conectó al arrancar, la página no cuenta: se descartan sus cambios y se repite.
    const mcp = (init?.mcp_servers ?? []).find((s) => s.name === 'dashces');
    const mcpFallo = USA_MCP && mcp?.status !== 'connected';
    intentos.push({ intento, mcpEstado: mcp?.status ?? null, costoUsd: salida.total_cost_usd ?? null });
    if (!mcpFallo) break;
    console.log(`  ⚠ el MCP dashces arrancó como "${mcp?.status ?? 'ausente'}" (intento ${intento} de ${MAX_INTENTOS})`);
    if (intento < MAX_INTENTOS) {
      fs.renameSync(
        path.join(dirResultados, `${pagina.slug}.jsonl`),
        path.join(dirResultados, `${pagina.slug}.intento-${intento}.jsonl`),
      );
      ejecutar('git', ['reset', '--hard', '-q'], { cwd: dir, silencioso: true });
      ejecutar('git', ['clean', '-fdq'], { cwd: dir, silencioso: true });
      await new Promise((r) => setTimeout(r, 30_000));
    } else {
      datosSerie.observaciones.push(`${pagina.slug}: el MCP no conectó en ${MAX_INTENTOS} intentos; se quedó el último.`);
    }
  }

  ejecutar('git', ['add', '-A'], { cwd: dir, silencioso: true });
  ejecutar('git', ['commit', '--allow-empty', '-q', '-m', `Página: ${pagina.nombre}`], { cwd: dir, silencioso: true });
  const commit = ejecutar('git', ['rev-parse', 'HEAD'], { cwd: dir, silencioso: true }).stdout.trim();

  datosSerie.paginas = datosSerie.paginas.filter((p) => p.slug !== pagina.slug);
  datosSerie.paginas.push({
    slug: pagina.slug,
    nombre: pagina.nombre,
    commit,
    error: Boolean(salida.is_error),
    segundos: Math.round((Date.now() - inicio) / 1000),
    intentos,
  });
  escribirJson(archivoSerie, datosSerie);
  console.log(
    salida.is_error
      ? `  ✖ terminó con error (ver resultados/${serie}/${pagina.slug}.json)`
      : `  ✓ ${salida.num_turns ?? '?'} turnos · US$${(salida.total_cost_usd ?? 0).toFixed(2)}`,
  );
}

datosSerie.fin = new Date().toISOString();
datosSerie.designSystemMain.fin = await commitDelDesignSystem();
const { inicio: dsInicio, fin: dsFin } = datosSerie.designSystemMain;
if (dsInicio?.sha && dsFin?.sha && dsInicio.sha !== dsFin.sha) {
  datosSerie.observaciones.push(
    `main del design system cambió durante la serie (${dsInicio.sha.slice(0, 7)} → ${dsFin.sha.slice(0, 7)}): el MCP pudo servir documentación distinta.`,
  );
  console.log('  ⚠ main del design system cambió durante la serie (anotado en serie.json)');
}
escribirJson(archivoSerie, datosSerie);

// 5. Subir la rama de la corrida (Vercel genera su preview).
if (!args['sin-subir']) {
  console.log(`\n▸ Subiendo ${ramaCorrida}`);
  ejecutar('git', ['push', '-u', 'origin', ramaCorrida], { cwd: dir });
}

// 6. Medir.
if (!args['sin-medir']) {
  console.log('\n▸ Midiendo');
  ejecutar(process.execPath, [path.join(SCRIPTS, 'medir.mjs'), '--serie', serie]);
}

console.log(`\n✓ Serie ${serie} terminada. Resultados en resultados/${serie}/`);
