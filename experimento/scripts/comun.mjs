// Utilidades compartidas por correr-serie.mjs, medir.mjs y resumen.mjs.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCRIPTS = path.dirname(fileURLToPath(import.meta.url));
export const EXPERIMENTO = path.resolve(SCRIPTS, '..');
export const RAIZ = path.resolve(EXPERIMENTO, '..');
export const RESULTADOS = path.join(RAIZ, 'resultados');
export const PROMPTS = path.join(EXPERIMENTO, 'prompts');
/** Las corridas viven fuera del repositorio, junto a él. */
export const CORRIDAS = path.resolve(RAIZ, '..', 'corridas');

export const VERSIONES = {
  a: { letra: 'A', rama: 'desde-cero', nombre: 'Desde cero' },
  b: { letra: 'B', rama: 'sin-sistema', nombre: 'Sin sistema' },
  c: { letra: 'C', rama: 'con-sistema', nombre: 'Con sistema' },
  d: { letra: 'D', rama: 'con-mcp', nombre: 'Con MCP' },
};

export const MODELO_POR_DEFECTO = 'claude-opus-5-5';

/** Lee `--clave valor` y `--bandera` de la línea de comandos. */
export function leerArgumentos(argv = process.argv.slice(2)) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const actual = argv[i];
    if (!actual.startsWith('--')) continue;
    const clave = actual.slice(2);
    const siguiente = argv[i + 1];
    if (siguiente === undefined || siguiente.startsWith('--')) {
      args[clave] = true;
    } else {
      args[clave] = siguiente;
      i++;
    }
  }
  return args;
}

/** Normaliza la versión: acepta "a", "A" o el nombre de la rama. */
export function resolverVersion(valor) {
  if (!valor || valor === true) return null;
  const v = String(valor).toLowerCase();
  if (VERSIONES[v]) return v;
  const porRama = Object.entries(VERSIONES).find(([, info]) => info.rama === v);
  return porRama ? porRama[0] : null;
}

export function fallar(mensaje) {
  console.error(`\n✖ ${mensaje}`);
  process.exit(1);
}

const esWindows = process.platform === 'win32';

function citarParaCmd(arg) {
  if (/^[\w@./:=,+-]+$/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '\\"')}"`;
}

/**
 * Ejecuta un comando y espera a que termine. `npm`/`npx` en Windows son .cmd y
 * necesitan shell; el resto se ejecuta directo.
 */
export function ejecutar(comando, args = [], opciones = {}) {
  const { cwd, entrada, env, silencioso = false, permitirFallo = false } = opciones;
  const usarShell = esWindows && ['npm', 'npx'].includes(comando);
  const resultado = spawnSync(
    usarShell ? [comando, ...args.map(citarParaCmd)].join(' ') : comando,
    usarShell ? [] : args,
    {
      cwd,
      input: entrada,
      env: { ...process.env, ...env },
      shell: usarShell,
      encoding: 'utf8',
      maxBuffer: 256 * 1024 * 1024,
      stdio: [entrada === undefined ? 'inherit' : 'pipe', silencioso ? 'pipe' : 'pipe', 'pipe'],
    },
  );
  if (!silencioso) {
    if (resultado.stdout) process.stdout.write(resultado.stdout);
    if (resultado.stderr) process.stderr.write(resultado.stderr);
  }
  if (resultado.error) throw resultado.error;
  if (resultado.status !== 0 && !permitirFallo) {
    fallar(`Falló: ${comando} ${args.join(' ')} (código ${resultado.status})`);
  }
  return resultado;
}

/** Inicia un proceso en segundo plano (por ejemplo `next start`). */
export function iniciar(comando, args, opciones = {}) {
  const usarShell = esWindows && ['npm', 'npx'].includes(comando);
  return spawn(usarShell ? [comando, ...args.map(citarParaCmd)].join(' ') : comando, usarShell ? [] : args, {
    cwd: opciones.cwd,
    env: { ...process.env, ...opciones.env },
    shell: usarShell,
    stdio: 'pipe',
  });
}

/** Termina un proceso y sus hijos. */
export function detener(proceso) {
  if (!proceso || proceso.exitCode !== null) return;
  if (esWindows) {
    spawnSync('taskkill', ['/pid', String(proceso.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    proceso.kill('SIGTERM');
  }
}

export function leerJson(archivo, porDefecto = null) {
  if (!fs.existsSync(archivo)) return porDefecto;
  return JSON.parse(fs.readFileSync(archivo, 'utf8'));
}

export function escribirJson(archivo, datos) {
  fs.mkdirSync(path.dirname(archivo), { recursive: true });
  fs.writeFileSync(archivo, JSON.stringify(datos, null, 2) + '\n', 'utf8');
}

/**
 * Páginas del experimento, en orden, leídas de prompts/0N-*.md.
 * El título sale de "# Página: …" y la ruta de "Ruta: `…`".
 */
export function leerPaginas() {
  return fs
    .readdirSync(PROMPTS)
    .filter((f) => /^0[1-9]-.+\.md$/.test(f))
    .sort()
    .map((archivo) => {
      const contenido = fs.readFileSync(path.join(PROMPTS, archivo), 'utf8');
      const nombre = contenido.match(/^#\s*Página:\s*(.+)$/m)?.[1].trim() ?? archivo;
      const ruta = contenido.match(/^Ruta:\s*`([^`]+)`/m)?.[1] ?? null;
      // Para rutas dinámicas se usa el ejemplo que da el prompt: "(por ejemplo `/oportunidades/opp-001`)".
      const ejemplo = contenido.match(/por ejemplo\s*`([^`]+)`/)?.[1] ?? null;
      const rutaCaptura = ruta && ruta.includes('[') ? ejemplo : ruta;
      return { slug: archivo.replace(/\.md$/, ''), archivo, nombre, ruta, rutaCaptura, contenido };
    });
}

/** Arma el prompt de una página con plantilla.md y 00-contexto.md. */
export function armarPrompt(pagina) {
  const plantilla = fs.readFileSync(path.join(PROMPTS, 'plantilla.md'), 'utf8');
  const contexto = fs.readFileSync(path.join(PROMPTS, '00-contexto.md'), 'utf8').trim();
  return plantilla
    .replace('{nombre}', pagina.nombre)
    .replace('{contenido de 00-contexto.md}', contexto)
    .replace('{contenido del archivo de la página}', pagina.contenido.trim());
}

/** URL web del repositorio (https://github.com/usuario/repo) a partir del remoto origin. */
export function urlDelRepositorio() {
  const r = spawnSync('git', ['remote', 'get-url', 'origin'], { cwd: RAIZ, encoding: 'utf8' });
  const remoto = (r.stdout || '').trim();
  if (!remoto) return null;
  return remoto
    .replace(/^git@github\.com:/, 'https://github.com/')
    .replace(/\.git$/, '');
}

/** Recorre una carpeta y devuelve los archivos que cumplen `filtro`, saltando las carpetas ignoradas. */
export function listarArchivos(dir, filtro, ignorar = new Set(['node_modules', '.next', '.git'])) {
  const salida = [];
  const visitar = (actual) => {
    for (const entrada of fs.readdirSync(actual, { withFileTypes: true })) {
      if (ignorar.has(entrada.name)) continue;
      const completo = path.join(actual, entrada.name);
      if (entrada.isDirectory()) visitar(completo);
      else if (filtro(completo)) salida.push(completo);
    }
  };
  visitar(dir);
  return salida;
}

export function relativa(dir, archivo) {
  return path.relative(dir, archivo).split(path.sep).join('/');
}
