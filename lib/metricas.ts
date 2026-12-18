// Métricas comerciales: todo se deriva de los datos del CRM y de la fecha de "hoy".
// Las fechas son "AAAA-MM-DD", así que se comparan como texto.

import { config } from "@/lib/datos";
import { oportunidadesSinProximoPaso } from "@/lib/crm";
import type { DatosCRM } from "@/lib/estado";
import { diasEntre, sumarDias } from "@/lib/formato";
import type { EtapaAbierta, Fuente, MotivoPerdida, Oportunidad } from "@/lib/tipos";

// ── Periodos ───────────────────────────────────────────────────────────────

export type Periodo = "mes" | "trimestre" | "ano";

export const PERIODOS: { value: Periodo; label: string }[] = [
  { value: "mes", label: "Este mes" },
  { value: "trimestre", label: "Últimos 3 meses" },
  { value: "ano", label: "Este año" },
];

export interface Rango {
  desde: string;
  hasta: string;
}

const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

function partes(iso: string): [number, number, number] {
  const [a, m, d] = iso.split("-").map(Number);
  return [a, m, d];
}

function iso(a: number, m: number, d: number): string {
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function diasDelMes(a: number, m: number): number {
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

/** Suma meses conservando el día (recortado al último día del mes destino). */
function sumarMeses(fecha: string, meses: number): string {
  const [a, m, d] = partes(fecha);
  const total = a * 12 + (m - 1) + meses;
  const na = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return iso(na, nm, Math.min(d, diasDelMes(na, nm)));
}

function inicioDeMes(fecha: string): string {
  const [a, m] = partes(fecha);
  return iso(a, m, 1);
}

/**
 * Rango del periodo hasta hoy y el mismo tramo del periodo anterior, para comparar
 * días contra días: "1–15 ene" contra "1–15 dic".
 */
export function rangosDe(periodo: Periodo, hoy: string): { actual: Rango; anterior: Rango } {
  const [a] = partes(hoy);
  switch (periodo) {
    case "mes": {
      const haceUnMes = sumarMeses(hoy, -1);
      return {
        actual: { desde: inicioDeMes(hoy), hasta: hoy },
        anterior: { desde: inicioDeMes(haceUnMes), hasta: haceUnMes },
      };
    }
    case "trimestre": {
      const corte = sumarMeses(hoy, -3);
      return {
        actual: { desde: sumarDias(corte, 1), hasta: hoy },
        anterior: { desde: sumarDias(sumarMeses(hoy, -6), 1), hasta: corte },
      };
    }
    case "ano": {
      const [, m, d] = partes(hoy);
      return {
        actual: { desde: iso(a, 1, 1), hasta: hoy },
        anterior: { desde: iso(a - 1, 1, 1), hasta: iso(a - 1, m, Math.min(d, diasDelMes(a - 1, m))) },
      };
    }
  }
}

/** Meses que cubre la meta del periodo: la meta mensual por este número. */
export function mesesDeMeta(periodo: Periodo): number {
  return periodo === "mes" ? 1 : periodo === "trimestre" ? 3 : 12;
}

/** "1–15 ene", "16 jul–15 oct", "1–15 ene 2026" (el año solo si no es el de hoy). */
export function rangoCorto({ desde, hasta }: Rango, hoy: string): string {
  const [a1, m1, d1] = partes(desde);
  const [a2, m2, d2] = partes(hasta);
  const anio = a2 !== partes(hoy)[0] ? ` ${a2}` : "";
  if (a1 === a2 && m1 === m2) return `${d1}–${d2} ${MESES_CORTOS[m2 - 1]}${anio}`;
  const anioInicio = a1 !== a2 ? ` ${a1}` : "";
  return `${d1} ${MESES_CORTOS[m1 - 1]}${anioInicio}–${d2} ${MESES_CORTOS[m2 - 1]}${anio}`;
}

function enRango(fecha: string | null, r: Rango): boolean {
  return fecha !== null && fecha >= r.desde && fecha <= r.hasta;
}

// ── Etapas ─────────────────────────────────────────────────────────────────

const ETAPAS: EtapaAbierta[] = config.etapas;
const GANADA = ETAPAS.length; // Índice "después de Negociación".

/** Índice más alto que alcanzó la oportunidad (0 = Por contactar … 6 = Ganada). */
function indiceAlcanzado(o: Oportunidad): number {
  if (o.estado === "Ganada") return GANADA;
  return o.historialEtapas.reduce((max, h) => Math.max(max, ETAPAS.indexOf(h.etapa)), 0);
}

/**
 * Fecha en que la oportunidad llegó a una etapa. Si se la saltó, cuenta la fecha de la
 * siguiente etapa que sí tiene registrada.
 */
function fechaDeEntrada(o: Oportunidad, etapa: EtapaAbierta): string | null {
  const indice = ETAPAS.indexOf(etapa);
  if (indiceAlcanzado(o) < indice) return null;
  const posteriores = o.historialEtapas
    .filter((h) => ETAPAS.indexOf(h.etapa) >= indice)
    .sort((a, b) => ETAPAS.indexOf(a.etapa) - ETAPAS.indexOf(b.etapa));
  return posteriores[0]?.desde ?? o.fechaCierre;
}

/** Etapa en la que estaba una oportunidad en una fecha. */
function etapaEn(o: Oportunidad, fecha: string): EtapaAbierta {
  let etapa = o.historialEtapas[0]?.etapa ?? ETAPAS[0];
  for (const h of o.historialEtapas) if (h.desde <= fecha) etapa = h.etapa;
  return etapa;
}

// ── Indicadores ────────────────────────────────────────────────────────────

/** Mínimo de oportunidades para calcular una tasa sin que un caso la mueva demasiado. */
export const MINIMO_PARA_TASA = 5;

export interface Tasa {
  /** Fracción 0–1, o null si no hay base suficiente. */
  valor: number | null;
  exitos: number;
  base: number;
}

function tasa(exitos: number, base: number): Tasa {
  return { valor: base >= MINIMO_PARA_TASA ? exitos / base : null, exitos, base };
}

export interface Indicadores {
  empresasIdentificadas: number;
  leads: number;
  respuesta: Tasa;
  cierre: Tasa;
  ganadas: number;
  perdidas: number;
  ingresos: number;
  pipelineTotal: number;
  pipelinePonderado: number;
  pipelineAbiertas: number;
  /** Días promedio de creación a ganada; null si no hubo ventas. */
  ciclo: number | null;
}

export function indicadores(datos: DatosCRM, r: Rango, hoy: string): Indicadores {
  const { empresas, oportunidades } = datos;

  const contactadas = oportunidades.filter((o) => enRango(fechaDeEntrada(o, "Contactado"), r));
  const respondieron = contactadas.filter((o) => indiceAlcanzado(o) >= ETAPAS.indexOf("Conversación"));

  const cerradas = oportunidades.filter((o) => o.estado !== "Abierta" && enRango(o.fechaCierre, r));
  const ganadas = cerradas.filter((o) => o.estado === "Ganada");

  // Pipeline abierto al cierre del rango: lo que ya existía y no se había cerrado.
  const corte = r.hasta;
  const abiertas = oportunidades.filter(
    (o) => o.fechaCreacion <= corte && (o.estado === "Abierta" || (o.fechaCierre !== null && o.fechaCierre > corte)),
  );
  const ponderado = abiertas.reduce((suma, o) => {
    const probabilidad =
      corte >= hoy && o.estado === "Abierta" ? o.probabilidad : config.probabilidadPorEtapa[etapaEn(o, corte)];
    return suma + (o.valor * probabilidad) / 100;
  }, 0);

  const ciclos = ganadas.map((o) => diasEntre(o.fechaCreacion, o.fechaCierre ?? o.fechaCreacion));

  return {
    empresasIdentificadas: empresas.filter((e) => enRango(e.fechaAlta, r)).length,
    leads: oportunidades.filter((o) => enRango(o.fechaCreacion, r)).length,
    respuesta: tasa(respondieron.length, contactadas.length),
    cierre: tasa(ganadas.length, cerradas.length),
    ganadas: ganadas.length,
    perdidas: cerradas.length - ganadas.length,
    ingresos: ganadas.reduce((suma, o) => suma + o.valor, 0),
    pipelineTotal: abiertas.reduce((suma, o) => suma + o.valor, 0),
    pipelinePonderado: Math.round(ponderado),
    pipelineAbiertas: abiertas.length,
    ciclo: ciclos.length ? Math.round(ciclos.reduce((a, b) => a + b, 0) / ciclos.length) : null,
  };
}

// ── Embudo ─────────────────────────────────────────────────────────────────

export interface PasoEmbudo {
  label: string;
  value: number;
  /** Destino al hacer clic: Empresas o Pipeline filtrado por el paso. */
  href: string;
}

const pipelinePor = (campo: string, valor: string) => `/pipeline?${campo}=${encodeURIComponent(valor)}`;

/**
 * Embudo de las empresas identificadas en el periodo: cuántas llegaron a cada paso.
 * Una empresa llega a una etapa de venta si alguna de sus oportunidades llegó.
 */
export function embudo(datos: DatosCRM, r: Rango): PasoEmbudo[] {
  const cohorte = datos.empresas.filter((e) => enRango(e.fechaAlta, r));
  const conContacto = new Set(datos.contactos.map((c) => c.empresaId));
  const alcance = new Map<string, number>();
  for (const o of datos.oportunidades) {
    conContacto.add(o.empresaId);
    alcance.set(o.empresaId, Math.max(alcance.get(o.empresaId) ?? -1, indiceAlcanzado(o)));
  }
  const llegaron = (indice: number) => cohorte.filter((e) => (alcance.get(e.id) ?? -1) >= indice).length;

  return [
    { label: "Empresas identificadas", value: cohorte.length, href: "/empresas" },
    {
      label: "Con contacto",
      value: cohorte.filter((e) => conContacto.has(e.id)).length,
      href: "/empresas?estado=con-contacto",
    },
    ...(["Contactado", "Conversación", "Diagnóstico", "Propuesta enviada"] as const).map((etapa) => ({
      label: etapa,
      value: llegaron(ETAPAS.indexOf(etapa)),
      href: pipelinePor("etapa", etapa),
    })),
    { label: "Ganada", value: llegaron(GANADA), href: pipelinePor("etapa", "Ganada") },
  ];
}

/**
 * Índice del paso con menor conversión desde el anterior. Solo cuenta pasos cuyo paso
 * anterior tiene base suficiente, para que un 0 de 1 no se lleve la alerta.
 */
export function mayorCaida(pasos: PasoEmbudo[]): number | null {
  let peor: { i: number; tasa: number } | null = null;
  for (let i = 1; i < pasos.length; i++) {
    const base = pasos[i - 1].value;
    if (base < MINIMO_PARA_TASA) continue;
    const tasa = pasos[i].value / base;
    if (!peor || tasa < peor.tasa) peor = { i, tasa };
  }
  return peor?.i ?? null;
}

// ── Tiempo en cada etapa ───────────────────────────────────────────────────

export interface TiempoEtapa {
  etapa: EtapaAbierta;
  /** Días promedio; null si ninguna oportunidad pasó por la etapa en el periodo. */
  dias: number | null;
  oportunidades: number;
}

/**
 * Días promedio en cada etapa, contando las estancias que coinciden con el periodo.
 * Una estancia termina al pasar a la siguiente etapa, al cerrarse o, si sigue abierta, hoy.
 */
export function tiempoPorEtapa(datos: DatosCRM, r: Rango, hoy: string): TiempoEtapa[] {
  const acumulado = new Map<EtapaAbierta, number[]>(ETAPAS.map((e) => [e, []]));
  for (const o of datos.oportunidades) {
    const historial = [...o.historialEtapas].sort((a, b) => a.desde.localeCompare(b.desde));
    historial.forEach((h, i) => {
      const fin = historial[i + 1]?.desde ?? o.fechaCierre ?? hoy;
      if (h.desde > r.hasta || fin < r.desde) return;
      acumulado.get(h.etapa)?.push(Math.max(0, diasEntre(h.desde, fin)));
    });
  }
  return ETAPAS.map((etapa) => {
    const dias = acumulado.get(etapa) ?? [];
    return {
      etapa,
      dias: dias.length ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) : null,
      oportunidades: dias.length,
    };
  });
}

// ── Por fuente ─────────────────────────────────────────────────────────────

export interface FilaFuente {
  fuente: Fuente;
  leads: number;
  cerradas: number;
  ganadas: number;
  /** Ganadas entre cerradas; null sin cerradas. */
  cierre: number | null;
  ingresos: number;
}

export function porFuente(datos: DatosCRM, r: Rango): FilaFuente[] {
  return config.fuentes.map((fuente) => {
    const propias = datos.oportunidades.filter((o) => o.fuente === fuente);
    const cerradas = propias.filter((o) => o.estado !== "Abierta" && enRango(o.fechaCierre, r));
    const ganadas = cerradas.filter((o) => o.estado === "Ganada");
    return {
      fuente,
      leads: propias.filter((o) => enRango(o.fechaCreacion, r)).length,
      cerradas: cerradas.length,
      ganadas: ganadas.length,
      cierre: cerradas.length ? ganadas.length / cerradas.length : null,
      ingresos: ganadas.reduce((suma, o) => suma + o.valor, 0),
    };
  });
}

export const hrefFuente = (fuente: Fuente) => pipelinePor("fuente", fuente);

// ── Motivos de pérdida ─────────────────────────────────────────────────────

export interface FilaMotivo {
  motivo: MotivoPerdida;
  oportunidades: number;
  valor: number;
}

export function motivosDePerdida(datos: DatosCRM, r: Rango): FilaMotivo[] {
  const perdidas = datos.oportunidades.filter((o) => o.estado === "Perdida" && enRango(o.fechaCierre, r));
  return config.motivosPerdida
    .map((motivo) => {
      const propias = perdidas.filter((o) => o.motivoPerdida === motivo);
      return { motivo, oportunidades: propias.length, valor: propias.reduce((s, o) => s + o.valor, 0) };
    })
    .filter((f) => f.oportunidades > 0)
    .sort((a, b) => b.oportunidades - a.oportunidades || b.valor - a.valor);
}

export const hrefMotivo = (motivo: MotivoPerdida) => pipelinePor("motivo", motivo);

// ── Tendencia ──────────────────────────────────────────────────────────────

export interface MesTendencia {
  /** "AAAA-MM" */
  clave: string;
  /** "ago", "ene 2027" en enero o cuando cambia el año. */
  corto: string;
  largo: string;
  leads: number;
  ganadas: number;
}

/** Leads nuevos y oportunidades ganadas por mes, de hace 5 meses al mes de hoy. */
export function tendencia(datos: DatosCRM, hoy: string, meses = 6): MesTendencia[] {
  return Array.from({ length: meses }, (_, i) => {
    const inicio = inicioDeMes(sumarMeses(hoy, i - (meses - 1)));
    const [a, m] = partes(inicio);
    const clave = inicio.slice(0, 7);
    return {
      clave,
      corto: MESES_CORTOS[m - 1],
      largo: `${MESES_LARGOS[m - 1]} ${a}`,
      leads: datos.oportunidades.filter((o) => o.fechaCreacion.startsWith(clave)).length,
      ganadas: datos.oportunidades.filter((o) => o.estado === "Ganada" && o.fechaCierre?.startsWith(clave)).length,
    };
  });
}

// ── Disciplina ─────────────────────────────────────────────────────────────

export function disciplina(datos: DatosCRM, hoy: string) {
  return {
    vencidas: datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento < hoy).length,
    sinProximoPaso: oportunidadesSinProximoPaso(datos, hoy).length,
  };
}

// ── Diagnóstico ────────────────────────────────────────────────────────────

const decimal = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

/** De uno a tres mensajes armados con reglas fijas sobre las métricas del periodo. */
export function diagnostico(pasos: PasoEmbudo[], tiempos: TiempoEtapa[], fuentes: FilaFuente[]): string[] {
  const mensajes: string[] = [];

  // 1. La mayor caída del embudo.
  const caida = mayorCaida(pasos);
  if (caida !== null) {
    const n = Math.round((pasos[caida].value / pasos[caida - 1].value) * 10);
    mensajes.push(
      `La mayor caída está entre ${pasos[caida - 1].label} y ${pasos[caida].label}: pasan ${n} de cada 10.`,
    );
  }

  // 2. Una etapa en la que se pasa al menos el doble que el promedio de las demás.
  const conDatos = tiempos.filter((t): t is TiempoEtapa & { dias: number } => t.dias !== null && t.oportunidades >= 2);
  if (conDatos.length >= 3) {
    const lenta = conDatos.reduce((a, b) => (b.dias > a.dias ? b : a));
    const resto = conDatos.filter((t) => t !== lenta);
    const promedio = resto.reduce((s, t) => s + t.dias, 0) / resto.length;
    if (promedio > 0 && lenta.dias >= 2 * promedio) {
      const comparacion = lenta.dias >= 3 * promedio ? "más del doble que el promedio" : "el doble que el promedio";
      mensajes.push(`Las oportunidades pasan ${lenta.dias} días en ${lenta.etapa}, ${comparacion}.`);
    }
  }

  // 3. La fuente que mejor cierra contra la que peor cierra (con al menos dos cerradas cada una).
  const comparables = fuentes.filter(
    (f): f is FilaFuente & { cierre: number } => f.cierre !== null && f.cierre > 0 && f.cerradas >= 2,
  );
  if (comparables.length >= 2) {
    const mejor = comparables.reduce((a, b) => (b.cierre > a.cierre ? b : a));
    const otra = comparables.reduce((a, b) => (b.cierre < a.cierre ? b : a));
    const veces = mejor.cierre / otra.cierre;
    if (veces >= 1.5) {
      mensajes.push(`${mejor.fuente} cierra ${decimal.format(veces)} veces más que ${otra.fuente}.`);
    }
  }

  return mensajes.slice(0, 3);
}
