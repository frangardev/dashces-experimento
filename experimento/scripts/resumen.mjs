// Junta todas las series en resultados/resumen.csv y actualiza la tabla de resultados del README.
//
//   npm run resumen
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ, RESULTADOS, VERSIONES, leerJson, urlDelRepositorio } from './comun.mjs';

const README = path.join(RAIZ, 'README.md');
const INICIO = '<!-- resultados:inicio -->';
const FIN = '<!-- resultados:fin -->';
const repo = urlDelRepositorio();

const series = fs
  .readdirSync(RESULTADOS, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => {
    const dir = path.join(RESULTADOS, d.name);
    return { nombre: d.name, serie: leerJson(path.join(dir, 'serie.json'), {}), metricas: leerJson(path.join(dir, 'metricas.json')), revision: leerJson(path.join(dir, 'revision.json')) };
  })
  .filter((s) => s.metricas)
  .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));

const REGLAS = ['no-raw-colors', 'no-arbitrary-values', 'no-default-palette', 'no-style-values', 'prefer-components'];

const filas = series.map(({ nombre, serie, metricas: m, revision }) => {
  const version = VERSIONES[nombre.split('-')[0]];
  return {
    serie: nombre,
    version: m.version ?? serie.version ?? version?.letra ?? '',
    rama: m.rama ?? serie.rama ?? version?.rama ?? '',
    modelo: serie.modelo ?? '',
    compila: m.compila ? 'sí' : 'no',
    revisionVisual: revision?.promedio ?? '',
    ...Object.fromEntries(Object.entries(revision?.calificaciones ?? {}).map(([k, v]) => [`visual_${k}`, v])),
    valoresAMano: m.valoresAMano.total,
    ...Object.fromEntries(REGLAS.map((r) => [r, m.valoresAMano.porRegla[r] ?? 0])),
    desactivaciones: m.valoresAMano.desactivaciones,
    componentesDS: m.usoDelSistema.componentesDistintos,
    usosDS: m.usoDelSistema.usosTotales,
    componentesPropios: m.componentesPropios.total,
    duplicados: m.componentesPropios.duplicanAlSistema,
    reutilizados: m.componentesPropios.reutilizados,
    consultasMcp: m.herramientas?.mcp ?? '',
    consultasSkill: m.herramientas ? m.herramientas.skill + m.herramientas.lecturasSkill : '',
    lecturasDesignMd: m.herramientas?.lecturasDesignMd ?? '',
    consultasNodeModulesDS: m.herramientas?.consultasNodeModulesDS ?? '',
    permisosNegados: m.costo.permisosNegados ?? '',
    lineasApp: m.tamano.lineasApp,
    lineasAgregadas: m.tamano.lineasAgregadas ?? '',
    costoUsd: Number(m.costo.costoUsd.toFixed(2)),
    minutos: Number((m.costo.duracionMs / 60000).toFixed(1)),
    turnos: m.costo.turnos,
    tokensSalida: m.costo.tokensSalida,
    enlaceRama: repo ? `${repo}/tree/${serie.ramaCorrida ?? `run/${nombre}`}` : '',
    preview: serie.preview ?? '',
    metricas: `resultados/${nombre}/metricas.json`,
  };
});

// CSV
const columnas = filas.length ? Object.keys(filas[0]) : ['serie'];
const csvCelda = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const csv = [columnas.join(','), ...filas.map((f) => columnas.map((c) => csvCelda(f[c])).join(','))].join('\n') + '\n';
fs.writeFileSync(path.join(RESULTADOS, 'resumen.csv'), csv, 'utf8');

// Tabla del README
const encabezado =
  '| Serie | Versión | Compila | Revisión visual (1–5) | Valores a mano | Componentes del sistema (distintos / usos) | Componentes propios (posibles duplicados / reutilizados) | Consultas al sistema (MCP / skill / DESIGN.md / node_modules) | Líneas agregadas | Costo (US$) | Minutos | Enlaces |\n' +
  '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |';
const cuerpo = filas.map((f) => {
  const enlaces = [
    f.enlaceRama && `[rama](${f.enlaceRama})`,
    f.preview && `[preview](${f.preview})`,
    `[métricas](${f.metricas})`,
  ]
    .filter(Boolean)
    .join(' · ');
  return `| ${f.serie} | ${f.version} · \`${f.rama}\` | ${f.compila} | ${f.revisionVisual === '' ? '—' : f.revisionVisual} | ${f.valoresAMano} | ${f.componentesDS} / ${f.usosDS} | ${f.componentesPropios} (${f.duplicados} / ${f.reutilizados}) | ${f.consultasMcp} / ${f.consultasSkill} / ${f.lecturasDesignMd} / ${f.consultasNodeModulesDS} | ${f.lineasAgregadas} | ${f.costoUsd.toFixed(2)} | ${f.minutos} | ${enlaces} |`;
});

// Promedio por versión
const promedio = (lista, campo) => (lista.length ? lista.reduce((t, f) => t + Number(f[campo] || 0), 0) / lista.length : 0);
const porVersion = Object.values(VERSIONES)
  .map((v) => ({ v, lista: filas.filter((f) => f.rama === v.rama) }))
  .filter(({ lista }) => lista.length)
  .map(({ v, lista }) => {
    const r = (campo, dec = 1) => promedio(lista, campo).toFixed(dec);
    const conRevision = lista.filter((f) => f.revisionVisual !== '');
    const visual = conRevision.length ? promedio(conRevision, 'revisionVisual').toFixed(2) : '—';
    return `| ${v.letra} · \`${v.rama}\` | ${lista.length} | ${visual} | ${r('valoresAMano')} | ${REGLAS.map((regla) => r(regla)).join(' | ')} | ${r('componentesDS')} | ${r('componentesPropios')} | ${r('duplicados')} | ${r('costoUsd', 2)} |`;
  });

const tabla = filas.length
  ? [
      '### Por serie',
      '',
      encabezado,
      ...cuerpo,
      '',
      '### Promedio por versión',
      '',
      `| Versión | Series | Revisión visual (1–5) | Valores a mano | ${REGLAS.map((r) => `\`${r}\``).join(' | ')} | Componentes del sistema | Componentes propios | Posibles duplicados | Costo (US$) |`,
      `| --- | ---: | ---: | ---: | ${REGLAS.map(() => '---:').join(' | ')} | ---: | ---: | ---: | ---: |`,
      ...porVersion,
    ].join('\n')
  : '_Todavía no hay series medidas._';

const readme = fs.readFileSync(README, 'utf8');
const i = readme.indexOf(INICIO);
const j = readme.indexOf(FIN);
if (i === -1 || j === -1) {
  console.error(`No encontré los marcadores ${INICIO} y ${FIN} en el README.`);
  process.exit(1);
}
fs.writeFileSync(README, `${readme.slice(0, i + INICIO.length)}\n${tabla}\n${readme.slice(j)}`, 'utf8');
console.log(`✓ ${filas.length} series en resultados/resumen.csv y en la tabla del README.`);
