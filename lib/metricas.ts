// Cálculos de la página Métricas. Funciones puras sobre Datos; fechas "AAAA-MM-DD".

import { config } from "@/lib/datos";
import { agruparTareas, oportunidadesSinProximoPaso } from "@/lib/consultas";
import { diasEntre, sumarDias } from "@/lib/formato";
import type { Datos } from "@/lib/store";
import type { EtapaAbierta, Fuente, MotivoPerdida, Oportunidad } from "@/lib/tipos";

/** Mínimo de oportunidades para que una tasa se considere calculable. */
export const MINIMO_PARA_TASA = 5;
/** Mínimo en un paso del embudo para considerar su caída en el diagnóstico. */
const MINIMO_BASE_EMBUDO = 3;
/** Mínimo de cerradas por fuente para compararla con otras. */
const MINIMO_CERRADAS_FUENTE = 3;

/* ---------- Periodos ---------- */

export type ClavePeriodo = "mes" | "3m" | "anio";

export const PERIODOS: { clave: ClavePeriodo; etiqueta: string }[] = [
  { clave: "mes", etiqueta: "Este mes" },
  { clave: "3m", etiqueta: "Últimos 3 meses" },
  { clave: "anio", etiqueta: "Este año" },
];

export function esClavePeriodo(v: string | null): v is ClavePeriodo {
  return v === "mes" || v === "3m" || v === "anio";
}

export interface Rango {
  inicio: string;
  fin: string;
}

export interface Periodo {
  clave: ClavePeriodo;
  actual: Rango;
  anterior: Rango;
  /** Meses que cubre la meta de ingresos del periodo. */
  mesesMeta: number;
}

/** Suma meses a una fecha; si el día no existe en el mes destino, usa el último día. */
export function sumarMeses(f: string, meses: number): string {
  const [a, m, d] = f.split("-").map(Number);
  const total = a * 12 + (m - 1) + meses;
  const anio = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return `${anio}-${String(mes).padStart(2, "0")}-${String(Math.min(d, ultimo)).padStart(2, "0")}`;
}

function inicioDeMes(f: string): string {
  return `${f.slice(0, 7)}-01`;
}

export function calcularPeriodo(clave: ClavePeriodo, hoy: string): Periodo {
  switch (clave) {
    case "mes": {
      const inicio = inicioDeMes(hoy);
      return {
        clave,
        actual: { inicio, fin: hoy },
        anterior: { inicio: sumarMeses(inicio, -1), fin: sumarMeses(hoy, -1) },
        mesesMeta: 1,
      };
    }
    case "3m":
      return {
        clave,
        actual: { inicio: sumarDias(sumarMeses(hoy, -3), 1), fin: hoy },
        anterior: { inicio: sumarDias(sumarMeses(hoy, -6), 1), fin: sumarMeses(hoy, -3) },
        mesesMeta: 3,
      };
    case "anio": {
      const inicio = `${hoy.slice(0, 4)}-01-01`;
      return {
        clave,
        actual: { inicio, fin: hoy },
        anterior: { inicio: sumarMeses(inicio, -12), fin: sumarMeses(hoy, -12) },
        mesesMeta: 12,
      };
    }
  }
}

export function dentro(f: string | null, r: Rango): boolean {
  return f !== null && f >= r.inicio && f <= r.fin;
}

/* ---------- Etapas ---------- */

/** Índice de etapa: 0..5 abiertas, 6 = Ganada. */
const INDICE_GANADA = config.etapas.length;

function indiceEtapa(e: EtapaAbierta): number {
  return config.etapas.indexOf(e);
}

/** Etapa más avanzada a la que llegó la oportunidad (Ganada cuenta como la última). */
function nivelAlcanzado(o: Oportunidad): number {
  if (o.estado === "Ganada") return INDICE_GANADA;
  return o.historialEtapas.reduce((m, h) => Math.max(m, indiceEtapa(h.etapa)), -1);
}

function etapaEn(o: Oportunidad, fecha: string): EtapaAbierta | null {
  let etapa: EtapaAbierta | null = null;
  for (const h of o.historialEtapas) if (h.desde <= fecha) etapa = h.etapa;
  return etapa ?? o.historialEtapas[0]?.etapa ?? null;
}

/* ---------- Indicadores ---------- */

export interface Tasa {
  /** null si la base es menor que MINIMO_PARA_TASA. */
  valor: number | null;
  exitos: number;
  base: number;
}

function tasa(exitos: number, base: number): Tasa {
  return { valor: base >= MINIMO_PARA_TASA ? exitos / base : null, exitos, base };
}

export interface Indicadores {
  empresas: number;
  leads: number;
  respuesta: Tasa;
  cierre: Tasa;
  ganadas: number;
  ingresos: number;
  pipelineTotal: number;
  pipelinePonderado: number;
  pipelineAbiertas: number;
  /** Días promedio de creación a ganada; null si no hubo ganadas. */
  ciclo: number | null;
}

function pipelineAl(d: Datos, fecha: string, hoy: string) {
  let total = 0;
  let ponderado = 0;
  let abiertas = 0;
  for (const o of d.oportunidades) {
    if (o.fechaCreacion > fecha) continue;
    const abiertaEnFecha = o.estado === "Abierta" || (o.fechaCierre !== null && o.fechaCierre > fecha);
    if (!abiertaEnFecha) continue;
    // Para hoy se usa la probabilidad registrada; para el pasado, la de la etapa que tenía.
    let prob = o.probabilidad;
    if (fecha < hoy || o.estado !== "Abierta") {
      const etapa = etapaEn(o, fecha);
      prob = etapa ? config.probabilidadPorEtapa[etapa] : 0;
    }
    total += o.valor;
    ponderado += (o.valor * prob) / 100;
    abiertas++;
  }
  return { total, ponderado, abiertas };
}

export function calcularIndicadores(d: Datos, r: Rango, hoy: string): Indicadores {
  const contactadas = d.oportunidades.filter((o) =>
    o.historialEtapas.some((h) => h.etapa === "Contactado" && dentro(h.desde, r)),
  );
  const respondieron = contactadas.filter((o) => nivelAlcanzado(o) >= indiceEtapa("Conversación"));
  const cerradas = d.oportunidades.filter((o) => o.estado !== "Abierta" && dentro(o.fechaCierre, r));
  const ganadas = cerradas.filter((o) => o.estado === "Ganada");
  const pipeline = pipelineAl(d, r.fin, hoy);

  return {
    empresas: d.empresas.filter((e) => dentro(e.fechaAlta, r)).length,
    leads: d.oportunidades.filter((o) => dentro(o.fechaCreacion, r)).length,
    respuesta: tasa(respondieron.length, contactadas.length),
    cierre: tasa(ganadas.length, cerradas.length),
    ganadas: ganadas.length,
    ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
    pipelineTotal: pipeline.total,
    pipelinePonderado: pipeline.ponderado,
    pipelineAbiertas: pipeline.abiertas,
    ciclo: ganadas.length
      ? ganadas.reduce((s, o) => s + diasEntre(o.fechaCreacion, o.fechaCierre!), 0) / ganadas.length
      : null,
  };
}

/* ---------- Embudo ---------- */

export interface PasoEmbudo {
  etiqueta: string;
  n: number;
  unidad: "empresas" | "oportunidades";
  href: string;
  /** Proporción que pasa al siguiente paso; null en el último o si no hay base. */
  pasaAlSiguiente: number | null;
}

export interface Embudo {
  pasos: PasoEmbudo[];
  /** Índice del paso desde el que ocurre la mayor caída (hacia el siguiente). */
  mayorCaida: number | null;
}

const PASOS_OPORTUNIDAD: { etiqueta: string; nivel: number; href: string }[] = [
  ...(["Contactado", "Conversación", "Diagnóstico", "Propuesta enviada"] as EtapaAbierta[]).map((e) => ({
    etiqueta: e,
    nivel: indiceEtapa(e),
    href: enlacePipeline({ etapa: e }),
  })),
  { etiqueta: "Ganada", nivel: INDICE_GANADA, href: enlacePipeline({ estado: "ganada" }) },
];

/**
 * Cohorte: empresas identificadas en el periodo, y las oportunidades de esas empresas
 * (sin importar cuándo avanzaron). Así cada paso es un subconjunto del anterior.
 */
export function calcularEmbudo(d: Datos, r: Rango): Embudo {
  const cohorte = d.empresas.filter((e) => dentro(e.fechaAlta, r));
  const ids = new Set(cohorte.map((e) => e.id));
  const conContactoIds = new Set([
    ...d.contactos.filter((c) => ids.has(c.empresaId)).map((c) => c.empresaId),
    ...d.oportunidades.filter((o) => ids.has(o.empresaId)).map((o) => o.empresaId),
  ]);
  const opps = d.oportunidades.filter((o) => ids.has(o.empresaId));

  const conteos: Omit<PasoEmbudo, "pasaAlSiguiente">[] = [
    { etiqueta: "Empresas identificadas", n: cohorte.length, unidad: "empresas", href: "/empresas" },
    { etiqueta: "Con contacto", n: conContactoIds.size, unidad: "empresas", href: "/empresas?estado=con-contacto" },
    ...PASOS_OPORTUNIDAD.map((p) => ({
      etiqueta: p.etiqueta,
      n: opps.filter((o) => nivelAlcanzado(o) >= p.nivel).length,
      unidad: "oportunidades" as const,
      href: p.href,
    })),
  ];

  const pasos: PasoEmbudo[] = conteos.map((p, i) => {
    const sig = conteos[i + 1];
    return { ...p, pasaAlSiguiente: sig && p.n > 0 ? Math.min(1, sig.n / p.n) : null };
  });

  let mayorCaida: number | null = null;
  pasos.forEach((p, i) => {
    if (p.pasaAlSiguiente === null || p.n < MINIMO_BASE_EMBUDO || p.pasaAlSiguiente >= 1) return;
    if (mayorCaida === null || p.pasaAlSiguiente < pasos[mayorCaida].pasaAlSiguiente!) mayorCaida = i;
  });

  return { pasos, mayorCaida };
}

/* ---------- Tiempo en cada etapa ---------- */

export interface TiempoEtapa {
  etapa: EtapaAbierta;
  /** Días promedio; null si ninguna oportunidad estuvo en la etapa durante el periodo. */
  promedio: number | null;
  n: number;
  /** Cuántas siguen hoy en la etapa (su tiempo aún corre). */
  enCurso: number;
}

/** Estancias en cada etapa que se traslapan con el periodo, con su duración completa. */
export function calcularTiempos(d: Datos, r: Rango, hoy: string): TiempoEtapa[] {
  const acum = new Map<EtapaAbierta, { suma: number; n: number; enCurso: number }>();
  for (const o of d.oportunidades) {
    o.historialEtapas.forEach((h, i) => {
      const siguiente = o.historialEtapas[i + 1]?.desde;
      const fin = siguiente ?? o.fechaCierre ?? hoy;
      if (h.desde > r.fin || fin < r.inicio) return;
      const a = acum.get(h.etapa) ?? { suma: 0, n: 0, enCurso: 0 };
      a.suma += Math.max(0, diasEntre(h.desde, fin));
      a.n++;
      if (!siguiente && o.estado === "Abierta") a.enCurso++;
      acum.set(h.etapa, a);
    });
  }
  return config.etapas.map((etapa) => {
    const a = acum.get(etapa);
    return { etapa, promedio: a ? a.suma / a.n : null, n: a?.n ?? 0, enCurso: a?.enCurso ?? 0 };
  });
}

/** Etapa cuyo promedio es al menos el doble que el promedio de las demás. */
export function cuelloDeBotella(tiempos: TiempoEtapa[]): { etapa: EtapaAbierta; dias: number; veces: number } | null {
  const validos = tiempos.filter((t) => t.promedio !== null && t.n >= 2);
  if (validos.length < 3) return null;
  const max = validos.reduce((m, t) => (t.promedio! > m.promedio! ? t : m));
  const otros = validos.filter((t) => t !== max);
  const promedioOtros = otros.reduce((s, t) => s + t.promedio!, 0) / otros.length;
  if (promedioOtros <= 0) return null;
  const veces = max.promedio! / promedioOtros;
  return veces >= 2 ? { etapa: max.etapa, dias: max.promedio!, veces } : null;
}

/* ---------- Por fuente ---------- */

export interface FilaFuente {
  fuente: Fuente;
  leads: number;
  ganadas: number;
  cerradas: number;
  tasaCierre: number | null;
  ingresos: number;
}

export function calcularPorFuente(d: Datos, r: Rango): FilaFuente[] {
  return config.fuentes
    .map((fuente) => {
      const deFuente = d.oportunidades.filter((o) => o.fuente === fuente);
      const cerradas = deFuente.filter((o) => o.estado !== "Abierta" && dentro(o.fechaCierre, r));
      const ganadas = cerradas.filter((o) => o.estado === "Ganada");
      return {
        fuente,
        leads: deFuente.filter((o) => dentro(o.fechaCreacion, r)).length,
        ganadas: ganadas.length,
        cerradas: cerradas.length,
        tasaCierre: cerradas.length ? ganadas.length / cerradas.length : null,
        ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
      };
    })
    .sort((a, b) => b.ingresos - a.ingresos || b.leads - a.leads);
}

/* ---------- Motivos de pérdida ---------- */

export interface FilaMotivo {
  motivo: MotivoPerdida;
  n: number;
  valor: number;
}

export function calcularMotivos(d: Datos, r: Rango): FilaMotivo[] {
  const m = new Map<MotivoPerdida, FilaMotivo>();
  for (const o of d.oportunidades) {
    if (o.estado !== "Perdida" || !dentro(o.fechaCierre, r)) continue;
    const motivo = o.motivoPerdida ?? "No encaja";
    const f = m.get(motivo) ?? { motivo, n: 0, valor: 0 };
    f.n++;
    f.valor += o.valor;
    m.set(motivo, f);
  }
  return [...m.values()].sort((a, b) => b.n - a.n || b.valor - a.valor);
}

/* ---------- Tendencia ---------- */

export interface MesTendencia {
  mes: string; // "AAAA-MM"
  leads: number;
  ganadas: number;
}

export function calcularTendencia(d: Datos, hoy: string, meses = 6): MesTendencia[] {
  const base = inicioDeMes(hoy);
  return Array.from({ length: meses }, (_, i) => {
    const mes = sumarMeses(base, i - (meses - 1)).slice(0, 7);
    return {
      mes,
      leads: d.oportunidades.filter((o) => o.fechaCreacion.startsWith(mes)).length,
      ganadas: d.oportunidades.filter((o) => o.estado === "Ganada" && o.fechaCierre?.startsWith(mes)).length,
    };
  });
}

/* ---------- Disciplina ---------- */

export function calcularDisciplina(d: Datos, hoy: string) {
  const sinPaso = oportunidadesSinProximoPaso(d, hoy);
  return {
    vencidas: agruparTareas(d, hoy).vencidas.length,
    sinProximoPaso: sinPaso.length,
    valorSinProximoPaso: sinPaso.reduce((s, x) => s + x.oportunidad.valor, 0),
  };
}

/* ---------- Diagnóstico ---------- */

function veces(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

export function generarDiagnostico(
  embudo: Embudo,
  tiempos: TiempoEtapa[],
  fuentes: FilaFuente[],
): string[] {
  const mensajes: string[] = [];

  if (embudo.mayorCaida !== null) {
    const p = embudo.pasos[embudo.mayorCaida];
    const sig = embudo.pasos[embudo.mayorCaida + 1];
    const deCada10 = Math.round(p.pasaAlSiguiente! * 10);
    mensajes.push(
      `La mayor caída está entre ${p.etiqueta} y ${sig.etiqueta}: pasan ${deCada10} de cada 10`,
    );
  }

  const cuello = cuelloDeBotella(tiempos);
  if (cuello) {
    const cuanto = cuello.veces >= 3 ? `${veces(cuello.veces)} veces el promedio` : "el doble que el promedio";
    mensajes.push(`Las oportunidades pasan ${Math.round(cuello.dias)} días en ${cuello.etapa}, ${cuanto}`);
  }

  const comparables = fuentes.filter(
    (f) => f.cerradas >= MINIMO_CERRADAS_FUENTE && f.tasaCierre !== null && f.tasaCierre > 0,
  );
  if (comparables.length >= 2) {
    const orden = [...comparables].sort((a, b) => b.tasaCierre! - a.tasaCierre!);
    const mejor = orden[0];
    const peor = orden[orden.length - 1];
    const ratio = mejor.tasaCierre! / peor.tasaCierre!;
    if (ratio >= 1.5) {
      mensajes.push(`${mejor.fuente} cierra ${veces(ratio)} veces más que ${peor.fuente}`);
    }
  }

  return mensajes.slice(0, 3);
}

/* ---------- Enlaces ---------- */

export function enlacePipeline(filtro: { etapa?: string; fuente?: string; motivo?: string; estado?: string }): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filtro)) if (v) p.set(k, v);
  return `/pipeline?${p.toString()}`;
}
