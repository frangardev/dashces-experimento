// Cálculos de la página Métricas: periodos, indicadores, embudo, fuentes,
// tiempos por etapa, motivos de pérdida, tendencia y diagnóstico por reglas.

import { getFunnelSteps, getLargestDrop } from "@dashces/ui";
import { config, HOY } from "@/lib/datos";
import type { DatosCRM } from "@/lib/estado";
import { oportunidadesSinProximoPaso } from "@/lib/consultas";
import { diasEntre, sumarDias } from "@/lib/fechas";
import type { EtapaAbierta, Fuente, MotivoPerdida, Oportunidad } from "@/lib/tipos";

// ─── Periodos ────────────────────────────────────────────────────────────────

export type Periodo = "mes" | "tres-meses" | "anio";

/** Oportunidades mínimas en la base de una tasa para mostrarla. */
export const MINIMO_PARA_TASA = 5;

export interface Rango {
  desde: string;
  hasta: string;
}

export interface Periodos {
  actual: Rango;
  anterior: Rango;
  /** Meses de meta que cubre el periodo actual. */
  meses: number;
  /** Contra qué se compara: "mismo corte de diciembre". */
  referencia: string;
}

function partes(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return { a, m, d };
}

function aIso(a: number, m: number, d: number): string {
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function diasDelMes(a: number, m: number): number {
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

function restarMeses(fecha: string, n: number): string {
  let { a, m } = partes(fecha);
  const { d } = partes(fecha);
  m -= n;
  while (m < 1) {
    m += 12;
    a -= 1;
  }
  return aIso(a, m, Math.min(d, diasDelMes(a, m)));
}

function inicioDeMes(fecha: string): string {
  const { a, m } = partes(fecha);
  return aIso(a, m, 1);
}

const fmtMesLargo = new Intl.DateTimeFormat("es-MX", { month: "long", timeZone: "UTC" });
const fmtMesCorto = new Intl.DateTimeFormat("es-MX", { month: "short", timeZone: "UTC" });
const fmtFechaCorta = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function aFecha(iso: string): Date {
  const { a, m, d } = partes(iso);
  return new Date(Date.UTC(a, m - 1, d));
}

/** "16 oct 2026 – 15 ene 2027" */
export function textoRango(r: Rango): string {
  const f = (iso: string) => fmtFechaCorta.format(aFecha(iso)).replaceAll(".", "");
  return `${f(r.desde)} – ${f(r.hasta)}`;
}

export function rangosDe(periodo: Periodo, hoy: string = HOY): Periodos {
  const { a, m, d } = partes(hoy);
  if (periodo === "mes") {
    const corteAnterior = restarMeses(hoy, 1);
    return {
      actual: { desde: inicioDeMes(hoy), hasta: hoy },
      anterior: { desde: inicioDeMes(corteAnterior), hasta: corteAnterior },
      meses: 1,
      referencia: `mismo corte de ${fmtMesLargo.format(aFecha(corteAnterior))}`,
    };
  }
  if (periodo === "tres-meses") {
    const corte = restarMeses(hoy, 3);
    const corteAnterior = restarMeses(hoy, 6);
    return {
      actual: { desde: sumarDias(corte, 1), hasta: hoy },
      anterior: { desde: sumarDias(corteAnterior, 1), hasta: corte },
      meses: 3,
      referencia: "3 meses anteriores",
    };
  }
  return {
    actual: { desde: aIso(a, 1, 1), hasta: hoy },
    anterior: { desde: aIso(a - 1, 1, 1), hasta: aIso(a - 1, m, Math.min(d, diasDelMes(a - 1, m))) },
    meses: m,
    referencia: `mismo corte de ${a - 1}`,
  };
}

function en(r: Rango, fecha: string | null | undefined): boolean {
  return !!fecha && fecha >= r.desde && fecha <= r.hasta;
}

// ─── Etapas ──────────────────────────────────────────────────────────────────

const ETAPAS = config.etapas;

/** Índice de la etapa más avanzada que alcanzó (Ganada = después de la última abierta). */
function indiceAlcanzado(o: Oportunidad): number {
  if (o.estado === "Ganada") return ETAPAS.length;
  return Math.max(
    ETAPAS.indexOf(o.etapa as EtapaAbierta),
    ...o.historialEtapas.map((h) => ETAPAS.indexOf(h.etapa)),
  );
}

function alcanzo(o: Oportunidad, etapa: EtapaAbierta | "Ganada"): boolean {
  if (etapa === "Ganada") return o.estado === "Ganada";
  return indiceAlcanzado(o) >= ETAPAS.indexOf(etapa);
}

/** Etapa en la que estaba la oportunidad el día `fecha`. */
function etapaEn(o: Oportunidad, fecha: string): EtapaAbierta | null {
  let etapa: EtapaAbierta | null = null;
  for (const h of o.historialEtapas) if (h.desde <= fecha) etapa = h.etapa;
  return etapa;
}

// ─── Rutas filtradas ─────────────────────────────────────────────────────────

function consulta(params: Record<string, string>): string {
  return new URLSearchParams(params).toString();
}

export const rutas = {
  empresasIdentificadas: (r: Rango) => `/empresas?${consulta({ desde: r.desde, hasta: r.hasta })}`,
  empresasConContacto: (r: Rango) =>
    `/empresas?${consulta({ estado: "con-contacto", desde: r.desde, hasta: r.hasta })}`,
  etapa: (etapa: EtapaAbierta) => `/pipeline?${consulta({ etapa })}`,
  ganadas: () => `/pipeline?${consulta({ estado: "ganada" })}`,
  fuente: (fuente: Fuente) => `/pipeline?${consulta({ fuente })}`,
  motivo: (motivo: MotivoPerdida) => `/pipeline?${consulta({ estado: "perdida", motivo })}`,
  tareasVencidas: () => "/",
  sinProximoPaso: () => "/#sin-proximo-paso",
};

// ─── Indicadores ─────────────────────────────────────────────────────────────

export interface Indicadores {
  empresasIdentificadas: number;
  leads: number;
  contactadas: number;
  respondieron: number;
  tasaRespuesta: number | null;
  ganadas: number;
  perdidas: number;
  tasaCierre: number | null;
  ingresos: number;
  meta: number;
  pipelineTotal: number;
  pipelinePonderado: number;
  pipelineCuenta: number;
  cicloDias: number | null;
}

/** Pipeline abierto al cierre del día `fecha`. */
function pipelineEn(oportunidades: Oportunidad[], fecha: string) {
  let total = 0;
  let ponderado = 0;
  let cuenta = 0;
  for (const o of oportunidades) {
    if (o.fechaCreacion > fecha) continue;
    if (o.estado !== "Abierta" && o.fechaCierre && o.fechaCierre <= fecha) continue;
    const etapa = etapaEn(o, fecha);
    if (!etapa) continue;
    const probabilidad =
      o.estado === "Abierta" && etapa === o.etapa ? o.probabilidad : config.probabilidadPorEtapa[etapa];
    total += o.valor;
    ponderado += (o.valor * probabilidad) / 100;
    cuenta += 1;
  }
  return { total, ponderado, cuenta };
}

export function indicadores(datos: DatosCRM, r: Rango, meses: number): Indicadores {
  const ops = datos.oportunidades;

  const contactadas = ops.filter((o) => en(r, o.historialEtapas.find((h) => h.etapa === "Contactado")?.desde));
  const respondieron = contactadas.filter((o) => alcanzo(o, "Conversación")).length;

  const cerradas = ops.filter((o) => o.estado !== "Abierta" && en(r, o.fechaCierre));
  const ganadas = cerradas.filter((o) => o.estado === "Ganada");

  const pipeline = pipelineEn(ops, r.hasta);

  return {
    empresasIdentificadas: datos.empresas.filter((e) => en(r, e.fechaAlta)).length,
    leads: ops.filter((o) => en(r, o.fechaCreacion)).length,
    contactadas: contactadas.length,
    respondieron,
    tasaRespuesta: contactadas.length >= MINIMO_PARA_TASA ? respondieron / contactadas.length : null,
    ganadas: ganadas.length,
    perdidas: cerradas.length - ganadas.length,
    tasaCierre: cerradas.length >= MINIMO_PARA_TASA ? ganadas.length / cerradas.length : null,
    ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
    meta: config.metaMensualIngresos * meses,
    pipelineTotal: pipeline.total,
    pipelinePonderado: pipeline.ponderado,
    pipelineCuenta: pipeline.cuenta,
    cicloDias: ganadas.length
      ? ganadas.reduce((s, o) => s + diasEntre(o.fechaCreacion, o.fechaCierre as string), 0) / ganadas.length
      : null,
  };
}

// ─── Embudo ──────────────────────────────────────────────────────────────────

export interface PasoEmbudo {
  label: string;
  value: number;
  ruta: string;
}

/**
 * Embudo de la cohorte del periodo: empresas identificadas en el periodo y hasta
 * dónde llegaron sus oportunidades (en cualquier fecha posterior).
 */
export function embudo(datos: DatosCRM, r: Rango): PasoEmbudo[] {
  const cohorte = datos.empresas.filter((e) => en(r, e.fechaAlta));
  const ids = new Set(cohorte.map((e) => e.id));
  const ops = datos.oportunidades.filter((o) => ids.has(o.empresaId));
  const conContacto = new Set([
    ...datos.contactos.filter((c) => ids.has(c.empresaId)).map((c) => c.empresaId),
    ...ops.map((o) => o.empresaId),
  ]);
  const pasoEtapa = (etapa: EtapaAbierta): PasoEmbudo => ({
    label: etapa,
    value: ops.filter((o) => alcanzo(o, etapa)).length,
    ruta: rutas.etapa(etapa),
  });
  return [
    { label: "Empresas identificadas", value: cohorte.length, ruta: rutas.empresasIdentificadas(r) },
    { label: "Con contacto", value: conContacto.size, ruta: rutas.empresasConContacto(r) },
    pasoEtapa("Contactado"),
    pasoEtapa("Conversación"),
    pasoEtapa("Diagnóstico"),
    pasoEtapa("Propuesta enviada"),
    { label: "Ganada", value: ops.filter((o) => alcanzo(o, "Ganada")).length, ruta: rutas.ganadas() },
  ];
}

// ─── Por fuente ──────────────────────────────────────────────────────────────

export interface FilaFuente {
  fuente: Fuente;
  leads: number;
  ganadas: number;
  cerradas: number;
  tasaCierre: number | null;
  ingresos: number;
}

export function porFuente(datos: DatosCRM, r: Rango): FilaFuente[] {
  return config.fuentes.map((fuente) => {
    const ops = datos.oportunidades.filter((o) => o.fuente === fuente);
    const cerradas = ops.filter((o) => o.estado !== "Abierta" && en(r, o.fechaCierre));
    const ganadas = cerradas.filter((o) => o.estado === "Ganada");
    return {
      fuente,
      leads: ops.filter((o) => en(r, o.fechaCreacion)).length,
      ganadas: ganadas.length,
      cerradas: cerradas.length,
      tasaCierre: cerradas.length ? ganadas.length / cerradas.length : null,
      ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
    };
  });
}

// ─── Tiempo en cada etapa ────────────────────────────────────────────────────

export interface TiempoEtapa {
  etapa: EtapaAbierta;
  promedio: number | null;
  muestras: number;
}

/** Días promedio por etapa, con los pasos por etapa que terminaron en el periodo. */
export function tiemposPorEtapa(datos: DatosCRM, r: Rango): { etapas: TiempoEtapa[]; promedioGeneral: number | null } {
  const dias = new Map<EtapaAbierta, number[]>(ETAPAS.map((e) => [e, []]));
  for (const o of datos.oportunidades) {
    o.historialEtapas.forEach((h, i) => {
      const fin = o.historialEtapas[i + 1]?.desde ?? (o.estado !== "Abierta" ? o.fechaCierre : null);
      if (!fin || !en(r, fin)) return;
      dias.get(h.etapa)?.push(diasEntre(h.desde, fin));
    });
  }
  const todos = [...dias.values()].flat();
  return {
    etapas: ETAPAS.map((etapa) => {
      const lista = dias.get(etapa) ?? [];
      return {
        etapa,
        promedio: lista.length ? lista.reduce((s, n) => s + n, 0) / lista.length : null,
        muestras: lista.length,
      };
    }),
    promedioGeneral: todos.length ? todos.reduce((s, n) => s + n, 0) / todos.length : null,
  };
}

// ─── Motivos de pérdida ──────────────────────────────────────────────────────

export interface FilaMotivo {
  motivo: MotivoPerdida;
  oportunidades: number;
  valor: number;
}

export function motivosDePerdida(datos: DatosCRM, r: Rango): FilaMotivo[] {
  return config.motivosPerdida
    .map((motivo) => {
      const ops = datos.oportunidades.filter(
        (o) => o.estado === "Perdida" && o.motivoPerdida === motivo && en(r, o.fechaCierre),
      );
      return { motivo, oportunidades: ops.length, valor: ops.reduce((s, o) => s + o.valor, 0) };
    })
    .filter((f) => f.oportunidades > 0)
    .sort((a, b) => b.oportunidades - a.oportunidades || b.valor - a.valor);
}

// ─── Tendencia ───────────────────────────────────────────────────────────────

export interface MesTendencia {
  clave: string;
  etiqueta: string;
  etiquetaLarga: string;
  leads: number;
  ganadas: number;
}

function mayuscula(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function tendencia(datos: DatosCRM, meses = 6, hoy: string = HOY): MesTendencia[] {
  return Array.from({ length: meses }, (_, i) => {
    const inicio = inicioDeMes(restarMeses(inicioDeMes(hoy), meses - 1 - i));
    const clave = inicio.slice(0, 7);
    const fecha = aFecha(inicio);
    return {
      clave,
      etiqueta: mayuscula(fmtMesCorto.format(fecha).replace(".", "")),
      etiquetaLarga: `${fmtMesLargo.format(fecha)} ${fecha.getUTCFullYear()}`,
      leads: datos.oportunidades.filter((o) => o.fechaCreacion.startsWith(clave)).length,
      ganadas: datos.oportunidades.filter((o) => o.estado === "Ganada" && o.fechaCierre?.startsWith(clave)).length,
    };
  });
}

// ─── Disciplina de seguimiento ───────────────────────────────────────────────

export function disciplina(datos: DatosCRM, hoy: string = HOY) {
  return {
    tareasVencidas: datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento < hoy).length,
    sinProximoPaso: oportunidadesSinProximoPaso(datos).length,
  };
}

// ─── Diagnóstico por reglas ──────────────────────────────────────────────────

export interface Mensaje {
  id: string;
  texto: string;
  accion: { etiqueta: string; ruta: string };
}

const fmtVeces = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

export function diagnostico(
  pasos: PasoEmbudo[],
  tiempos: { etapas: TiempoEtapa[]; promedioGeneral: number | null },
  fuentes: FilaFuente[],
): Mensaje[] {
  const mensajes: Mensaje[] = [];

  // 1. Mayor caída del embudo.
  if (pasos[0]?.value >= MINIMO_PARA_TASA) {
    const i = getLargestDrop(pasos);
    const rate = i !== null ? getFunnelSteps(pasos)[i]?.rate : null;
    if (i !== null && rate !== null && rate !== undefined && rate < 1) {
      mensajes.push({
        id: "caida",
        texto: `La mayor caída está entre ${pasos[i - 1].label} y ${pasos[i].label}: pasan ${Math.round(rate * 10)} de cada 10.`,
        accion: { etiqueta: `Ver ${pasos[i - 1].label}`, ruta: pasos[i - 1].ruta },
      });
    }
  }

  // 2. Etapa que tarda el doble (o más) que el promedio.
  const { promedioGeneral } = tiempos;
  if (promedioGeneral && promedioGeneral > 0) {
    const lenta = tiempos.etapas
      .filter((t) => t.promedio !== null && t.muestras >= 2)
      .sort((a, b) => (b.promedio ?? 0) - (a.promedio ?? 0))[0];
    if (lenta?.promedio && lenta.promedio >= promedioGeneral * 2) {
      const veces = lenta.promedio / promedioGeneral;
      const comparacion = veces >= 3 ? "el triple" : "el doble";
      mensajes.push({
        id: "lenta",
        texto: `Las oportunidades pasan ${Math.round(lenta.promedio)} días en ${lenta.etapa}, ${comparacion} que el promedio.`,
        accion: { etiqueta: `Ver ${lenta.etapa}`, ruta: rutas.etapa(lenta.etapa) },
      });
    }
  }

  // 3. Fuente que cierra varias veces más que otra.
  const comparables = fuentes.filter((f) => f.cerradas >= 2 && f.tasaCierre !== null && f.tasaCierre > 0);
  if (comparables.length >= 2) {
    const orden = [...comparables].sort((a, b) => (b.tasaCierre ?? 0) - (a.tasaCierre ?? 0));
    const mejor = orden[0];
    const peor = orden[orden.length - 1];
    const veces = (mejor.tasaCierre ?? 0) / (peor.tasaCierre ?? 1);
    if (veces >= 1.5) {
      mensajes.push({
        id: "fuente",
        texto: `${mejor.fuente} cierra ${fmtVeces.format(veces)} veces más que ${peor.fuente}.`,
        accion: { etiqueta: `Ver ${mejor.fuente}`, ruta: rutas.fuente(mejor.fuente) },
      });
    }
  }

  return mensajes.slice(0, 3);
}
