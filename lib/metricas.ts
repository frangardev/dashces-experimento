// Cálculos de la página Métricas como funciones puras sobre DatosCrm.

import { HOY, config } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { oportunidadesSinPaso } from "@/lib/crm";
import { diasEntre, sumarDias } from "@/lib/fechas";
import type { EtapaAbierta, Fuente, MotivoPerdida, Oportunidad } from "@/lib/tipos";

/** Mínimo de casos para que una tasa sea confiable. */
export const MIN_MUESTRA = 5;

// ---------- periodos ----------

export type Periodo = "mes" | "3m" | "anio";

export interface Rango {
  inicio: string;
  fin: string;
}

export interface Rangos {
  actual: Rango;
  anterior: Rango;
  /** Meses de meta que cubre el periodo actual. */
  meses: number;
  /** "vs. mes anterior". */
  referencia: string;
}

function partes(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return { a, m, d };
}

function aIso(a: number, m: number, d: number): string {
  return new Date(Date.UTC(a, m - 1, d)).toISOString().slice(0, 10);
}

function diasDelMes(a: number, m: number): number {
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

/** Suma meses conservando el día (recortado al último día del mes). */
function sumarMeses(iso: string, n: number): string {
  const { a, m, d } = partes(iso);
  const base = new Date(Date.UTC(a, m - 1 + n, 1));
  const a2 = base.getUTCFullYear();
  const m2 = base.getUTCMonth() + 1;
  return aIso(a2, m2, Math.min(d, diasDelMes(a2, m2)));
}

export function rangos(periodo: Periodo, hoy: string = HOY): Rangos {
  const { a, m } = partes(hoy);
  switch (periodo) {
    case "mes": {
      const inicio = aIso(a, m, 1);
      return {
        actual: { inicio, fin: hoy },
        anterior: { inicio: sumarMeses(inicio, -1), fin: sumarMeses(hoy, -1) },
        meses: 1,
        referencia: "vs. mes anterior",
      };
    }
    case "3m": {
      const inicio = sumarDias(sumarMeses(hoy, -3), 1);
      const finAnterior = sumarDias(inicio, -1);
      return {
        actual: { inicio, fin: hoy },
        anterior: { inicio: sumarDias(sumarMeses(finAnterior, -3), 1), fin: finAnterior },
        meses: 3,
        referencia: "vs. 3 meses anteriores",
      };
    }
    case "anio":
      return {
        actual: { inicio: aIso(a, 1, 1), fin: hoy },
        anterior: { inicio: aIso(a - 1, 1, 1), fin: sumarMeses(hoy, -12) },
        meses: m,
        referencia: "vs. año anterior",
      };
  }
}

const fmtDia = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const fmtMes = new Intl.DateTimeFormat("es-MX", { month: "short", timeZone: "UTC" });

function fechaDia(iso: string): string {
  const { a, m, d } = partes(iso);
  return fmtDia.format(new Date(Date.UTC(a, m - 1, d))).replace(".", "");
}

/** "1 ene 2027 – 15 ene 2027". */
export function textoRango(r: Rango): string {
  return `${fechaDia(r.inicio)} – ${fechaDia(r.fin)}`;
}

function dentro(fecha: string | null, r: Rango): boolean {
  return fecha !== null && fecha >= r.inicio && fecha <= r.fin;
}

// ---------- etapas ----------

const ETAPAS = config.etapas;
const NIVEL_GANADA = ETAPAS.length;

/** Etapa más avanzada que alcanzó la oportunidad (índice de config.etapas; Ganada = 6). */
export function nivelAlcanzado(o: Oportunidad): number {
  if (o.estado === "Ganada") return NIVEL_GANADA;
  const indices = o.historialEtapas.map((h) => ETAPAS.indexOf(h.etapa));
  if (o.estado === "Abierta") indices.push(ETAPAS.indexOf(o.etapa as EtapaAbierta));
  return Math.max(-1, ...indices);
}

function etapaAl(o: Oportunidad, fecha: string): EtapaAbierta | null {
  let etapa: EtapaAbierta | null = null;
  for (const h of o.historialEtapas) if (h.desde <= fecha) etapa = h.etapa;
  return etapa;
}

function abiertaAl(o: Oportunidad, fecha: string): boolean {
  if (o.fechaCreacion > fecha) return false;
  if (o.estado === "Abierta") return true;
  return o.fechaCierre !== null && o.fechaCierre > fecha;
}

// ---------- indicadores ----------

export interface Tasa {
  /** Casos en el numerador. */
  si: number;
  /** Casos en el denominador. */
  total: number;
  /** null si no hay muestra suficiente (MIN_MUESTRA). */
  tasa: number | null;
}

function tasa(si: number, total: number): Tasa {
  return { si, total, tasa: total >= MIN_MUESTRA ? si / total : null };
}

export interface Indicadores {
  empresas: number;
  leads: number;
  respuesta: Tasa;
  cierre: Tasa;
  ingresos: number;
  ganadas: number;
  pipeline: { total: number; ponderado: number; abiertas: number };
  /** Días promedio de creación a ganada; null sin ganadas. */
  ciclo: number | null;
}

export function pipelineAl(datos: DatosCrm, fecha: string) {
  let total = 0;
  let ponderado = 0;
  let abiertas = 0;
  for (const o of datos.oportunidades) {
    if (!abiertaAl(o, fecha)) continue;
    const etapa = o.estado === "Abierta" && fecha >= HOY ? (o.etapa as EtapaAbierta) : etapaAl(o, fecha);
    if (etapa === null) continue;
    const prob = o.estado === "Abierta" && fecha >= HOY ? o.probabilidad : config.probabilidadPorEtapa[etapa];
    abiertas += 1;
    total += o.valor;
    ponderado += (o.valor * prob) / 100;
  }
  return { total, ponderado: Math.round(ponderado), abiertas };
}

export function indicadores(datos: DatosCrm, r: Rango): Indicadores {
  const opps = datos.oportunidades;
  const contactadas = opps.filter((o) => dentro(o.historialEtapas.find((h) => h.etapa === "Contactado")?.desde ?? null, r));
  const respondieron = contactadas.filter((o) => nivelAlcanzado(o) >= ETAPAS.indexOf("Conversación"));
  const cerradas = opps.filter((o) => o.estado !== "Abierta" && dentro(o.fechaCierre, r));
  const ganadas = cerradas.filter((o) => o.estado === "Ganada");
  const ciclos = ganadas.map((o) => diasEntre(o.fechaCreacion, o.fechaCierre as string));

  return {
    empresas: datos.empresas.filter((e) => dentro(e.fechaAlta, r)).length,
    leads: opps.filter((o) => dentro(o.fechaCreacion, r)).length,
    respuesta: tasa(respondieron.length, contactadas.length),
    cierre: tasa(ganadas.length, cerradas.length),
    ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
    ganadas: ganadas.length,
    pipeline: pipelineAl(datos, r.fin),
    ciclo: ciclos.length > 0 ? Math.round(ciclos.reduce((s, d) => s + d, 0) / ciclos.length) : null,
  };
}

// ---------- embudo ----------

export interface PasoEmbudo {
  label: string;
  value: number;
  /** Lista filtrada por este paso. */
  href: string;
}

const enPipeline = (param: string, valor: string) => `/pipeline?${param}=${encodeURIComponent(valor)}`;
const enEmpresas = (estado: string) => `/empresas?estado=${encodeURIComponent(estado)}`;

/** Cohorte: empresas identificadas en el periodo y hasta dónde llegó cada una. */
export function embudo(datos: DatosCrm, r: Rango): PasoEmbudo[] {
  const cohorte = datos.empresas.filter((e) => dentro(e.fechaAlta, r));
  const conContactoIds = new Set(datos.contactos.map((c) => c.empresaId));
  const nivelPorEmpresa = new Map<string, number>();
  for (const o of datos.oportunidades) {
    nivelPorEmpresa.set(o.empresaId, Math.max(nivelPorEmpresa.get(o.empresaId) ?? -1, nivelAlcanzado(o)));
  }
  const nivel = (id: string) => nivelPorEmpresa.get(id) ?? -1;
  const llegaron = (n: number) => cohorte.filter((e) => nivel(e.id) >= n).length;

  const conContacto = cohorte.filter(
    (e) =>
      e.estado === "Con contacto" ||
      e.estado === "En proceso" ||
      e.estado === "Cliente" ||
      conContactoIds.has(e.id) ||
      nivel(e.id) >= 0,
  ).length;

  const pasoOpp = (etapa: EtapaAbierta): PasoEmbudo => ({
    label: etapa,
    value: llegaron(ETAPAS.indexOf(etapa)),
    href: enPipeline("etapa", etapa),
  });

  return [
    { label: "Empresas identificadas", value: cohorte.length, href: enEmpresas("Identificada") },
    { label: "Con contacto", value: conContacto, href: enEmpresas("Con contacto") },
    pasoOpp("Contactado"),
    pasoOpp("Conversación"),
    pasoOpp("Diagnóstico"),
    pasoOpp("Propuesta enviada"),
    { label: "Ganada", value: llegaron(NIVEL_GANADA), href: enPipeline("etapa", "Ganada") },
  ];
}

// ---------- por fuente ----------

export interface FilaFuente {
  fuente: Fuente;
  leads: number;
  cierre: Tasa;
  ingresos: number;
  href: string;
}

export function porFuente(datos: DatosCrm, r: Rango): FilaFuente[] {
  return config.fuentes
    .map((fuente) => {
      const deFuente = datos.oportunidades.filter((o) => o.fuente === fuente);
      const cerradas = deFuente.filter((o) => o.estado !== "Abierta" && dentro(o.fechaCierre, r));
      const ganadas = cerradas.filter((o) => o.estado === "Ganada");
      return {
        fuente,
        leads: deFuente.filter((o) => dentro(o.fechaCreacion, r)).length,
        // Por fuente la muestra es chica: se calcula con cualquier cierre.
        cierre: { si: ganadas.length, total: cerradas.length, tasa: cerradas.length > 0 ? ganadas.length / cerradas.length : null },
        ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
        href: enPipeline("fuente", fuente),
      };
    })
    .sort((a, b) => b.ingresos - a.ingresos || b.leads - a.leads);
}

// ---------- tiempo en cada etapa ----------

export interface TiempoEtapa {
  etapa: EtapaAbierta;
  /** Días promedio; null sin datos. */
  dias: number | null;
  casos: number;
}

/** Tramos de etapa que empezaron en el periodo; los que siguen abiertos cuentan hasta hoy. */
export function tiempoPorEtapa(datos: DatosCrm, r: Rango): { etapas: TiempoEtapa[]; promedio: number | null } {
  const tramos = new Map<EtapaAbierta, number[]>(ETAPAS.map((e) => [e, []]));
  for (const o of datos.oportunidades) {
    o.historialEtapas.forEach((h, i) => {
      if (!dentro(h.desde, r)) return;
      const siguiente = o.historialEtapas[i + 1]?.desde ?? o.fechaCierre ?? HOY;
      tramos.get(h.etapa)?.push(Math.max(0, diasEntre(h.desde, siguiente)));
    });
  }
  const todos = [...tramos.values()].flat();
  const promedio = (xs: number[]) => (xs.length > 0 ? xs.reduce((s, d) => s + d, 0) / xs.length : null);
  return {
    etapas: ETAPAS.map((etapa) => {
      const xs = tramos.get(etapa) ?? [];
      const p = promedio(xs);
      return { etapa, dias: p === null ? null : Math.round(p), casos: xs.length };
    }),
    promedio: promedio(todos),
  };
}

// ---------- motivos de pérdida ----------

export interface FilaMotivo {
  motivo: MotivoPerdida;
  oportunidades: number;
  valor: number;
  href: string;
}

export function motivosPerdida(datos: DatosCrm, r: Rango): FilaMotivo[] {
  const perdidas = datos.oportunidades.filter((o) => o.estado === "Perdida" && dentro(o.fechaCierre, r));
  return config.motivosPerdida
    .map((motivo) => {
      const xs = perdidas.filter((o) => o.motivoPerdida === motivo);
      return {
        motivo,
        oportunidades: xs.length,
        valor: xs.reduce((s, o) => s + o.valor, 0),
        href: enPipeline("motivo", motivo),
      };
    })
    .filter((f) => f.oportunidades > 0)
    .sort((a, b) => b.oportunidades - a.oportunidades || b.valor - a.valor);
}

// ---------- tendencia ----------

export interface MesTendencia {
  clave: string;
  /** "ene", "feb"… */
  mes: string;
  /** "enero de 2027", para lector de pantalla. */
  mesLargo: string;
  leads: number;
  ganadas: number;
}

const fmtMesLargo = new Intl.DateTimeFormat("es-MX", { month: "long", year: "numeric", timeZone: "UTC" });

export function tendencia(datos: DatosCrm, meses = 6, hoy: string = HOY): MesTendencia[] {
  const { a, m } = partes(hoy);
  return Array.from({ length: meses }, (_, i) => {
    const fecha = new Date(Date.UTC(a, m - 1 - (meses - 1 - i), 1));
    const clave = fecha.toISOString().slice(0, 7);
    return {
      clave,
      mes: fmtMes.format(fecha).replace(".", ""),
      mesLargo: fmtMesLargo.format(fecha),
      leads: datos.oportunidades.filter((o) => o.fechaCreacion.startsWith(clave)).length,
      ganadas: datos.oportunidades.filter((o) => o.estado === "Ganada" && o.fechaCierre?.startsWith(clave)).length,
    };
  });
}

// ---------- disciplina ----------

export function disciplina(datos: DatosCrm) {
  return {
    vencidas: datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento < HOY).length,
    sinPaso: oportunidadesSinPaso(datos).length,
  };
}

// ---------- diagnóstico ----------

function veces(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/** De uno a tres hallazgos calculados con reglas fijas. */
export function diagnostico(
  pasos: PasoEmbudo[],
  tiempos: ReturnType<typeof tiempoPorEtapa>,
  fuentes: FilaFuente[],
  caida: number | null,
): string[] {
  const mensajes: string[] = [];

  // 1. La mayor caída del embudo.
  if (caida !== null && caida > 0 && pasos[caida - 1].value >= MIN_MUESTRA) {
    const n = Math.round((pasos[caida].value / pasos[caida - 1].value) * 10);
    mensajes.push(
      `La mayor caída está entre ${pasos[caida - 1].label} y ${pasos[caida].label}: pasan ${n} de cada 10`,
    );
  }

  // 2. Una etapa que tarda al menos el doble que el promedio.
  if (tiempos.promedio !== null && tiempos.promedio > 0) {
    const lenta = tiempos.etapas
      .filter((t) => t.dias !== null && t.casos >= 2)
      .sort((a, b) => (b.dias ?? 0) - (a.dias ?? 0))[0];
    if (lenta?.dias != null) {
      const razon = lenta.dias / tiempos.promedio;
      if (razon >= 2) {
        const cuanto = razon >= 4 ? `${veces(razon)} veces` : razon >= 3 ? "el triple" : "el doble";
        mensajes.push(`Las oportunidades pasan ${lenta.dias} días en ${lenta.etapa}, ${cuanto} que el promedio`);
      }
    }
  }

  // 3. Una fuente que cierra mucho más que otra (ambas con al menos 2 cierres y tasa > 0).
  const comparables = fuentes.filter((f) => f.cierre.total >= 2 && (f.cierre.tasa ?? 0) > 0);
  if (comparables.length >= 2) {
    const orden = [...comparables].sort((a, b) => (b.cierre.tasa ?? 0) - (a.cierre.tasa ?? 0));
    const mejor = orden[0];
    const peor = orden[orden.length - 1];
    const razon = (mejor.cierre.tasa ?? 0) / (peor.cierre.tasa ?? 1);
    if (razon >= 1.5) {
      mensajes.push(`${mejor.fuente} cierra ${veces(razon)} veces más que ${peor.fuente}`);
    }
  }

  return mensajes.slice(0, 3);
}
