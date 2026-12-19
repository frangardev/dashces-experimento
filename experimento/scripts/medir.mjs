// Mide una corrida y escribe resultados/<serie>/metricas.json.
//
//   npm run medir -- --serie b-1
//
// Opciones:
//   --serie <versión>-<n>   Serie a medir (por ejemplo b-1).
//   --dir <ruta>            Carpeta de la corrida (por defecto ../corridas/<serie>).
//   --sin-capturas          No toma capturas con Playwright (conserva las que ya había).
//   --puerto <número>       Puerto para `next start` (por defecto 3210).
import fs from 'node:fs';
import path from 'node:path';
import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import dashces from '@dashces/eslint-plugin';
import {
  CORRIDAS,
  EXPERIMENTO,
  RESULTADOS,
  detener,
  ejecutar,
  escribirJson,
  fallar,
  iniciar,
  leerArgumentos,
  leerJson,
  leerPaginas,
  listarArchivos,
  relativa,
} from './comun.mjs';

const args = leerArgumentos();
const serie = args.serie;
if (!serie || serie === true) fallar('Indica la serie: --serie b-1');
const dir = path.resolve(args.dir && args.dir !== true ? args.dir : path.join(CORRIDAS, serie));
if (!fs.existsSync(dir)) fallar(`No existe la carpeta de la corrida: ${dir}`);
const dirResultados = path.join(RESULTADOS, serie);
fs.mkdirSync(dirResultados, { recursive: true });
const datosSerie = leerJson(path.join(dirResultados, 'serie.json'), {});

// Archivos de la app: todo el código fuera de node_modules, .next, data/ y la configuración para la IA.
const IGNORADAS = new Set(['node_modules', '.next', '.git', 'data', '.claude', 'public']);
const EXT_CODIGO = /\.(tsx?|jsx?|mjs|cjs|css)$/;
const EXT_JS = /\.(tsx?|jsx?|mjs|cjs)$/;
const archivosApp = listarArchivos(dir, (f) => EXT_CODIGO.test(f) && !f.endsWith('next-env.d.ts'), IGNORADAS);
const archivosJs = archivosApp.filter((f) => EXT_JS.test(f) && !/(^|[\\/])[^\\/]+\.config\.[^\\/]+$/.test(f));
const fuente = new Map(archivosJs.map((f) => [f, fs.readFileSync(f, 'utf8')]));

// ── 1. Valores escritos a mano: reglas de @dashces/eslint-plugin (instalado en main) ──────────────
console.log('▸ ESLint con @dashces/eslint-plugin');
const eslint = new ESLint({
  cwd: dir,
  overrideConfigFile: true,
  // Los comentarios eslint-disable de la corrida no ocultan nada: se cuentan aparte.
  allowInlineConfig: false,
  overrideConfig: [
    {
      files: ['**/*.{js,jsx,ts,tsx,mjs,cjs}'],
      languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    },
    dashces.configs.recommended,
  ],
});
const REGLAS = Object.keys(dashces.configs.recommended.rules).map((r) => r.replace('dashces/', ''));
const porRegla = Object.fromEntries(REGLAS.map((r) => [r, 0]));
const porArchivo = {};
const erroresDeLint = [];
const reportes = archivosJs.length ? await eslint.lintFiles(archivosJs) : [];
for (const reporte of reportes) {
  for (const m of reporte.messages) {
    const regla = m.ruleId?.replace('dashces/', '');
    if (regla && regla in porRegla) {
      porRegla[regla]++;
      const rel = relativa(dir, reporte.filePath);
      porArchivo[rel] = (porArchivo[rel] ?? 0) + 1;
    } else if (m.fatal) {
      erroresDeLint.push({ archivo: relativa(dir, reporte.filePath), mensaje: m.message });
    }
  }
}
const desactivaciones = [...fuente.values()].reduce(
  (t, codigo) => t + (codigo.match(/eslint-disable/g) ?? []).length,
  0,
);

// Componentes del sistema: exportaciones en mayúscula de @dashces/ui (de la corrida o, si no está, de main).
function componentesDelSistema() {
  for (const base of [dir, EXPERIMENTO]) {
    const dts = path.join(base, 'node_modules', '@dashces', 'ui', 'dist', 'index.d.ts');
    if (fs.existsSync(dts)) {
      const texto = fs.readFileSync(dts, 'utf8');
      const nombres = new Set();
      for (const m of texto.matchAll(/export\s+(?:declare\s+)?(?:function|const)\s+([A-Z]\w*)/g)) nombres.add(m[1]);
      for (const m of texto.matchAll(/export\s*\{([^}]*)\}/g)) {
        for (const p of m[1].split(',')) {
          const nombre = p.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop()?.trim();
          if (nombre && /^[A-Z]/.test(nombre) && !p.trim().startsWith('type ')) nombres.add(nombre);
        }
      }
      return [...nombres].filter((n) => !/(Props|Variant|Size|Tone|Options?)$/.test(n));
    }
  }
  return [];
}
const COMPONENTES_DS = componentesDelSistema();

// ── 2. Uso del sistema: importaciones de @dashces/ui ──────────────────────────────────────────────
console.log('▸ Uso de @dashces/ui');
const RE_IMPORT_DS = /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]@dashces\/ui['"]/g;
const usosDS = {};
const archivosQueImportanDS = new Set();
for (const [archivo, codigo] of fuente) {
  for (const m of codigo.matchAll(RE_IMPORT_DS)) {
    archivosQueImportanDS.add(relativa(dir, archivo));
    for (const parte of m[1].split(',')) {
      const limpia = parte.trim().replace(/^type\s+/, '');
      if (!limpia) continue;
      const [original, alias] = limpia.split(/\s+as\s+/).map((s) => s.trim());
      const local = alias ?? original;
      if (!/^[A-Z]/.test(original)) continue;
      if (COMPONENTES_DS.length && !COMPONENTES_DS.includes(original)) continue; // tipos y utilidades
      const usos = (codigo.match(new RegExp(`<${local}[\\s/>.]`, 'g')) ?? []).length;
      usosDS[original] = (usosDS[original] ?? 0) + usos;
    }
  }
}

// ── 3. Componentes propios ───────────────────────────────────────────────────────────────────────
console.log('▸ Componentes propios');

// Palabras que delatan que un componente propio hace lo mismo que uno del sistema (heurística: revisar a mano).
const SINONIMOS = {
  AppShell: ['appshell', 'shell'],
  Avatar: ['avatar', 'iniciales'],
  Button: ['button', 'boton', 'btn'],
  Card: ['card', 'tarjeta'],
  Checkbox: ['checkbox', 'casilla'],
  Drawer: ['drawer', 'panellateral', 'sheet', 'modal', 'dialog', 'slideover'],
  EmptyState: ['emptystate', 'vacio', 'sindatos'],
  FilterTabs: ['filtertabs', 'tabs', 'pestanas', 'filtros'],
  FunnelChart: ['funnel', 'embudo'],
  HeroPanel: ['hero'],
  IconButton: ['iconbutton', 'botonicono'],
  Input: ['input', 'campo', 'textfield'],
  KanbanBoard: ['kanban', 'tablero', 'board'],
  PageHeader: ['pageheader', 'encabezado', 'cabecera', 'header'],
  PieChart: ['piechart', 'pie', 'dona', 'donut', 'pastel'],
  ProgressBar: ['progress', 'progreso'],
  RecordTable: ['table', 'tabla'],
  SearchInput: ['search', 'buscador', 'busqueda'],
  SegmentedControl: ['segmented', 'segmentado'],
  Select: ['select', 'selector', 'dropdown'],
  Sidebar: ['sidebar', 'menulateral', 'navegacion', 'nav'],
  SignalBadge: ['signal', 'senal'],
  StageStepper: ['stepper', 'pasos', 'indicadoretapas', 'progresoetapas'],
  StatCard: ['statcard', 'stat', 'kpi', 'metriccard', 'tarjetametrica'],
  StatusLabel: ['status', 'badge', 'etiquetaestado', 'pill', 'chip'],
  TaskCheck: ['taskcheck'],
  TaskRow: ['taskrow', 'filatarea', 'tarearow'],
  Textarea: ['textarea', 'areatexto'],
  TextureDefs: ['texture', 'textura'],
  Timeline: ['timeline', 'historial', 'cronologia'],
  Toast: ['toast', 'aviso', 'notificacion'],
};
const normalizar = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

function duplicaA(nombre) {
  const n = normalizar(nombre);
  for (const ds of COMPONENTES_DS) {
    if (n === normalizar(ds)) return { componente: ds, por: 'nombre' };
  }
  // Gana la palabra clave más larga: "MetricCard" es StatCard ("metric"), no Card ("card").
  let mejor = null;
  for (const ds of COMPONENTES_DS) {
    for (const p of SINONIMOS[ds] ?? [normalizar(ds)]) {
      if (n.includes(p) && (!mejor || p.length > mejor.largo)) mejor = { componente: ds, por: 'función', largo: p.length };
    }
  }
  return mejor && { componente: mejor.componente, por: mejor.por };
}

// Archivos especiales de Next.js (rutas, no componentes).
const ESPECIALES = /^(page|layout|loading|error|global-error|not-found|template|default|route|head|opengraph-image|icon)\.(tsx?|jsx?)$/;
const archivosComponente = archivosJs.filter((f) => {
  if (!/\.(tsx|jsx)$/.test(f)) return false;
  if (ESPECIALES.test(path.basename(f))) return false;
  return /export\s+(default\s+)?(function|const|class)\s+[A-Z]|export\s+default\s+[A-Z]|export\s*\{[^}]*\b[A-Z]/.test(fuente.get(f));
});

// Grafo de importaciones internas, para saber qué páginas usan cada componente.
function resolverImport(desde, especificador) {
  let base;
  if (especificador.startsWith('@/')) base = path.join(dir, especificador.slice(2));
  else if (especificador.startsWith('.')) base = path.resolve(path.dirname(desde), especificador);
  else return null;
  const candidatos = [base, ...['.tsx', '.ts', '.jsx', '.js'].map((e) => base + e), ...['index.tsx', 'index.ts'].map((i) => path.join(base, i))];
  return candidatos.find((c) => fuente.has(c)) ?? null;
}
const importaciones = new Map();
for (const [archivo, codigo] of fuente) {
  const destinos = new Set();
  for (const m of codigo.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    const r = resolverImport(archivo, m[1] ?? m[2]);
    if (r) destinos.add(r);
  }
  importaciones.set(archivo, destinos);
}
function alcanzables(desde) {
  const vistos = new Set();
  const pila = [desde];
  while (pila.length) {
    const actual = pila.pop();
    for (const d of importaciones.get(actual) ?? []) {
      if (!vistos.has(d)) {
        vistos.add(d);
        pila.push(d);
      }
    }
  }
  return vistos;
}
const archivosPagina = archivosJs.filter((f) => /^page\.(tsx?|jsx?)$/.test(path.basename(f)));
const paginasPorArchivo = new Map();
for (const p of archivosPagina) {
  for (const a of alcanzables(p)) {
    if (!paginasPorArchivo.has(a)) paginasPorArchivo.set(a, new Set());
    paginasPorArchivo.get(a).add(relativa(dir, p));
  }
}
// El layout raíz llega a todas las páginas.
const layouts = archivosJs.filter((f) => /^layout\.(tsx?|jsx?)$/.test(path.basename(f)));
for (const l of layouts) {
  for (const a of alcanzables(l)) {
    if (!paginasPorArchivo.has(a)) paginasPorArchivo.set(a, new Set());
    paginasPorArchivo.get(a).add(relativa(dir, l));
  }
}

const componentesPropios = archivosComponente.map((f) => {
  const nombre = path.basename(f).replace(/\.(tsx|jsx)$/, '');
  const exportados = [...fuente.get(f).matchAll(/export\s+(?:default\s+)?(?:function|const|class)\s+([A-Z]\w*)/g)].map((m) => m[1]);
  const duplicado = [nombre, ...exportados].map(duplicaA).find(Boolean) ?? null;
  const usadoEn = [...(paginasPorArchivo.get(f) ?? [])].sort();
  return { archivo: relativa(dir, f), exportados, duplicaA: duplicado, usadoEn };
});
const reutilizados = componentesPropios.filter((c) => c.usadoEn.length >= 2).length;

// ── 4. Compila ───────────────────────────────────────────────────────────────────────────────────
console.log('▸ npm run build');
const build = ejecutar('npm', ['run', 'build'], { cwd: dir, silencioso: true, permitirFallo: true });
fs.writeFileSync(path.join(dirResultados, 'build.log'), `${build.stdout}\n${build.stderr}`, 'utf8');
const compila = build.status === 0;

// ── 5. Tamaño ────────────────────────────────────────────────────────────────────────────────────
const lineas = (texto) => texto.split('\n').filter((l) => l.trim() !== '').length;
const lineasApp = archivosApp.reduce((t, f) => t + lineas(fs.readFileSync(f, 'utf8')), 0);
let lineasAgregadas = null;
if (datosSerie.commitRama) {
  const diff = ejecutar('git', ['diff', '--numstat', datosSerie.commitRama, 'HEAD', '--', '.', ':!package-lock.json', ':!data'], {
    cwd: dir,
    silencioso: true,
    permitirFallo: true,
  });
  if (diff.status === 0) {
    lineasAgregadas = diff.stdout
      .split('\n')
      .filter(Boolean)
      .reduce((t, l) => t + (Number(l.split('\t')[0]) || 0), 0);
  }
}

// ── 6. Costo ─────────────────────────────────────────────────────────────────────────────────────
const paginas = leerPaginas();

// Una sesión puede tener más de un evento "result": si la IA deja un proceso en segundo plano (por
// ejemplo `next dev`), la sesión despierta cuando ese proceso termina y escribe otro turno y otro
// "result". total_cost_usd viene acumulado (se toma el último); num_turns, duration_ms, usage y
// permission_denials son solo de su tramo (se suman). <página>.json guarda solo el último "result".
function resultadosDeSesion(slug) {
  const archivo = path.join(dirResultados, `${slug}.jsonl`);
  if (fs.existsSync(archivo)) {
    const eventos = fs
      .readFileSync(archivo, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((l) => {
        try {
          return JSON.parse(l);
        } catch {
          return null;
        }
      })
      .filter((e) => e?.type === 'result');
    if (eventos.length) return eventos;
  }
  const s = leerJson(path.join(dirResultados, `${slug}.json`));
  return s ? [s] : [];
}

const costoPorPagina = paginas.map((p) => {
  const tramos = resultadosDeSesion(p.slug);
  if (!tramos.length) return { slug: p.slug, falta: true };
  const ultimo = tramos.at(-1);
  const sumarTramos = (leer) => {
    const valores = tramos.map(leer).filter((v) => typeof v === 'number');
    return valores.length ? valores.reduce((a, b) => a + b, 0) : null;
  };
  return {
    slug: p.slug,
    error: Boolean(ultimo.is_error),
    costoUsd: ultimo.total_cost_usd ?? null,
    duracionMs: sumarTramos((s) => s.duration_ms),
    turnos: sumarTramos((s) => s.num_turns),
    permisosNegados: sumarTramos((s) => (s.permission_denials ?? []).length) ?? 0,
    tokensEntrada: sumarTramos((s) => s.usage?.input_tokens),
    tokensSalida: sumarTramos((s) => s.usage?.output_tokens),
    tokensCacheEscritura: sumarTramos((s) => s.usage?.cache_creation_input_tokens),
    tokensCacheLectura: sumarTramos((s) => s.usage?.cache_read_input_tokens),
    ...(tramos.length > 1 ? { tramos: tramos.length } : {}),
  };
});
const sumar = (campo) => costoPorPagina.reduce((t, p) => t + (p[campo] ?? 0), 0);

// ── 6b. Herramientas: de dónde sacó la IA cómo usar el sistema ───────────────────────────────────
// Sale de <página>.jsonl (stream-json de correr-serie.mjs): cada tool_use de la sesión, subagentes incluidos.
console.log('▸ Herramientas usadas');
function herramientasDePagina(slug) {
  const archivo = path.join(dirResultados, `${slug}.jsonl`);
  if (!fs.existsSync(archivo)) return null;
  const r = {
    llamadas: 0,
    porHerramienta: {},
    mcp: 0,
    mcpPorHerramienta: {},
    skill: 0,
    skillsInvocadas: {},
    lecturasSkill: 0,
    lecturasDesignMd: 0,
    lecturasAgentsMd: 0,
    consultasNodeModulesDS: 0,
    mcpEstadoInicial: null,
  };
  for (const linea of fs.readFileSync(archivo, 'utf8').split('\n')) {
    if (!linea.trim().startsWith('{')) continue;
    let e;
    try {
      e = JSON.parse(linea);
    } catch {
      continue;
    }
    if (e.type === 'system' && e.subtype === 'init') {
      r.mcpEstadoInicial = (e.mcp_servers ?? []).find((s) => s.name === 'dashces')?.status ?? null;
    }
    if (e.type !== 'assistant') continue;
    for (const b of e.message?.content ?? []) {
      if (b.type !== 'tool_use') continue;
      r.llamadas++;
      r.porHerramienta[b.name] = (r.porHerramienta[b.name] ?? 0) + 1;
      const entrada = JSON.stringify(b.input ?? {}).replace(/\\\\/g, '/');
      if (b.name.startsWith('mcp__dashces__')) {
        r.mcp++;
        const corto = b.name.replace('mcp__dashces__', '');
        r.mcpPorHerramienta[corto] = (r.mcpPorHerramienta[corto] ?? 0) + 1;
      }
      if (b.name === 'Skill') {
        r.skill++;
        const nombre = b.input?.skill ?? b.input?.name ?? '?';
        r.skillsInvocadas[nombre] = (r.skillsInvocadas[nombre] ?? 0) + 1;
      }
      if (/\.claude\/skills\//.test(entrada)) r.lecturasSkill++;
      if (/DESIGN\.md/.test(entrada)) r.lecturasDesignMd++;
      if (/AGENTS\.md/.test(entrada)) r.lecturasAgentsMd++;
      if (/node_modules\/@dashces/.test(entrada)) r.consultasNodeModulesDS++;
    }
  }
  return r;
}
const herramientasPorPagina = paginas.map((p) => ({ slug: p.slug, ...(herramientasDePagina(p.slug) ?? { falta: true }) }));
const sumarH = (campo) => herramientasPorPagina.reduce((t, p) => t + (p[campo] ?? 0), 0);

// ── 7. Capturas ──────────────────────────────────────────────────────────────────────────────────
// Con --sin-capturas se conservan las capturas ya tomadas y su lista en metricas.json.
const capturas = args['sin-capturas']
  ? (leerJson(path.join(dirResultados, 'metricas.json'))?.capturas ?? [])
  : [];
if (!args['sin-capturas'] && compila) {
  console.log('▸ Capturas con Playwright');
  const { chromium } = await import('playwright');
  const puerto = Number(args.puerto) || 3210;
  const servidor = iniciar('npx', ['next', 'start', '-p', String(puerto)], { cwd: dir });
  const url = `http://localhost:${puerto}`;
  try {
    let listo = false;
    for (let i = 0; i < 60 && !listo; i++) {
      try {
        listo = (await fetch(url)).status < 500;
      } catch {
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
    if (!listo) throw new Error('next start no respondió en 60 s');
    const dirCapturas = path.join(dirResultados, 'capturas');
    fs.mkdirSync(dirCapturas, { recursive: true });
    const navegador = await chromium.launch();
    const contexto = await navegador.newContext({ viewport: { width: 1440, height: 900 } });
    for (const p of paginas.filter((p) => p.rutaCaptura)) {
      const pagina = await contexto.newPage();
      const respuesta = await pagina.goto(url + p.rutaCaptura, { waitUntil: 'networkidle' }).catch((e) => e);
      await pagina.waitForTimeout(500);
      await pagina.screenshot({ path: path.join(dirCapturas, `${p.slug}.png`) });
      await pagina.screenshot({ path: path.join(dirCapturas, `${p.slug}-completa.png`), fullPage: true });
      capturas.push({ slug: p.slug, ruta: p.rutaCaptura, estado: respuesta?.status?.() ?? String(respuesta) });
      await pagina.close();
    }
    await navegador.close();
  } catch (e) {
    capturas.push({ error: String(e.message ?? e) });
  } finally {
    detener(servidor);
  }
}

// ── Resultado ────────────────────────────────────────────────────────────────────────────────────
const metricas = {
  serie,
  version: datosSerie.version ?? null,
  rama: datosSerie.rama ?? null,
  medido: new Date().toISOString(),
  valoresAMano: {
    total: Object.values(porRegla).reduce((a, b) => a + b, 0),
    porRegla,
    porArchivo,
    desactivaciones,
    erroresDeAnalisis: erroresDeLint,
  },
  usoDelSistema: {
    componentesDistintos: Object.keys(usosDS).length,
    usosTotales: Object.values(usosDS).reduce((a, b) => a + b, 0),
    porComponente: usosDS,
    archivosQueImportan: archivosQueImportanDS.size,
  },
  componentesPropios: {
    total: componentesPropios.length,
    duplicanAlSistema: componentesPropios.filter((c) => c.duplicaA).length,
    reutilizados,
    nota: 'duplicaA es una heurística por nombre o por palabras clave de función: revisar a mano. usadoEn lista las páginas (y layouts) que llegan al componente por importaciones.',
    lista: componentesPropios,
  },
  compila,
  tamano: { archivos: archivosApp.length, lineasApp, lineasAgregadas },
  costo: {
    costoUsd: sumar('costoUsd'),
    duracionMs: sumar('duracionMs'),
    turnos: sumar('turnos'),
    permisosNegados: sumar('permisosNegados'),
    tokensEntrada: sumar('tokensEntrada'),
    tokensSalida: sumar('tokensSalida'),
    tokensCacheEscritura: sumar('tokensCacheEscritura'),
    tokensCacheLectura: sumar('tokensCacheLectura'),
    porPagina: costoPorPagina,
  },
  herramientas: {
    nota: 'Llamadas a herramientas de cada sesión (de <página>.jsonl). lecturas*/consultas* cuentan las llamadas cuya entrada menciona esa ruta.',
    llamadas: sumarH('llamadas'),
    mcp: sumarH('mcp'),
    skill: sumarH('skill'),
    lecturasSkill: sumarH('lecturasSkill'),
    lecturasDesignMd: sumarH('lecturasDesignMd'),
    lecturasAgentsMd: sumarH('lecturasAgentsMd'),
    consultasNodeModulesDS: sumarH('consultasNodeModulesDS'),
    porPagina: herramientasPorPagina,
  },
  capturas,
};
escribirJson(path.join(dirResultados, 'metricas.json'), metricas);
console.log(
  `\n✓ ${serie}: ${metricas.valoresAMano.total} valores a mano · ${metricas.usoDelSistema.componentesDistintos} componentes del sistema · ` +
    `${metricas.componentesPropios.total} propios (${metricas.componentesPropios.duplicanAlSistema} posibles duplicados) · ` +
    `${compila ? 'compila' : 'NO compila'} · US$${metricas.costo.costoUsd.toFixed(2)}`,
);
