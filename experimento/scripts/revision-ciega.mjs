// Revisión visual a ciegas de las capturas de todas las series.
//
//   npm run revision:preparar   Copia las capturas con códigos al azar y crea la galería y la hoja de calificación.
//   npm run revision:revelar    Lee las calificaciones, revela qué serie era cada código y las guarda por serie.
//
// La clave que une cada código con su serie se guarda en resultados/revision-ciega/.clave.json.
// No la abras hasta terminar de calificar.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { RESULTADOS, escribirJson, fallar, leerJson, leerPaginas } from './comun.mjs';

const DIR = path.join(RESULTADOS, 'revision-ciega');
const CLAVE = path.join(DIR, '.clave.json');
const HOJA = path.join(DIR, 'calificaciones.csv');

const CRITERIOS = [
  { id: 'consistencia', nombre: 'Consistencia', pregunta: '¿Las 6 páginas se sienten del mismo producto? Mismos patrones para lo mismo: encabezados, tarjetas, tablas, botones, estados.' },
  { id: 'jerarquia', nombre: 'Jerarquía', pregunta: '¿Se entiende de un vistazo qué es lo más importante de cada página y en qué orden leer?' },
  { id: 'color', nombre: 'Color', pregunta: '¿El color se usa con intención y con moderación (resalta lo importante, marca lo vencido) o está por todas partes?' },
  { id: 'espaciado', nombre: 'Espaciado y alineación', pregunta: '¿Márgenes, separaciones y alineaciones son parejos y ordenados?' },
  { id: 'acabado', nombre: 'Acabado', pregunta: '¿Se ve como un producto terminado o como un prototipo? Nada roto, cortado o desbordado.' },
];

const comando = process.argv[2];
if (comando === 'preparar') preparar();
else if (comando === 'revelar') revelar();
else fallar('Usa: node scripts/revision-ciega.mjs preparar | revelar');

function seriesConCapturas() {
  if (!fs.existsSync(RESULTADOS)) return [];
  return fs
    .readdirSync(RESULTADOS, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== 'revision-ciega')
    .map((d) => d.name)
    .filter((s) => fs.existsSync(path.join(RESULTADOS, s, 'capturas')));
}

function preparar() {
  if (fs.existsSync(CLAVE)) {
    fallar(
      'Ya hay una revisión preparada (resultados/revision-ciega/). Si quieres empezar de nuevo, borra esa carpeta; ' +
        'perderás las calificaciones que tenga.',
    );
  }
  const series = seriesConCapturas();
  if (!series.length) fallar('No hay series con capturas en resultados/. Corre las series primero.');

  // Códigos al azar y orden al azar: ni el nombre ni la posición dicen qué versión es.
  const usados = new Set();
  const codigo = () => {
    let c;
    do c = 'S' + crypto.randomBytes(2).toString('hex').toUpperCase();
    while (usados.has(c));
    usados.add(c);
    return c;
  };
  const clave = series.map((serie) => ({ codigo: codigo(), serie }));
  for (let i = clave.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [clave[i], clave[j]] = [clave[j], clave[i]];
  }

  const paginas = leerPaginas();
  fs.mkdirSync(DIR, { recursive: true });
  for (const { codigo: c, serie } of clave) {
    const destino = path.join(DIR, c);
    fs.mkdirSync(destino, { recursive: true });
    for (const p of paginas) {
      for (const sufijo of ['', '-completa']) {
        const origen = path.join(RESULTADOS, serie, 'capturas', `${p.slug}${sufijo}.png`);
        if (fs.existsSync(origen)) fs.copyFileSync(origen, path.join(destino, `${p.slug}${sufijo}.png`));
      }
    }
  }
  escribirJson(CLAVE, { creada: new Date().toISOString(), clave });

  // Hoja de calificación (se abre con Excel o cualquier editor).
  const encabezado = ['codigo', ...CRITERIOS.map((c) => c.id), 'notas'].join(',');
  fs.writeFileSync(HOJA, [encabezado, ...clave.map(({ codigo: c }) => c + ','.repeat(CRITERIOS.length + 1))].join('\n') + '\n', 'utf8');

  // Galería: todas las series, una fila por serie con sus 6 páginas.
  const filas = clave
    .map(
      ({ codigo: c }) => `
  <section id="${c}">
    <h2>${c}</h2>
    <div class="paginas">
      ${paginas
        .map(
          (p) => `<figure><a href="${c}/${p.slug}-completa.png" target="_blank"><img src="${c}/${p.slug}.png" alt="${c} · ${p.nombre}" loading="lazy"></a><figcaption>${p.nombre}</figcaption></figure>`,
        )
        .join('\n      ')}
    </div>
  </section>`,
    )
    .join('\n');
  const html = `<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<title>Revisión a ciegas</title>
<style>
  body { font: 15px/1.5 system-ui, sans-serif; margin: 0; padding: 24px 32px 64px; background: #f4f4f4; color: #1a1a1a; }
  h1 { margin: 0 0 4px; }
  .rubrica { background: #fff; border-radius: 12px; padding: 16px 24px; margin: 16px 0 32px; max-width: 1100px; }
  .rubrica dt { font-weight: 600; margin-top: 8px; }
  .rubrica dd { margin: 0 0 0 0; color: #444; }
  section { background: #fff; border-radius: 12px; padding: 16px 24px 24px; margin-bottom: 24px; }
  h2 { margin: 0 0 12px; font-family: ui-monospace, monospace; }
  .paginas { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
  figure { margin: 0; }
  img { width: 100%; border: 1px solid #ddd; border-radius: 6px; display: block; }
  figcaption { font-size: 13px; color: #555; margin-top: 4px; }
</style>
</head>
<body>
  <h1>Revisión a ciegas</h1>
  <p>${clave.length} series en orden al azar. Haz clic en una captura para verla completa.<br>
  Califica cada serie del 1 (mal) al 5 (excelente) en <code>calificaciones.csv</code>, juzgando las 6 páginas juntas.
  Cuando termines, corre <code>npm run revision:revelar</code>.</p>
  <dl class="rubrica">
    ${CRITERIOS.map((c) => `<dt>${c.nombre} <code>${c.id}</code></dt><dd>${c.pregunta}</dd>`).join('\n    ')}
    <dt>Notas <code>notas</code></dt><dd>Opcional: lo que te llamó la atención.</dd>
  </dl>
${filas}
</body>
</html>
`;
  fs.writeFileSync(path.join(DIR, 'index.html'), html, 'utf8');

  console.log(`✓ ${clave.length} series listas para revisar.

  1. Abre resultados/revision-ciega/index.html en el navegador.
  2. Califica cada código en resultados/revision-ciega/calificaciones.csv (1 a 5 por criterio).
  3. Corre: npm run revision:revelar

  No abras resultados/revision-ciega/.clave.json hasta terminar.`);
}

/** Lee un CSV sencillo con comillas; acepta coma o punto y coma (Excel en español guarda con ;). */
function leerCsv(texto) {
  const lineas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  const sep = (lineas[0].match(/;/g) ?? []).length > (lineas[0].match(/,/g) ?? []).length ? ';' : ',';
  const partir = (linea) => {
    const celdas = [];
    let actual = '';
    let comillas = false;
    for (let i = 0; i < linea.length; i++) {
      const ch = linea[i];
      if (comillas) {
        if (ch === '"' && linea[i + 1] === '"') {
          actual += '"';
          i++;
        } else if (ch === '"') comillas = false;
        else actual += ch;
      } else if (ch === '"') comillas = true;
      else if (ch === sep) {
        celdas.push(actual);
        actual = '';
      } else actual += ch;
    }
    celdas.push(actual);
    return celdas.map((c) => c.trim());
  };
  const [encabezado, ...resto] = lineas.map(partir);
  return resto.map((celdas) => Object.fromEntries(encabezado.map((h, i) => [h.toLowerCase(), celdas[i] ?? ''])));
}

function revelar() {
  const datosClave = leerJson(CLAVE);
  if (!datosClave) fallar('No hay revisión preparada. Corre primero: npm run revision:preparar');
  if (!fs.existsSync(HOJA)) fallar(`No encuentro ${HOJA}`);
  const filas = leerCsv(fs.readFileSync(HOJA, 'utf8'));

  const faltan = [];
  const resultados = datosClave.clave.map(({ codigo, serie }) => {
    const fila = filas.find((f) => f.codigo?.toUpperCase() === codigo) ?? {};
    const calificaciones = {};
    for (const c of CRITERIOS) {
      const valor = Number(String(fila[c.id] ?? '').replace(',', '.'));
      if (!(valor >= 1 && valor <= 5)) faltan.push(`${codigo}.${c.id}`);
      calificaciones[c.id] = valor >= 1 && valor <= 5 ? valor : null;
    }
    const valores = Object.values(calificaciones).filter((v) => v !== null);
    const promedio = valores.length ? Number((valores.reduce((a, b) => a + b, 0) / valores.length).toFixed(2)) : null;
    return { codigo, serie, calificaciones, promedio, notas: fila.notas ?? '' };
  });
  if (faltan.length) {
    fallar(`Faltan calificaciones (1 a 5) en calificaciones.csv: ${faltan.join(', ')}`);
  }

  for (const r of resultados) {
    escribirJson(path.join(RESULTADOS, r.serie, 'revision.json'), {
      revisado: new Date().toISOString(),
      codigoCiego: r.codigo,
      criterios: CRITERIOS.map(({ id, pregunta }) => ({ id, pregunta })),
      calificaciones: r.calificaciones,
      promedio: r.promedio,
      notas: r.notas,
    });
  }
  escribirJson(path.join(DIR, 'resultado.json'), { revelado: new Date().toISOString(), resultados });

  console.log('Código → serie (promedio 1–5)\n');
  for (const r of [...resultados].sort((a, b) => a.serie.localeCompare(b.serie, 'es', { numeric: true }))) {
    console.log(`  ${r.codigo} → ${r.serie.padEnd(6)} ${r.promedio}`);
  }
  console.log('\n✓ Guardado en resultados/<serie>/revision.json. Corre npm run resumen para agregarlo a la tabla.');
}
