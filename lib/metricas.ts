// Cálculos de la página Métricas. Funciones puras sobre los datos del CRM.
import { config } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { aFecha, aIso, diasEntre } from "@/lib/fechas";
import type { EtapaAbierta, Fuente, MotivoPerdida, Oportunidad } from "@/lib/tipos";

/** Oportunidades mínimas para calcular una tasa (contactadas o cerradas). */
export const MINIMO_PARA_TASA = 5;

export type Periodo = "mes" | "trimestre" | "ano";

export interface Rango {
  inicio: string;
  fin: string;
}

export interface Rangos {
  actual: Rango;
  anterior: Rango;
  /** Meses que cubre el periodo actual, para multiplicar la meta mensual. */
  meses: number;
}

function inicioDeMes(iso: string, mesesAtras = 0): string {
  const f = aFecha(iso);
  return aIso(new Date(f.getFullYear(), f.getMonth() - mesesAtras, 1));
}

/** Mismo día del mes en otro mes; si no existe (31 de febrero), el último día de ese mes. */
function mismoDiaEn(inicioMes: string, dia: number): string {
  const f = aFecha(inicioMes);
  const ultimo = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
  return aIso(new Date(f.getFullYear(), f.getMonth(), Math.min(dia, ultimo)));
}

/**
 * Periodo actual hasta hoy y el periodo anterior cortado en el mismo punto, para comparar
 * parejo: este mes (1–15 ene) contra 1–15 dic; 3 meses (nov–15 ene) contra ago–15 oct;
 * este año (1–15 ene 2027) contra 1–15 ene 2026.
 */
export function rangosDe(periodo: Periodo, hoy: string): Rangos {
  const f = aFecha(hoy);
  const dia = f.getDate();
  if (periodo === "mes") {
    const anteriorInicio = inicioDeMes(hoy, 1);
    return {
      actual: { inicio: inicioDeMes(hoy), fin: hoy },
      anterior: { inicio: anteriorInicio, fin: mismoDiaEn(anteriorInicio, dia) },
      meses: 1,
    };
  }
  if (periodo === "trimestre") {
    const anteriorInicio = inicioDeMes(hoy, 5);
    return {
      actual: { inicio: inicioDeMes(hoy, 2), fin: hoy },
      anterior: { inicio: anteriorInicio, fin: mismoDiaEn(inicioDeMes(hoy, 3), dia) },
      meses: 3,
    };
  }
  const ano = f.getFullYear();
  const finAnterior = new Date(ano - 1, f.getMonth(), 1);
  return {
    actual: { inicio: `${ano}-01-01`, fin: hoy },
    anterior: { inicio: `${ano - 1}-01-01`, fin: mismoDiaEn(aIso(finAnterior), dia) },
    meses: f.getMonth() + 1,
  };
}

const enRango = (iso: string | null, r: Rango) => iso !== null && iso >= r.inicio && iso <= r.fin;

// ---------- Indicadores ----------

export interface Indicadores {
  empresasIdentificadas: number;
  leadsNuevos: number;
  contactadas: number;
  respondieron: number;
  /** null si hay menos de MINIMO_PARA_TASA contactadas. */
  tasaRespuesta: number | null;
  ganadas: number;
  cerradas: number;
  /** null si hay menos de MINIMO_PARA_TASA cerradas. */
  tasaCierre: number | null;
  ingresos: number;
  meta: number;
  pipelineTotal: number;
  pipelinePonderado: number;
  abiertas: number;
  /** null si no hubo ganadas. */
  cicloVenta: number | null;
}

const ETAPAS = config.etapas;
const indiceEtapa = (e: EtapaAbierta) => ETAPAS.indexOf(e);

function fechaEntrada(o: Oportunidad, etapa: EtapaAbierta): string | null {
  return o.historialEtapas.find((h) => h.etapa === etapa)?.desde ?? null;
}

/** Etapa más avanzada a la que llegó la oportunidad (−1 si no tiene historial). */
function etapaMaxima(o: Oportunidad): number {
  return o.historialEtapas.reduce((max, h) => Math.max(max, indiceEtapa(h.etapa)), -1);
}

function llegoA(o: Oportunidad, etapa: EtapaAbierta): boolean {
  return o.estado === "Ganada" || etapaMaxima(o) >= indiceEtapa(etapa);
}

/** Pipeline abierto tal como estaba al cierre del día `corte`, con la probabilidad por defecto de cada etapa. */
function pipelineAl(oportunidades: Oportunidad[], corte: string) {
  let total = 0;
  let ponderado = 0;
  let abiertas = 0;
  for (const o of oportunidades) {
    if (o.fechaCreacion > corte) continue;
    if (o.fechaCierre !== null && o.fechaCierre <= corte) continue;
    const etapa = [...o.historialEtapas].reverse().find((h) => h.desde <= corte)?.etapa ?? "Por contactar";
    total += o.valor;
    ponderado += (o.valor * config.probabilidadPorEtapa[etapa]) / 100;
    abiertas += 1;
  }
  return { total, ponderado, abiertas };
}

export function indicadores(d: DatosCrm, r: Rango, meses: number, esActual: boolean): Indicadores {
  const ops = d.oportunidades;
  const contactadas = ops.filter((o) => enRango(fechaEntrada(o, "Contactado"), r));
  const respondieron = contactadas.filter((o) => llegoA(o, "Conversación")).length;
  const cerradas = ops.filter((o) => o.estado !== "Abierta" && enRango(o.fechaCierre, r));
  const ganadas = cerradas.filter((o) => o.estado === "Ganada");

  let pipeline: { total: number; ponderado: number; abiertas: number };
  if (esActual) {
    const abiertas = ops.filter((o) => o.estado === "Abierta");
    pipeline = {
      total: abiertas.reduce((s, o) => s + o.valor, 0),
      ponderado: abiertas.reduce((s, o) => s + (o.valor * o.probabilidad) / 100, 0),
      abiertas: abiertas.length,
    };
  } else {
    pipeline = pipelineAl(ops, r.fin);
  }

  return {
    empresasIdentificadas: d.empresas.filter((e) => enRango(e.fechaAlta, r)).length,
    leadsNuevos: ops.filter((o) => enRango(o.fechaCreacion, r)).length,
    contactadas: contactadas.length,
    respondieron,
    tasaRespuesta: contactadas.length >= MINIMO_PARA_TASA ? respondieron / contactadas.length : null,
    ganadas: ganadas.length,
    cerradas: cerradas.length,
    tasaCierre: cerradas.length >= MINIMO_PARA_TASA ? ganadas.length / cerradas.length : null,
    ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
    meta: config.metaMensualIngresos * meses,
    pipelineTotal: pipeline.total,
    pipelinePonderado: pipeline.ponderado,
    abiertas: pipeline.abiertas,
    cicloVenta:
      ganadas.length > 0
        ? ganadas.reduce((s, o) => s + diasEntre(o.fechaCreacion, o.fechaCierre ?? o.fechaCreacion), 0) /
          ganadas.length
        : null,
  };
}

// ---------- Embudo ----------

export type PasoEmbudo =
  | "Empresas identificadas"
  | "Con contacto"
  | "Contactado"
  | "Conversación"
  | "Diagnóstico"
  | "Propuesta enviada"
  | "Ganada";

export interface EtapaEmbudo {
  paso: PasoEmbudo;
  /** Nombre corto para la gráfica. */
  etiqueta: string;
  valor: number;
  /** A dónde lleva un clic en la etapa. */
  ruta: string;
}

export function rutaPipeline(filtro: Record<string, string>): string {
  return `/pipeline?${new URLSearchParams(filtro).toString()}`;
}

export function rutaEmpresas(filtro: Record<string, string>): string {
  return `/empresas?${new URLSearchParams(filtro).toString()}`;
}

/**
 * Embudo del periodo. Parte de las empresas que entraron al embudo en el periodo (dadas de alta
 * o con una oportunidad creada en él) y sigue a las oportunidades creadas en el periodo.
 * Cada paso cuenta a quienes llegaron a él o más lejos, así que nunca crece.
 */
export function embudo(d: DatosCrm, r: Rango): EtapaEmbudo[] {
  const ops = d.oportunidades.filter((o) => enRango(o.fechaCreacion, r));
  const base = new Set<string>([
    ...d.empresas.filter((e) => enRango(e.fechaAlta, r)).map((e) => e.id),
    ...ops.map((o) => o.empresaId),
  ]);
  const conContacto = new Set(d.contactos.map((c) => c.empresaId));
  const conOportunidad = new Set(ops.map((o) => o.empresaId));
  const contacto = [...base].filter((id) => conContacto.has(id) || conOportunidad.has(id)).length;

  const crudo: Omit<EtapaEmbudo, "valor">[] = [
    { paso: "Empresas identificadas", etiqueta: "Identificadas", ruta: rutaEmpresas({ estado: "Identificada" }) },
    { paso: "Con contacto", etiqueta: "Con contacto", ruta: rutaEmpresas({ estado: "Con contacto" }) },
    { paso: "Contactado", etiqueta: "Contactado", ruta: rutaPipeline({ etapa: "Contactado" }) },
    { paso: "Conversación", etiqueta: "Conversación", ruta: rutaPipeline({ etapa: "Conversación" }) },
    { paso: "Diagnóstico", etiqueta: "Diagnóstico", ruta: rutaPipeline({ etapa: "Diagnóstico" }) },
    { paso: "Propuesta enviada", etiqueta: "Propuesta", ruta: rutaPipeline({ etapa: "Propuesta enviada" }) },
    { paso: "Ganada", etiqueta: "Ganada", ruta: rutaPipeline({ etapa: "Ganada" }) },
  ];
  const valores = [
    base.size,
    contacto,
    ops.filter((o) => llegoA(o, "Contactado")).length,
    ops.filter((o) => llegoA(o, "Conversación")).length,
    ops.filter((o) => llegoA(o, "Diagnóstico")).length,
    ops.filter((o) => llegoA(o, "Propuesta enviada")).length,
    ops.filter((o) => o.estado === "Ganada").length,
  ];
  let tope = Infinity;
  return crudo.map((p, i) => {
    tope = Math.min(tope, valores[i]);
    return { ...p, valor: tope };
  });
}

// ---------- Tiempo en cada etapa ----------

export interface TiempoEtapa {
  etapa: EtapaAbierta;
  /** Días promedio; null si ninguna oportunidad pasó por la etapa en el periodo. */
  dias: number | null;
  oportunidades: number;
}

export interface TiemposEtapas {
  etapas: TiempoEtapa[];
  /** Promedio de todas las estancias del periodo. */
  promedio: number | null;
}

/**
 * Días que pasan las oportunidades en cada etapa. Cuenta cada estancia que se cruzó con el
 * periodo, completa: desde que entró a la etapa hasta que salió (o hasta hoy si sigue ahí).
 */
export function tiemposPorEtapa(d: DatosCrm, r: Rango, hoy: string): TiemposEtapas {
  const suma = new Map<EtapaAbierta, { dias: number; n: number }>();
  let total = 0;
  let n = 0;
  for (const o of d.oportunidades) {
    o.historialEtapas.forEach((h, i) => {
      const salida = o.historialEtapas[i + 1]?.desde ?? o.fechaCierre ?? hoy;
      if (h.desde > r.fin || salida < r.inicio) return;
      const dias = Math.max(0, diasEntre(h.desde, salida));
      const actual = suma.get(h.etapa) ?? { dias: 0, n: 0 };
      suma.set(h.etapa, { dias: actual.dias + dias, n: actual.n + 1 });
      total += dias;
      n += 1;
    });
  }
  return {
    etapas: ETAPAS.map((etapa) => {
      const s = suma.get(etapa);
      return { etapa, dias: s ? s.dias / s.n : null, oportunidades: s?.n ?? 0 };
    }),
    promedio: n > 0 ? total / n : null,
  };
}

/** La etapa donde más se detienen, si pasa al menos el doble del promedio. */
export function cuelloDeBotella(t: TiemposEtapas): { etapa: EtapaAbierta; dias: number; veces: number } | null {
  if (t.promedio === null || t.promedio === 0) return null;
  const candidatas = t.etapas.filter((e) => e.dias !== null && e.oportunidades >= 2);
  if (candidatas.length === 0) return null;
  const peor = candidatas.reduce((a, b) => ((b.dias ?? 0) > (a.dias ?? 0) ? b : a));
  const veces = (peor.dias ?? 0) / t.promedio;
  return veces >= 2 ? { etapa: peor.etapa, dias: peor.dias ?? 0, veces } : null;
}

// ---------- Por fuente ----------

export interface FilaFuente {
  fuente: Fuente;
  leads: number;
  ganadas: number;
  cerradas: number;
  tasaCierre: number | null;
  ingresos: number;
}

export function porFuente(d: DatosCrm, r: Rango): FilaFuente[] {
  return config.fuentes
    .map((fuente) => {
      const deFuente = d.oportunidades.filter((o) => o.fuente === fuente);
      const cerradas = deFuente.filter((o) => o.estado !== "Abierta" && enRango(o.fechaCierre, r));
      const ganadas = cerradas.filter((o) => o.estado === "Ganada");
      return {
        fuente,
        leads: deFuente.filter((o) => enRango(o.fechaCreacion, r)).length,
        ganadas: ganadas.length,
        cerradas: cerradas.length,
        tasaCierre: cerradas.length > 0 ? ganadas.length / cerradas.length : null,
        ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
      };
    })
    .filter((f) => f.leads > 0 || f.cerradas > 0)
    .sort((a, b) => b.ingresos - a.ingresos || b.leads - a.leads);
}

/** Compara la fuente que mejor cierra con la que peor cierra (ambas con al menos 2 cerradas y tasa > 0). */
export function comparacionFuentes(filas: FilaFuente[]): { mejor: Fuente; peor: Fuente; veces: number } | null {
  const validas = filas.filter((f) => f.cerradas >= 2 && (f.tasaCierre ?? 0) > 0);
  if (validas.length < 2) return null;
  const orden = [...validas].sort((a, b) => (b.tasaCierre ?? 0) - (a.tasaCierre ?? 0));
  const mejor = orden[0];
  const peor = orden[orden.length - 1];
  const veces = (mejor.tasaCierre ?? 0) / (peor.tasaCierre ?? 1);
  return veces >= 1.5 ? { mejor: mejor.fuente, peor: peor.fuente, veces } : null;
}

// ---------- Motivos de pérdida ----------

export interface FilaMotivo {
  motivo: MotivoPerdida;
  oportunidades: number;
  valor: number;
}

export function motivosDePerdida(d: DatosCrm, r: Rango): FilaMotivo[] {
  const perdidas = d.oportunidades.filter((o) => o.estado === "Perdida" && enRango(o.fechaCierre, r));
  return config.motivosPerdida
    .map((motivo) => {
      const delMotivo = perdidas.filter((o) => o.motivoPerdida === motivo);
      return {
        motivo,
        oportunidades: delMotivo.length,
        valor: delMotivo.reduce((s, o) => s + o.valor, 0),
      };
    })
    .filter((m) => m.oportunidades > 0)
    .sort((a, b) => b.oportunidades - a.oportunidades || b.valor - a.valor);
}

// ---------- Tendencia ----------

export interface MesTendencia {
  /** "2026-08" */
  clave: string;
  inicio: string;
  leads: number;
  ganadas: number;
  /** El mes en curso, que todavía no termina. */
  enCurso: boolean;
}

export function tendencia(d: DatosCrm, hoy: string, meses = 6): MesTendencia[] {
  return Array.from({ length: meses }, (_, i) => {
    const inicio = inicioDeMes(hoy, meses - 1 - i);
    const clave = inicio.slice(0, 7);
    return {
      clave,
      inicio,
      leads: d.oportunidades.filter((o) => o.fechaCreacion.startsWith(clave)).length,
      ganadas: d.oportunidades.filter((o) => o.estado === "Ganada" && o.fechaCierre?.startsWith(clave)).length,
      enCurso: i === meses - 1,
    };
  });
}

// ---------- Utilidades de fechas para textos ----------

const mesCorto = new Intl.DateTimeFormat(config.locale, { month: "short" });
const mesLargo = new Intl.DateTimeFormat(config.locale, { month: "long" });

export function nombreMesCorto(iso: string): string {
  return mesCorto.format(aFecha(iso)).replace(".", "");
}

export function nombreMes(iso: string): string {
  const t = mesLargo.format(aFecha(iso));
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** "1 – 15 dic", "1 nov – 15 ene", con año si no es el de hoy o si el rango cruza años. */
export function etiquetaRango(r: Rango, hoy: string): string {
  const a = aFecha(r.inicio);
  const b = aFecha(r.fin);
  const anoHoy = aFecha(hoy).getFullYear();
  const mismoMes = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  const mostrarAno = a.getFullYear() !== b.getFullYear() || b.getFullYear() !== anoHoy;
  const finTexto = `${b.getDate()} ${nombreMesCorto(r.fin)}${mostrarAno ? ` ${b.getFullYear()}` : ""}`;
  if (mismoMes) return `${a.getDate()} – ${finTexto}`;
  const anoInicio = a.getFullYear() !== b.getFullYear() ? ` ${a.getFullYear()}` : "";
  return `${a.getDate()} ${nombreMesCorto(r.inicio)}${anoInicio} – ${finTexto}`;
}
