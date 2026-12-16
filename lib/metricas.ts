// Cálculos de la página Métricas. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import { diasEntre, sumarDias } from "@/lib/fechas";
import { agruparTareas, oportunidadesSinProximoPaso } from "@/lib/hoy";
import type { Datos } from "@/lib/store";
import type { EtapaAbierta, Fuente, MotivoPerdida, Oportunidad } from "@/lib/tipos";

/** Mínimo de oportunidades para calcular una tasa del periodo (cierre, respuesta). */
export const MIN_TASA = 5;
/** Mínimo de casos para comparar pasos del embudo, etapas o fuentes. */
export const MIN_PASO = 3;

// ─── Periodos ───────────────────────────────────────────────────────────────

export type ClavePeriodo = "mes" | "3m" | "anio";

export const PERIODOS: { clave: ClavePeriodo; nombre: string }[] = [
  { clave: "mes", nombre: "Este mes" },
  { clave: "3m", nombre: "Últimos 3 meses" },
  { clave: "anio", nombre: "Este año" },
];

export const PERIODO_POR_DEFECTO: ClavePeriodo = "3m";

export function esClavePeriodo(valor: string | null): valor is ClavePeriodo {
  return PERIODOS.some((p) => p.clave === valor);
}

/** Rango de fechas inclusivo, "AAAA-MM-DD". */
export interface Rango {
  desde: string;
  hasta: string;
}

export interface Periodo {
  clave: ClavePeriodo;
  actual: Rango;
  /** Mismo tramo del periodo anterior, para comparar de forma justa. */
  anterior: Rango;
  /** Meses que cuenta la meta de ingresos. */
  meses: number;
}

function diasDelMes(anio: number, mes: number): number {
  return new Date(Date.UTC(anio, mes, 0)).getUTCDate(); // mes 1-12
}

function fecha(anio: number, mes: number, dia: number): string {
  // Normaliza meses fuera de 1-12.
  const a = anio + Math.floor((mes - 1) / 12);
  const m = ((((mes - 1) % 12) + 12) % 12) + 1;
  const d = Math.min(dia, diasDelMes(a, m));
  return `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function partes(f: string): [number, number, number] {
  const [a, m, d] = f.split("-").map(Number);
  return [a, m, d];
}

export function sumarMeses(f: string, n: number): string {
  const [a, m, d] = partes(f);
  return fecha(a, m + n, d);
}

export function periodo(clave: ClavePeriodo, hoy: string): Periodo {
  const [a, m, d] = partes(hoy);
  switch (clave) {
    case "mes":
      return {
        clave,
        actual: { desde: fecha(a, m, 1), hasta: hoy },
        anterior: { desde: fecha(a, m - 1, 1), hasta: fecha(a, m - 1, d) },
        meses: 1,
      };
    case "3m":
      return {
        clave,
        actual: { desde: sumarDias(sumarMeses(hoy, -3), 1), hasta: hoy },
        anterior: { desde: sumarDias(sumarMeses(hoy, -6), 1), hasta: sumarMeses(hoy, -3) },
        meses: 3,
      };
    case "anio":
      return {
        clave,
        actual: { desde: fecha(a, 1, 1), hasta: hoy },
        anterior: { desde: fecha(a - 1, 1, 1), hasta: fecha(a - 1, m, d) },
        meses: m,
      };
  }
}

export function enRango(f: string | null, r: Rango): boolean {
  return f !== null && f >= r.desde && f <= r.hasta;
}

// ─── Utilidades de oportunidad ──────────────────────────────────────────────

function entradaA(o: Oportunidad, etapa: EtapaAbierta): string | null {
  return o.historialEtapas.find((h) => h.etapa === etapa)?.desde ?? null;
}

function cerradaEn(o: Oportunidad, r: Rango): boolean {
  return o.estado !== "Abierta" && enRango(o.fechaCierre, r);
}

/** Etapa abierta en la que estaba una oportunidad en una fecha. */
function etapaEn(o: Oportunidad, f: string): EtapaAbierta {
  let etapa = o.historialEtapas[0]?.etapa ?? "Por contactar";
  for (const h of o.historialEtapas) if (h.desde <= f) etapa = h.etapa;
  return etapa;
}

function promedio(valores: number[]): number | null {
  return valores.length === 0 ? null : valores.reduce((s, v) => s + v, 0) / valores.length;
}

// ─── Indicadores principales ───────────────────────────────────────────────

export interface Indicadores {
  empresasIdentificadas: number;
  leads: number;
  /** Oportunidades que llegaron a Contactado en el periodo y cuántas pasaron a Conversación. */
  respuesta: { base: number; respondieron: number };
  cierre: { ganadas: number; perdidas: number };
  ingresos: number;
  meta: number;
  pipeline: { total: number; ponderado: number; abiertas: number };
  ciclo: { dias: number | null; ganadas: number };
}

export function indicadores(datos: Datos, r: Rango, meses: number, hoy: string): Indicadores {
  const ops = datos.oportunidades;

  const contactadas = ops.filter((o) => enRango(entradaA(o, "Contactado"), r));
  const respondieron = contactadas.filter((o) => {
    const conv = entradaA(o, "Conversación");
    return conv !== null && conv <= r.hasta;
  });

  const ganadas = ops.filter((o) => o.estado === "Ganada" && cerradaEn(o, r));
  const perdidas = ops.filter((o) => o.estado === "Perdida" && cerradaEn(o, r));

  // Pipeline abierto al final del rango. Hoy se usa la probabilidad de cada
  // oportunidad; en fechas pasadas se reconstruye la etapa con el historial.
  const esHoy = r.hasta >= hoy;
  const abiertas = esHoy
    ? ops.filter((o) => o.estado === "Abierta")
    : ops.filter(
        (o) =>
          o.fechaCreacion <= r.hasta &&
          (o.estado === "Abierta" || (o.fechaCierre !== null && o.fechaCierre > r.hasta)),
      );
  const probabilidad = (o: Oportunidad) =>
    esHoy ? o.probabilidad : config.probabilidadPorEtapa[etapaEn(o, r.hasta)];

  return {
    empresasIdentificadas: datos.empresas.filter((e) => enRango(e.fechaAlta, r)).length,
    leads: ops.filter((o) => enRango(o.fechaCreacion, r)).length,
    respuesta: { base: contactadas.length, respondieron: respondieron.length },
    cierre: { ganadas: ganadas.length, perdidas: perdidas.length },
    ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
    meta: config.metaMensualIngresos * meses,
    pipeline: {
      total: abiertas.reduce((s, o) => s + o.valor, 0),
      ponderado: abiertas.reduce((s, o) => s + (o.valor * probabilidad(o)) / 100, 0),
      abiertas: abiertas.length,
    },
    ciclo: {
      dias: promedio(ganadas.map((o) => diasEntre(o.fechaCreacion, o.fechaCierre!))),
      ganadas: ganadas.length,
    },
  };
}

// ─── Embudo ─────────────────────────────────────────────────────────────────

export type PasoEmbudo =
  | "Empresas identificadas"
  | "Con contacto"
  | "Contactado"
  | "Conversación"
  | "Diagnóstico"
  | "Propuesta enviada"
  | "Ganada";

export interface FilaEmbudo {
  paso: PasoEmbudo;
  cantidad: number;
  /** Proporción que pasó al siguiente paso (null en el último o sin base). */
  pasan: number | null;
}

export interface Embudo {
  filas: FilaEmbudo[];
  /** Índice de la fila con la caída más grande hacia la siguiente, si hay base suficiente. */
  mayorCaida: number | null;
}

/**
 * Embudo por cohorte: las empresas identificadas en el periodo y hasta dónde
 * llegaron (con cualquiera de sus oportunidades). Cada paso es un subconjunto
 * del anterior, así que el porcentaje nunca pasa de 100%.
 */
export function embudo(datos: Datos, r: Rango): Embudo {
  const conContacto = new Set(datos.contactos.map((c) => c.empresaId));
  const opsPorEmpresa = new Map<string, Oportunidad[]>();
  for (const o of datos.oportunidades) {
    opsPorEmpresa.set(o.empresaId, [...(opsPorEmpresa.get(o.empresaId) ?? []), o]);
  }
  const llego = (empresaId: string, etapa: EtapaAbierta) =>
    (opsPorEmpresa.get(empresaId) ?? []).some((o) => entradaA(o, etapa) !== null);

  const pasos: [PasoEmbudo, (id: string) => boolean][] = [
    ["Empresas identificadas", () => true],
    [
      "Con contacto",
      (id) =>
        conContacto.has(id) ||
        datos.empresas.some(
          (e) => e.id === id && (e.estado === "Con contacto" || e.estado === "En proceso" || e.estado === "Cliente"),
        ),
    ],
    ["Contactado", (id) => llego(id, "Contactado")],
    ["Conversación", (id) => llego(id, "Conversación")],
    ["Diagnóstico", (id) => llego(id, "Diagnóstico")],
    ["Propuesta enviada", (id) => llego(id, "Propuesta enviada")],
    ["Ganada", (id) => (opsPorEmpresa.get(id) ?? []).some((o) => o.estado === "Ganada")],
  ];

  let ids = datos.empresas.filter((e) => enRango(e.fechaAlta, r)).map((e) => e.id);
  const cantidades = pasos.map(([, cumple]) => {
    ids = ids.filter(cumple);
    return ids.length;
  });

  const filas: FilaEmbudo[] = pasos.map(([paso], i) => ({
    paso,
    cantidad: cantidades[i],
    pasan: i < pasos.length - 1 && cantidades[i] > 0 ? cantidades[i + 1] / cantidades[i] : null,
  }));

  let mayorCaida: number | null = null;
  filas.forEach((f, i) => {
    if (f.pasan === null || f.cantidad < MIN_PASO) return;
    if (mayorCaida === null || f.pasan < filas[mayorCaida].pasan!) mayorCaida = i;
  });
  return { filas, mayorCaida };
}

// ─── Por fuente ─────────────────────────────────────────────────────────────

export interface FilaFuente {
  fuente: Fuente;
  leads: number;
  ganadas: number;
  perdidas: number;
  /** null si no hubo cierres. */
  tasaCierre: number | null;
  ingresos: number;
}

export function porFuente(datos: Datos, r: Rango): FilaFuente[] {
  return config.fuentes
    .map((fuente) => {
      const ops = datos.oportunidades.filter((o) => o.fuente === fuente);
      const ganadas = ops.filter((o) => o.estado === "Ganada" && cerradaEn(o, r));
      const perdidas = ops.filter((o) => o.estado === "Perdida" && cerradaEn(o, r)).length;
      const cerradas = ganadas.length + perdidas;
      return {
        fuente,
        leads: ops.filter((o) => enRango(o.fechaCreacion, r)).length,
        ganadas: ganadas.length,
        perdidas,
        tasaCierre: cerradas > 0 ? ganadas.length / cerradas : null,
        ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
      };
    })
    .filter((f) => f.leads > 0 || f.ganadas + f.perdidas > 0)
    .sort((a, b) => b.ingresos - a.ingresos || b.leads - a.leads);
}

// ─── Tiempo en cada etapa ───────────────────────────────────────────────────

export interface FilaEtapa {
  etapa: EtapaAbierta;
  /** Días promedio de las estancias que terminaron en el periodo. */
  dias: number | null;
  /** Estancias medidas. */
  casos: number;
  /** Oportunidades abiertas que están hoy en esta etapa. */
  ahora: number;
}

export interface TiempoEtapas {
  filas: FilaEtapa[];
  /** Promedio de los promedios por etapa. */
  promedio: number | null;
  /** Índice de la etapa más lenta con base suficiente. */
  cuelloDeBotella: number | null;
}

/**
 * Una estancia termina cuando la oportunidad pasa a la siguiente etapa o se
 * cierra. Solo cuentan las que terminaron dentro del periodo.
 */
export function tiempoPorEtapa(datos: Datos, r: Rango): TiempoEtapas {
  const duraciones = new Map<EtapaAbierta, number[]>(config.etapas.map((e) => [e, []]));
  for (const o of datos.oportunidades) {
    o.historialEtapas.forEach((h, i) => {
      const fin = o.historialEtapas[i + 1]?.desde ?? (o.estado !== "Abierta" ? o.fechaCierre : null);
      if (fin === null || !enRango(fin, r)) return;
      duraciones.get(h.etapa)?.push(Math.max(0, diasEntre(h.desde, fin)));
    });
  }
  const filas = config.etapas.map((etapa) => {
    const lista = duraciones.get(etapa) ?? [];
    return {
      etapa,
      dias: promedio(lista),
      casos: lista.length,
      ahora: datos.oportunidades.filter((o) => o.estado === "Abierta" && o.etapa === etapa).length,
    };
  });
  const medibles = filas.filter((f) => f.dias !== null);
  let cuelloDeBotella: number | null = null;
  filas.forEach((f, i) => {
    if (f.dias === null || f.casos < MIN_PASO) return;
    if (cuelloDeBotella === null || f.dias > filas[cuelloDeBotella].dias!) cuelloDeBotella = i;
  });
  return { filas, promedio: promedio(medibles.map((f) => f.dias!)), cuelloDeBotella };
}

// ─── Motivos de pérdida ─────────────────────────────────────────────────────

export interface FilaMotivo {
  motivo: MotivoPerdida;
  oportunidades: number;
  valor: number;
}

export function motivosDePerdida(datos: Datos, r: Rango): FilaMotivo[] {
  const perdidas = datos.oportunidades.filter((o) => o.estado === "Perdida" && cerradaEn(o, r));
  return config.motivosPerdida
    .map((motivo) => {
      const ops = perdidas.filter((o) => o.motivoPerdida === motivo);
      return { motivo, oportunidades: ops.length, valor: ops.reduce((s, o) => s + o.valor, 0) };
    })
    .filter((m) => m.oportunidades > 0)
    .sort((a, b) => b.oportunidades - a.oportunidades || b.valor - a.valor);
}

// ─── Tendencia ──────────────────────────────────────────────────────────────

export interface MesTendencia {
  /** "AAAA-MM" */
  mes: string;
  leads: number;
  ganadas: number;
}

/** Leads nuevos y ganadas por mes, los últimos `n` meses hasta el mes de hoy. */
export function tendencia(datos: Datos, hoy: string, n = 6): MesTendencia[] {
  return Array.from({ length: n }, (_, i) => sumarMeses(hoy, i - n + 1).slice(0, 7)).map((mes) => ({
    mes,
    leads: datos.oportunidades.filter((o) => o.fechaCreacion.startsWith(mes)).length,
    ganadas: datos.oportunidades.filter((o) => o.estado === "Ganada" && o.fechaCierre?.startsWith(mes)).length,
  }));
}

// ─── Disciplina de seguimiento ──────────────────────────────────────────────

export function disciplina(datos: Datos, hoy: string) {
  const sinPaso = oportunidadesSinProximoPaso(datos, hoy);
  return {
    tareasVencidas: agruparTareas(datos.tareas, hoy).vencidas.length,
    sinProximoPaso: sinPaso.length,
    valorSinProximoPaso: sinPaso.reduce((s, x) => s + x.oportunidad.valor, 0),
  };
}

// ─── Diagnóstico ────────────────────────────────────────────────────────────

const fmtVeces = new Intl.NumberFormat(config.locale, { maximumFractionDigits: 1 });

function veces(ratio: number): string {
  if (ratio < 2.5) return "el doble";
  if (ratio < 3.5) return "el triple";
  return `${fmtVeces.format(ratio)} veces`;
}

/** De uno a tres mensajes generados con reglas. Vacío si no hay base suficiente. */
export function diagnostico(e: Embudo, t: TiempoEtapas, fuentes: FilaFuente[]): string[] {
  const mensajes: string[] = [];

  if (e.mayorCaida !== null) {
    const fila = e.filas[e.mayorCaida];
    const siguiente = e.filas[e.mayorCaida + 1];
    if (fila.pasan! < 1) {
      mensajes.push(
        `La mayor caída está entre ${fila.paso} y ${siguiente.paso}: pasan ${Math.round(fila.pasan! * 10)} de cada 10`,
      );
    }
  }

  if (t.cuelloDeBotella !== null && t.promedio !== null && t.promedio > 0) {
    const fila = t.filas[t.cuelloDeBotella];
    const ratio = fila.dias! / t.promedio;
    if (ratio >= 2) {
      mensajes.push(
        `Las oportunidades pasan ${Math.round(fila.dias!)} días en ${fila.etapa}, ${veces(ratio)} que el promedio`,
      );
    }
  }

  const comparables = fuentes
    .filter((f) => f.ganadas + f.perdidas >= MIN_PASO && f.tasaCierre !== null && f.tasaCierre > 0)
    .sort((a, b) => b.tasaCierre! - a.tasaCierre!);
  if (comparables.length >= 2) {
    const mejor = comparables[0];
    const peor = comparables[comparables.length - 1];
    const ratio = mejor.tasaCierre! / peor.tasaCierre!;
    if (ratio >= 1.5) {
      mensajes.push(`${mejor.fuente} cierra ${fmtVeces.format(ratio)} veces más que ${peor.fuente}`);
    }
  }

  return mensajes;
}
