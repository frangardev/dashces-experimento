// Cálculos de la página Métricas. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import { diaMes, diferenciaDias, sumarDias } from "@/lib/fechas";
import { oportunidadesSinPaso } from "@/lib/hoy";
import type { DatosCrm } from "@/lib/store";
import type { EtapaAbierta, Fuente, MotivoPerdida, Oportunidad } from "@/lib/tipos";

/** Mínimos para calcular una tasa sin que dos o tres casos la vuelvan ruido. */
export const MIN_CERRADAS = 5;
export const MIN_CONTACTADAS = 5;

export type Periodo = "mes" | "trimestre" | "anio";

export const PERIODOS: { value: Periodo; label: string }[] = [
  { value: "mes", label: "Este mes" },
  { value: "trimestre", label: "Últimos 3 meses" },
  { value: "anio", label: "Este año" },
];

export interface Rango {
  inicio: string;
  fin: string;
}

export interface RangosPeriodo {
  actual: Rango;
  anterior: Rango;
  /** Meses de meta de ingresos que cubre el periodo. */
  mesesMeta: number;
  /** "vs. 1–15 dic" */
  referencia: string;
  /** "en lo que va de enero" */
  nombre: string;
}

// ---------------------------------------------------------------------------
// Fechas

function partes(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return { a, m, d };
}

function iso(a: number, m: number, d: number): string {
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function diasDelMes(a: number, m: number): number {
  return new Date(Date.UTC(a, m, 0)).getUTCDate();
}

/** Suma meses; si el día no existe en el mes destino, usa el último. */
function sumarMeses(fecha: string, n: number): string {
  const { a, m, d } = partes(fecha);
  const total = a * 12 + (m - 1) + n;
  const na = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return iso(na, nm, Math.min(d, diasDelMes(na, nm)));
}

const fmtMes = new Intl.DateTimeFormat("es-MX", { month: "long", timeZone: "UTC" });
const fmtMesCorto = new Intl.DateTimeFormat("es-MX", { month: "short", timeZone: "UTC" });

function nombreMes(fecha: string): string {
  const { a, m } = partes(fecha);
  return fmtMes.format(new Date(Date.UTC(a, m - 1, 1)));
}

/** "1–15 dic", "16 jul – 15 oct", "1–15 ene 2026" */
export function rangoCorto(r: Rango, hoy: string): string {
  const i = partes(r.inicio);
  const f = partes(r.fin);
  const anio = f.a !== partes(hoy).a ? ` ${f.a}` : "";
  if (i.a === f.a && i.m === f.m) {
    const mes = diaMes(r.fin).replace(/^\d+\s*/, "");
    return `${i.d}–${f.d} ${mes}${anio}`;
  }
  const anioInicio = i.a !== f.a ? ` ${i.a}` : "";
  return `${diaMes(r.inicio)}${anioInicio} – ${diaMes(r.fin)}${anio}`;
}

/** El periodo actual y el anterior del mismo largo, para comparar en igualdad de días. */
export function rangosDe(periodo: Periodo, hoy: string): RangosPeriodo {
  const { a, m, d } = partes(hoy);
  let actual: Rango;
  let anterior: Rango;
  let mesesMeta: number;
  let nombre: string;

  if (periodo === "mes") {
    actual = { inicio: iso(a, m, 1), fin: hoy };
    const inicioAnterior = sumarMeses(actual.inicio, -1);
    const pa = partes(inicioAnterior);
    anterior = { inicio: inicioAnterior, fin: iso(pa.a, pa.m, Math.min(d, diasDelMes(pa.a, pa.m))) };
    mesesMeta = 1;
    nombre = `en lo que va de ${nombreMes(hoy)}`;
  } else if (periodo === "trimestre") {
    actual = { inicio: sumarDias(sumarMeses(hoy, -3), 1), fin: hoy };
    anterior = { inicio: sumarDias(sumarMeses(hoy, -6), 1), fin: sumarMeses(hoy, -3) };
    mesesMeta = 3;
    nombre = "en los últimos 3 meses";
  } else {
    actual = { inicio: iso(a, 1, 1), fin: hoy };
    anterior = { inicio: iso(a - 1, 1, 1), fin: iso(a - 1, m, Math.min(d, diasDelMes(a - 1, m))) };
    mesesMeta = m;
    nombre = `en lo que va de ${a}`;
  }

  return { actual, anterior, mesesMeta, nombre, referencia: `vs. ${rangoCorto(anterior, hoy)}` };
}

const enRango = (fecha: string | null | undefined, r: Rango) => !!fecha && fecha >= r.inicio && fecha <= r.fin;

// ---------------------------------------------------------------------------
// Etapas

const ORDEN_ETAPA = new Map<EtapaAbierta, number>(config.etapas.map((e, i) => [e, i]));

/** Índice de la etapa más avanzada que tocó la oportunidad (-1 si no tiene historial). */
function etapaMaxima(o: Oportunidad): number {
  return o.historialEtapas.reduce((max, h) => Math.max(max, ORDEN_ETAPA.get(h.etapa) ?? -1), -1);
}

function llegoA(o: Oportunidad, etapa: EtapaAbierta): boolean {
  return o.estado === "Ganada" || etapaMaxima(o) >= (ORDEN_ETAPA.get(etapa) ?? Infinity);
}

function entradaA(o: Oportunidad, etapa: EtapaAbierta): string | null {
  return o.historialEtapas.find((h) => h.etapa === etapa)?.desde ?? null;
}

/** Etapa en la que estaba la oportunidad el día `fecha` (null si aún no existía o ya estaba cerrada). */
function etapaEn(o: Oportunidad, fecha: string): EtapaAbierta | null {
  if (o.fechaCreacion > fecha) return null;
  if (o.estado !== "Abierta" && o.fechaCierre && o.fechaCierre <= fecha) return null;
  let etapa: EtapaAbierta | null = null;
  for (const h of o.historialEtapas) if (h.desde <= fecha) etapa = h.etapa;
  return etapa ?? o.historialEtapas[0]?.etapa ?? null;
}

// ---------------------------------------------------------------------------
// Indicadores

export interface Indicadores {
  empresasIdentificadas: number;
  leads: number;
  contactadas: number;
  respondieron: number;
  /** 0–1, o null si hay menos de MIN_CONTACTADAS. */
  tasaRespuesta: number | null;
  cerradas: number;
  ganadas: number;
  /** 0–1, o null si hay menos de MIN_CERRADAS. */
  tasaCierre: number | null;
  ingresos: number;
  meta: number;
  pipelineTotal: number;
  pipelinePonderado: number;
  pipelineAbiertas: number;
  /** Días promedio de creación a ganada, o null si no se ganó ninguna. */
  cicloVenta: number | null;
}

function pipelineEn(datos: DatosCrm, fecha: string, hoy: string) {
  let total = 0;
  let ponderado = 0;
  let abiertas = 0;
  for (const o of datos.oportunidades) {
    const etapa = etapaEn(o, fecha);
    if (!etapa) continue;
    // Hoy vale la probabilidad que registró quien vende; en el pasado, la de la etapa.
    const probabilidad =
      fecha >= hoy && o.estado === "Abierta" ? o.probabilidad : config.probabilidadPorEtapa[etapa];
    total += o.valor;
    ponderado += (o.valor * probabilidad) / 100;
    abiertas += 1;
  }
  return { total, ponderado: Math.round(ponderado), abiertas };
}

export function indicadores(datos: DatosCrm, r: Rango, mesesMeta: number, hoy: string): Indicadores {
  const ops = datos.oportunidades;

  const contactadas = ops.filter((o) => enRango(entradaA(o, "Contactado"), r));
  const respondieron = contactadas.filter((o) => llegoA(o, "Conversación")).length;

  const cerradas = ops.filter((o) => o.estado !== "Abierta" && enRango(o.fechaCierre, r));
  const ganadas = cerradas.filter((o) => o.estado === "Ganada");

  const ciclos = ganadas.map((o) => diferenciaDias(o.fechaCreacion, o.fechaCierre!));
  const pipeline = pipelineEn(datos, r.fin, hoy);

  return {
    empresasIdentificadas: datos.empresas.filter((e) => enRango(e.fechaAlta, r)).length,
    leads: ops.filter((o) => enRango(o.fechaCreacion, r)).length,
    contactadas: contactadas.length,
    respondieron,
    tasaRespuesta: contactadas.length >= MIN_CONTACTADAS ? respondieron / contactadas.length : null,
    cerradas: cerradas.length,
    ganadas: ganadas.length,
    tasaCierre: cerradas.length >= MIN_CERRADAS ? ganadas.length / cerradas.length : null,
    ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
    meta: config.metaMensualIngresos * mesesMeta,
    pipelineTotal: pipeline.total,
    pipelinePonderado: pipeline.ponderado,
    pipelineAbiertas: pipeline.abiertas,
    cicloVenta: ciclos.length ? Math.round(ciclos.reduce((s, d) => s + d, 0) / ciclos.length) : null,
  };
}

// ---------------------------------------------------------------------------
// Embudo

export type PasoEmbudo =
  | "Empresas identificadas"
  | "Con contacto"
  | "Contactado"
  | "Conversación"
  | "Diagnóstico"
  | "Propuesta enviada"
  | "Ganada";

export const PASOS_EMBUDO: PasoEmbudo[] = [
  "Empresas identificadas",
  "Con contacto",
  "Contactado",
  "Conversación",
  "Diagnóstico",
  "Propuesta enviada",
  "Ganada",
];

const ETAPAS_EMBUDO: EtapaAbierta[] = ["Contactado", "Conversación", "Diagnóstico", "Propuesta enviada"];

export interface FilaEmbudo {
  paso: PasoEmbudo;
  cantidad: number;
  /** Fracción (0–1) que pasa al siguiente paso; null en el último o si este está en cero. */
  pasaAlSiguiente: number | null;
}

export interface Embudo {
  filas: FilaEmbudo[];
  /** Índice del paso de origen de la mayor caída (la caída va de `mayorCaida` a `mayorCaida + 1`). */
  mayorCaida: number | null;
}

/**
 * Empresas con movimiento en el periodo (identificadas, con una oportunidad creada,
 * que cambió de etapa o se cerró) y el paso más avanzado al que llegó cada una.
 * Cada paso es subconjunto del anterior, así que las conversiones nunca pasan de 100%.
 */
export function embudo(datos: DatosCrm, r: Rango): Embudo {
  const opsPorEmpresa = new Map<string, Oportunidad[]>();
  for (const o of datos.oportunidades) {
    const lista = opsPorEmpresa.get(o.empresaId) ?? [];
    lista.push(o);
    opsPorEmpresa.set(o.empresaId, lista);
  }
  const conContacto = new Set(datos.contactos.map((c) => c.empresaId));

  const cantidades = PASOS_EMBUDO.map(() => 0);
  for (const empresa of datos.empresas) {
    const ops = opsPorEmpresa.get(empresa.id) ?? [];
    const conMovimiento =
      enRango(empresa.fechaAlta, r) ||
      ops.some(
        (o) =>
          enRango(o.fechaCreacion, r) ||
          enRango(o.fechaCierre, r) ||
          o.historialEtapas.some((h) => enRango(h.desde, r)),
      );
    if (!conMovimiento) continue;

    let paso = 0;
    if (conContacto.has(empresa.id) || ops.length > 0 || ["Con contacto", "En proceso", "Cliente"].includes(empresa.estado))
      paso = 1;
    ETAPAS_EMBUDO.forEach((etapa, i) => {
      if (ops.some((o) => llegoA(o, etapa))) paso = Math.max(paso, i + 2);
    });
    if (empresa.estado === "Cliente" || ops.some((o) => o.estado === "Ganada")) paso = 6;

    for (let i = 0; i <= paso; i++) cantidades[i] += 1;
  }

  const filas: FilaEmbudo[] = PASOS_EMBUDO.map((paso, i) => ({
    paso,
    cantidad: cantidades[i],
    pasaAlSiguiente: i < cantidades.length - 1 && cantidades[i] > 0 ? cantidades[i + 1] / cantidades[i] : null,
  }));

  // La menor conversión; en empate gana el primer paso.
  let mayorCaida: number | null = null;
  let menor = Infinity;
  for (let i = 0; i < filas.length; i++) {
    const tasa = filas[i].pasaAlSiguiente;
    if (tasa !== null && tasa < menor) {
      menor = tasa;
      mayorCaida = i;
    }
  }
  return { filas, mayorCaida };
}

// ---------------------------------------------------------------------------
// Tiempo en cada etapa

export interface FilaTiempo {
  etapa: EtapaAbierta;
  /** Días promedio, o null si ninguna oportunidad pasó por la etapa en el periodo. */
  dias: number | null;
  oportunidades: number;
}

export interface TiempoEtapas {
  filas: FilaTiempo[];
  /** Promedio de todas las estancias del periodo. */
  promedio: number | null;
  /** Etapa más lenta con al menos dos oportunidades. */
  cuelloDeBotella: EtapaAbierta | null;
}

/**
 * Días que pasa cada oportunidad en cada etapa. Cuenta las estancias que tocan el periodo;
 * las que siguen en curso se miden hasta hoy, para que una etapa atorada sí aparezca.
 */
export function tiempoEnEtapas(datos: DatosCrm, r: Rango, hoy: string): TiempoEtapas {
  const sumas = new Map<EtapaAbierta, { dias: number; n: number }>();
  let total = 0;
  let n = 0;
  for (const o of datos.oportunidades) {
    o.historialEtapas.forEach((h, i) => {
      const siguiente = o.historialEtapas[i + 1]?.desde;
      const fin = siguiente ?? (o.estado === "Abierta" ? hoy : (o.fechaCierre ?? hoy));
      if (h.desde > r.fin || fin < r.inicio) return;
      const dias = Math.max(0, diferenciaDias(h.desde, fin));
      const s = sumas.get(h.etapa) ?? { dias: 0, n: 0 };
      sumas.set(h.etapa, { dias: s.dias + dias, n: s.n + 1 });
      total += dias;
      n += 1;
    });
  }
  const filas = config.etapas.map((etapa) => {
    const s = sumas.get(etapa);
    return { etapa, dias: s ? Math.round(s.dias / s.n) : null, oportunidades: s?.n ?? 0 };
  });
  const candidatas = filas.filter((f) => f.dias !== null && f.oportunidades >= 2);
  const cuello = candidatas.reduce<FilaTiempo | null>((max, f) => (!max || f.dias! > max.dias! ? f : max), null);
  return { filas, promedio: n ? total / n : null, cuelloDeBotella: cuello && cuello.dias! > 0 ? cuello.etapa : null };
}

// ---------------------------------------------------------------------------
// Por fuente

export interface FilaFuente {
  fuente: Fuente;
  leads: number;
  cerradas: number;
  ganadas: number;
  /** 0–1, o null si no cerró ninguna. */
  tasaCierre: number | null;
  ingresos: number;
}

export function porFuente(datos: DatosCrm, r: Rango): FilaFuente[] {
  return config.fuentes
    .map((fuente) => {
      const ops = datos.oportunidades.filter((o) => o.fuente === fuente);
      const cerradas = ops.filter((o) => o.estado !== "Abierta" && enRango(o.fechaCierre, r));
      const ganadas = cerradas.filter((o) => o.estado === "Ganada");
      return {
        fuente,
        leads: ops.filter((o) => enRango(o.fechaCreacion, r)).length,
        cerradas: cerradas.length,
        ganadas: ganadas.length,
        tasaCierre: cerradas.length ? ganadas.length / cerradas.length : null,
        ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
      };
    })
    .sort((a, b) => b.ingresos - a.ingresos || b.leads - a.leads || a.fuente.localeCompare(b.fuente, "es"));
}

// ---------------------------------------------------------------------------
// Motivos de pérdida

export interface FilaMotivo {
  motivo: MotivoPerdida;
  oportunidades: number;
  valor: number;
}

export function motivosPerdida(datos: DatosCrm, r: Rango): FilaMotivo[] {
  const mapa = new Map<MotivoPerdida, FilaMotivo>();
  for (const o of datos.oportunidades) {
    if (o.estado !== "Perdida" || !o.motivoPerdida || !enRango(o.fechaCierre, r)) continue;
    const fila = mapa.get(o.motivoPerdida) ?? { motivo: o.motivoPerdida, oportunidades: 0, valor: 0 };
    fila.oportunidades += 1;
    fila.valor += o.valor;
    mapa.set(o.motivoPerdida, fila);
  }
  return [...mapa.values()].sort((a, b) => b.oportunidades - a.oportunidades || b.valor - a.valor);
}

// ---------------------------------------------------------------------------
// Tendencia

export interface MesTendencia {
  clave: string;
  /** "ago", "ene 27" */
  etiqueta: string;
  /** "agosto de 2026" */
  nombre: string;
  leads: number;
  ganadas: number;
}

/** Leads nuevos y oportunidades ganadas por mes, de los últimos `meses` meses (incluye el actual). */
export function tendencia(datos: DatosCrm, hoy: string, meses = 6): MesTendencia[] {
  const { a: anioHoy, m: mesHoy } = partes(hoy);
  return Array.from({ length: meses }, (_, i) => {
    const fecha = sumarMeses(iso(anioHoy, mesHoy, 1), i - meses + 1);
    const { a, m } = partes(fecha);
    const clave = fecha.slice(0, 7);
    const corto = fmtMesCorto.format(new Date(Date.UTC(a, m - 1, 1))).replace(".", "");
    // El año solo en el primer mes y cuando cambia (enero), para no repetirlo en cada barra.
    return {
      clave,
      etiqueta: i === 0 || m === 1 ? `${corto} ${String(a).slice(2)}` : corto,
      nombre: `${nombreMes(fecha)} de ${a}`,
      leads: datos.oportunidades.filter((o) => o.fechaCreacion.startsWith(clave)).length,
      ganadas: datos.oportunidades.filter((o) => o.estado === "Ganada" && o.fechaCierre?.startsWith(clave)).length,
    };
  });
}

// ---------------------------------------------------------------------------
// Disciplina de seguimiento

export function disciplina(datos: DatosCrm, hoy: string) {
  const vencidas = datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento < hoy).length;
  const sinPaso = oportunidadesSinPaso(datos, hoy);
  return {
    tareasVencidas: vencidas,
    sinProximoPaso: sinPaso.length,
    valorSinPaso: sinPaso.reduce((s, f) => s + f.oportunidad.valor, 0),
    abiertas: datos.oportunidades.filter((o) => o.estado === "Abierta").length,
  };
}

// ---------------------------------------------------------------------------
// Diagnóstico

const fmtVeces = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

/** Hasta tres mensajes con reglas fijas: la mayor caída del embudo, la etapa lenta y la mejor fuente. */
export function diagnostico(emb: Embudo, tiempos: TiempoEtapas, fuentes: FilaFuente[]): string[] {
  const mensajes: string[] = [];

  if (emb.mayorCaida !== null) {
    const desde = emb.filas[emb.mayorCaida];
    const hacia = emb.filas[emb.mayorCaida + 1];
    if (desde.cantidad >= 5 && desde.pasaAlSiguiente! < 1) {
      const deCada10 = Math.round(desde.pasaAlSiguiente! * 10);
      mensajes.push(
        `La mayor caída está entre ${desde.paso} y ${hacia.paso}: pasan ${deCada10} de cada 10.`,
      );
    }
  }

  if (tiempos.cuelloDeBotella && tiempos.promedio) {
    const fila = tiempos.filas.find((f) => f.etapa === tiempos.cuelloDeBotella)!;
    const veces = fila.dias! / tiempos.promedio;
    if (veces >= 2) {
      const comparacion = veces >= 3 ? "el triple" : "el doble";
      mensajes.push(`Las oportunidades pasan ${fila.dias} días en ${fila.etapa}, ${comparacion} que el promedio.`);
    }
  }

  const comparables = fuentes.filter((f) => f.cerradas >= 2 && f.tasaCierre !== null && f.tasaCierre > 0);
  if (comparables.length >= 2) {
    const mejor = comparables.reduce((a, b) => (b.tasaCierre! > a.tasaCierre! ? b : a));
    const peor = comparables.reduce((a, b) => (b.tasaCierre! < a.tasaCierre! ? b : a));
    const veces = mejor.tasaCierre! / peor.tasaCierre!;
    if (veces >= 1.5) {
      mensajes.push(`${mejor.fuente} cierra ${fmtVeces.format(veces)} veces más que ${peor.fuente}.`);
    }
  }

  return mensajes.slice(0, 3);
}
