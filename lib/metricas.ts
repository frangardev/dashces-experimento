// Cálculos de la página Métricas. Funciones puras sobre los datos del CRM.
//
// Convenciones:
// - Un periodo es un rango de fechas inclusivo [inicio, fin] en "AAAA-MM-DD".
// - El periodo anterior es el mismo tramo del periodo previo (1–15 de diciembre
//   contra 1–15 de enero), para no comparar un mes a medias con uno completo.
// - Las tasas solo se calculan con un mínimo de oportunidades; debajo de eso se
//   dice cuántas faltan.

import type { DatosCrm } from "@/lib/crm";
import { diasEntre, sumarDias } from "@/lib/fechas";
import type {
  Config,
  EtapaAbierta,
  EtapaOportunidad,
  Fuente,
  MotivoPerdida,
  Oportunidad,
} from "@/lib/tipos";

// ---------------------------------------------------------------------------
// Periodos

export type ClavePeriodo = "mes" | "trimestre" | "anio";

export interface Rango {
  inicio: string;
  fin: string;
}

export interface Periodo {
  clave: ClavePeriodo;
  actual: Rango;
  anterior: Rango;
  /** Meses que cubre la meta de ingresos. */
  meses: number;
  /** "1 – 15 ene 2027". */
  descripcion: string;
  /** Referencia corta del periodo anterior: "1 – 15 dic". */
  referenciaAnterior: string;
}

export const OPCIONES_PERIODO: { value: ClavePeriodo; label: string }[] = [
  { value: "mes", label: "Este mes" },
  { value: "trimestre", label: "Últimos 3 meses" },
  { value: "anio", label: "Este año" },
];

/** Suma meses respetando el último día del mes ("2027-03-31" − 1 → "2027-02-28"). */
export function sumarMeses(fecha: string, meses: number): string {
  const [a, m, d] = fecha.split("-").map(Number);
  const total = a * 12 + (m - 1) + meses;
  const anio = Math.floor(total / 12);
  const mes = (total % 12) + 1;
  const diasDelMes = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  return `${anio}-${String(mes).padStart(2, "0")}-${String(Math.min(d, diasDelMes)).padStart(2, "0")}`;
}

const inicioDeMes = (fecha: string) => `${fecha.slice(0, 7)}-01`;

const formatoDiaMes = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });
const formatoMesAnio = new Intl.DateTimeFormat("es-MX", { month: "short", year: "numeric", timeZone: "UTC" });

function aUTC(fecha: string): Date {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

/** "1 – 15 ene" o "16 oct – 15 ene". */
function textoRango({ inicio, fin }: Rango, conAnio = false): string {
  const fmt = (f: string) => formatoDiaMes.format(aUTC(f)).replace(".", "");
  const anio = conAnio ? ` ${fin.slice(0, 4)}` : "";
  if (inicio.slice(0, 7) === fin.slice(0, 7)) {
    return `${Number(inicio.slice(8))} – ${fmt(fin)}${anio}`;
  }
  const inicioTexto = inicio.slice(0, 4) !== fin.slice(0, 4) && conAnio ? `${fmt(inicio)} ${inicio.slice(0, 4)}` : fmt(inicio);
  return `${inicioTexto} – ${fmt(fin)}${anio}`;
}

export function calcularPeriodo(clave: ClavePeriodo, hoy: string): Periodo {
  let actual: Rango;
  let anterior: Rango;
  let meses: number;
  let referenciaAnterior: string;

  if (clave === "mes") {
    actual = { inicio: inicioDeMes(hoy), fin: hoy };
    anterior = { inicio: sumarMeses(actual.inicio, -1), fin: sumarMeses(hoy, -1) };
    meses = 1;
    referenciaAnterior = textoRango(anterior);
  } else if (clave === "trimestre") {
    actual = { inicio: sumarDias(sumarMeses(hoy, -3), 1), fin: hoy };
    anterior = { inicio: sumarDias(sumarMeses(hoy, -6), 1), fin: sumarMeses(hoy, -3) };
    meses = 3;
    referenciaAnterior = "3 meses previos";
  } else {
    const anio = hoy.slice(0, 4);
    actual = { inicio: `${anio}-01-01`, fin: hoy };
    anterior = { inicio: `${Number(anio) - 1}-01-01`, fin: sumarMeses(hoy, -12) };
    meses = Number(hoy.slice(5, 7));
    referenciaAnterior = `${Number(anio) - 1} a la misma fecha`;
  }

  return { clave, actual, anterior, meses, descripcion: textoRango(actual, true), referenciaAnterior };
}

const enRango = (fecha: string | null | undefined, { inicio, fin }: Rango): fecha is string =>
  !!fecha && fecha >= inicio && fecha <= fin;

// ---------------------------------------------------------------------------
// Utilidades de etapas

const ORDEN_ETAPAS: EtapaAbierta[] = [
  "Por contactar",
  "Contactado",
  "Conversación",
  "Diagnóstico",
  "Propuesta enviada",
  "Negociación",
];

const indiceEtapa = (etapa: EtapaOportunidad) =>
  etapa === "Ganada" ? ORDEN_ETAPAS.length : ORDEN_ETAPAS.indexOf(etapa as EtapaAbierta);

/** Fecha en que la oportunidad llegó a `etapa` o a una posterior. `null` si nunca llegó. */
function fechaLlegada(o: Oportunidad, etapa: EtapaAbierta | "Ganada"): string | null {
  if (etapa === "Ganada") return o.estado === "Ganada" ? o.fechaCierre : null;
  const meta = indiceEtapa(etapa);
  const fechas = o.historialEtapas.filter((h) => indiceEtapa(h.etapa) >= meta).map((h) => h.desde);
  if (fechas.length) return fechas.sort()[0];
  // Ganada sin historial completo: pasó por todas las etapas.
  return o.estado === "Ganada" ? o.fechaCierre : null;
}

// ---------------------------------------------------------------------------
// Mínimos para calcular tasas

export const MINIMO_CERRADAS = 5;
export const MINIMO_CONTACTADAS = 5;
/** Base mínima de un paso del embudo para considerar su caída en el diagnóstico. */
const MINIMO_BASE_EMBUDO = 3;
/** Cerradas mínimas por fuente para compararla con otra. */
const MINIMO_CERRADAS_FUENTE = 2;
/** Salidas mínimas de una etapa para considerar su tiempo promedio en el diagnóstico. */
const MINIMO_SALIDAS_ETAPA = 2;

// ---------------------------------------------------------------------------
// Indicadores

export interface Tasa {
  /** Fracción 0–1, o `null` si faltan datos. */
  valor: number | null;
  exitos: number;
  total: number;
  /** Oportunidades que faltan para llegar al mínimo (0 si alcanza). */
  faltan: number;
}

function tasa(exitos: number, total: number, minimo: number): Tasa {
  return {
    valor: total >= minimo ? exitos / total : null,
    exitos,
    total,
    faltan: Math.max(0, minimo - total),
  };
}

export interface Pipeline {
  total: number;
  ponderado: number;
  abiertas: number;
}

export interface Indicadores {
  empresasIdentificadas: number;
  leadsNuevos: number;
  respuesta: Tasa;
  cierre: Tasa;
  ingresos: number;
  meta: number;
  pipeline: Pipeline;
  /** Días promedio de creación a ganada; `null` sin ganadas. */
  cicloVenta: number | null;
  ganadas: number;
}

/** Pipeline abierto tal como estaba al final del día `fecha`, reconstruido con el historial. */
function pipelineEn(oportunidades: Oportunidad[], fecha: string, config: Config, hoy: string): Pipeline {
  let total = 0;
  let ponderado = 0;
  let abiertas = 0;
  for (const o of oportunidades) {
    if (o.fechaCreacion > fecha) continue;
    const abiertaEnFecha = o.estado === "Abierta" || (o.fechaCierre !== null && o.fechaCierre > fecha);
    if (!abiertaEnFecha) continue;
    let probabilidad: number;
    if (fecha >= hoy && o.estado === "Abierta") {
      probabilidad = o.probabilidad;
    } else {
      const previas = o.historialEtapas.filter((h) => h.desde <= fecha);
      const etapa = (previas.at(-1) ?? o.historialEtapas[0])?.etapa ?? "Por contactar";
      probabilidad = config.probabilidadPorEtapa[etapa] ?? 0;
    }
    abiertas += 1;
    total += o.valor;
    ponderado += (o.valor * probabilidad) / 100;
  }
  return { total, ponderado: Math.round(ponderado), abiertas };
}

export function calcularIndicadores(datos: DatosCrm, rango: Rango, meses: number, config: Config, hoy: string): Indicadores {
  const { oportunidades } = datos;
  const cerradas = oportunidades.filter((o) => o.estado !== "Abierta" && enRango(o.fechaCierre, rango));
  const ganadas = cerradas.filter((o) => o.estado === "Ganada");

  const contactadas = oportunidades.filter((o) =>
    o.historialEtapas.some((h) => h.etapa === "Contactado" && enRango(h.desde, rango)),
  );
  const respondieron = contactadas.filter((o) => fechaLlegada(o, "Conversación") !== null);

  const ciclos = ganadas.map((o) => diasEntre(o.fechaCreacion, o.fechaCierre as string));

  return {
    empresasIdentificadas: datos.empresas.filter((e) => enRango(e.fechaAlta, rango)).length,
    leadsNuevos: oportunidades.filter((o) => enRango(o.fechaCreacion, rango)).length,
    respuesta: tasa(respondieron.length, contactadas.length, MINIMO_CONTACTADAS),
    cierre: tasa(ganadas.length, cerradas.length, MINIMO_CERRADAS),
    ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
    meta: config.metaMensualIngresos * meses,
    pipeline: pipelineEn(oportunidades, rango.fin, config, hoy),
    cicloVenta: ciclos.length ? Math.round(ciclos.reduce((s, d) => s + d, 0) / ciclos.length) : null,
    ganadas: ganadas.length,
  };
}

// ---------------------------------------------------------------------------
// Embudo

export const PASOS_EMBUDO = [
  "Empresas identificadas",
  "Con contacto",
  "Contactado",
  "Conversación",
  "Diagnóstico",
  "Propuesta enviada",
  "Ganada",
] as const;

export type PasoEmbudo = (typeof PASOS_EMBUDO)[number];

export interface PasoCalculado {
  paso: PasoEmbudo;
  cantidad: number;
  /** Fracción que pasó desde el paso anterior; `null` en el primero o si el anterior está en 0. */
  conversion: number | null;
  enlace: string;
}

export interface Embudo {
  pasos: PasoCalculado[];
  /** Índice del paso con la mayor caída (contra su anterior), o `null`. */
  mayorCaida: number | null;
}

/**
 * Cuenta las empresas que avanzaron en el periodo y hasta qué paso llegaron.
 * Una empresa cuenta en un paso si en el periodo llegó a ese paso o a uno posterior
 * (para llegar a Diagnóstico tuvo que pasar por Conversación). Así cada paso es un
 * subconjunto del anterior y el porcentaje que pasa nunca supera el 100%.
 */
export function calcularEmbudo(datos: DatosCrm, rango: Rango): Embudo {
  const conContacto = new Set(datos.contactos.map((c) => c.empresaId));
  const oportunidadesPorEmpresa = new Map<string, Oportunidad[]>();
  for (const o of datos.oportunidades) {
    const lista = oportunidadesPorEmpresa.get(o.empresaId) ?? [];
    lista.push(o);
    oportunidadesPorEmpresa.set(o.empresaId, lista);
  }
  const primeraActividad = new Map<string, string>();
  for (const a of datos.actividades) {
    const previa = primeraActividad.get(a.empresaId);
    if (!previa || a.fecha < previa) primeraActividad.set(a.empresaId, a.fecha);
  }

  const minimo = (fechas: (string | null | undefined)[]) =>
    fechas.filter((f): f is string => !!f).sort()[0] ?? null;

  const cantidades = PASOS_EMBUDO.map(() => 0);

  for (const empresa of datos.empresas) {
    const opps = oportunidadesPorEmpresa.get(empresa.id) ?? [];
    const tieneContacto = conContacto.has(empresa.id) || opps.length > 0;
    const fechas: (string | null)[] = [
      empresa.fechaAlta,
      tieneContacto
        ? minimo([...opps.map((o) => o.fechaCreacion), primeraActividad.get(empresa.id)]) ?? empresa.fechaAlta
        : null,
      minimo(opps.map((o) => fechaLlegada(o, "Contactado"))),
      minimo(opps.map((o) => fechaLlegada(o, "Conversación"))),
      minimo(opps.map((o) => fechaLlegada(o, "Diagnóstico"))),
      minimo(opps.map((o) => fechaLlegada(o, "Propuesta enviada"))),
      minimo(opps.map((o) => fechaLlegada(o, "Ganada"))),
    ];
    // Paso más avanzado alcanzado dentro del periodo.
    let maximo = -1;
    fechas.forEach((f, i) => {
      if (enRango(f, rango)) maximo = i;
    });
    for (let i = 0; i <= maximo; i++) cantidades[i] += 1;
  }

  const pasos: PasoCalculado[] = PASOS_EMBUDO.map((paso, i) => ({
    paso,
    cantidad: cantidades[i],
    conversion: i === 0 ? null : cantidades[i - 1] > 0 ? cantidades[i] / cantidades[i - 1] : null,
    enlace: enlacePaso(paso),
  }));

  let mayorCaida: number | null = null;
  pasos.forEach((p, i) => {
    if (i === 0 || p.conversion === null || cantidades[i - 1] < MINIMO_BASE_EMBUDO) return;
    if (mayorCaida === null || p.conversion < (pasos[mayorCaida].conversion as number)) mayorCaida = i;
  });

  return { pasos, mayorCaida };
}

// ---------------------------------------------------------------------------
// Enlaces filtrados a Pipeline y Empresas

export function enlacePaso(paso: PasoEmbudo): string {
  if (paso === "Empresas identificadas") return "/empresas";
  if (paso === "Con contacto") return `/empresas?estado=${encodeURIComponent("Con contacto")}`;
  return `/pipeline?etapa=${encodeURIComponent(paso)}`;
}

export const enlaceFuente = (fuente: Fuente) => `/pipeline?fuente=${encodeURIComponent(fuente)}`;

export const enlaceMotivo = (motivo: MotivoPerdida) =>
  `/pipeline?etapa=Perdida&motivo=${encodeURIComponent(motivo)}`;

// ---------------------------------------------------------------------------
// Por fuente

export interface FilaFuente {
  fuente: Fuente;
  leads: number;
  ganadas: number;
  cerradas: number;
  /** `null` si no hubo cerradas. */
  tasaCierre: number | null;
  ingresos: number;
}

export function calcularPorFuente(datos: DatosCrm, rango: Rango, config: Config): FilaFuente[] {
  return config.fuentes
    .map((fuente) => {
      const deFuente = datos.oportunidades.filter((o) => o.fuente === fuente);
      const cerradas = deFuente.filter((o) => o.estado !== "Abierta" && enRango(o.fechaCierre, rango));
      const ganadas = cerradas.filter((o) => o.estado === "Ganada");
      return {
        fuente,
        leads: deFuente.filter((o) => enRango(o.fechaCreacion, rango)).length,
        ganadas: ganadas.length,
        cerradas: cerradas.length,
        tasaCierre: cerradas.length ? ganadas.length / cerradas.length : null,
        ingresos: ganadas.reduce((s, o) => s + o.valor, 0),
      };
    })
    .sort((a, b) => b.ingresos - a.ingresos || b.leads - a.leads || a.fuente.localeCompare(b.fuente));
}

// ---------------------------------------------------------------------------
// Tiempo en cada etapa

export interface FilaTiempo {
  etapa: EtapaAbierta;
  /** Días promedio de las oportunidades que salieron de la etapa en el periodo. */
  promedio: number | null;
  salidas: number;
  /** Oportunidades abiertas que están hoy en la etapa. */
  ahora: number;
  /** Días promedio que llevan ahí. */
  promedioAhora: number | null;
}

export interface TiempoPorEtapa {
  filas: FilaTiempo[];
  /** Promedio de todas las salidas del periodo, sin importar la etapa. */
  promedioGeneral: number | null;
}

const promedio = (valores: number[]) =>
  valores.length ? valores.reduce((s, v) => s + v, 0) / valores.length : null;

export function calcularTiempoPorEtapa(datos: DatosCrm, rango: Rango, hoy: string): TiempoPorEtapa {
  const salidas = new Map<EtapaAbierta, number[]>(ORDEN_ETAPAS.map((e) => [e, []]));
  const actuales = new Map<EtapaAbierta, number[]>(ORDEN_ETAPAS.map((e) => [e, []]));

  for (const o of datos.oportunidades) {
    o.historialEtapas.forEach((h, i) => {
      const siguiente = o.historialEtapas[i + 1]?.desde ?? (o.estado !== "Abierta" ? o.fechaCierre : null);
      if (siguiente === null) {
        if (o.estado === "Abierta") actuales.get(h.etapa)?.push(Math.max(0, diasEntre(h.desde, hoy)));
        return;
      }
      if (enRango(siguiente, rango)) salidas.get(h.etapa)?.push(Math.max(0, diasEntre(h.desde, siguiente)));
    });
  }

  const todas = [...salidas.values()].flat();
  const redondear = (v: number | null) => (v === null ? null : Math.round(v));
  return {
    filas: ORDEN_ETAPAS.map((etapa) => ({
      etapa,
      promedio: redondear(promedio(salidas.get(etapa) ?? [])),
      salidas: salidas.get(etapa)?.length ?? 0,
      ahora: actuales.get(etapa)?.length ?? 0,
      promedioAhora: redondear(promedio(actuales.get(etapa) ?? [])),
    })),
    promedioGeneral: redondear(promedio(todas)),
  };
}

// ---------------------------------------------------------------------------
// Motivos de pérdida

export interface FilaMotivo {
  motivo: MotivoPerdida;
  oportunidades: number;
  valor: number;
}

export function calcularMotivos(datos: DatosCrm, rango: Rango): FilaMotivo[] {
  const porMotivo = new Map<MotivoPerdida, FilaMotivo>();
  for (const o of datos.oportunidades) {
    if (o.estado !== "Perdida" || !enRango(o.fechaCierre, rango)) continue;
    const motivo = o.motivoPerdida ?? "No encaja";
    const fila = porMotivo.get(motivo) ?? { motivo, oportunidades: 0, valor: 0 };
    fila.oportunidades += 1;
    fila.valor += o.valor;
    porMotivo.set(motivo, fila);
  }
  return [...porMotivo.values()].sort((a, b) => b.oportunidades - a.oportunidades || b.valor - a.valor);
}

// ---------------------------------------------------------------------------
// Tendencia: últimos 6 meses

export interface MesTendencia {
  /** "2027-01". */
  mes: string;
  /** "ene 2027". */
  etiqueta: string;
  /** "ene". */
  etiquetaCorta: string;
  leads: number;
  ganadas: number;
  enCurso: boolean;
}

export function calcularTendencia(datos: DatosCrm, hoy: string, meses = 6): MesTendencia[] {
  return Array.from({ length: meses }, (_, i) => {
    const inicio = sumarMeses(inicioDeMes(hoy), i - (meses - 1));
    const mes = inicio.slice(0, 7);
    const etiqueta = formatoMesAnio.format(aUTC(inicio)).replace(".", "");
    return {
      mes,
      etiqueta,
      etiquetaCorta: etiqueta.split(" ")[0],
      leads: datos.oportunidades.filter((o) => o.fechaCreacion.startsWith(mes) && o.fechaCreacion <= hoy).length,
      ganadas: datos.oportunidades.filter((o) => o.estado === "Ganada" && o.fechaCierre?.startsWith(mes)).length,
      enCurso: mes === hoy.slice(0, 7),
    };
  });
}

// ---------------------------------------------------------------------------
// Diagnóstico: mensajes generados con reglas

const formatoVeces = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });

export function generarDiagnostico(
  embudo: Embudo,
  tiempos: TiempoPorEtapa,
  fuentes: FilaFuente[],
): string[] {
  const mensajes: string[] = [];

  // 1. Mayor caída del embudo.
  if (embudo.mayorCaida !== null) {
    const paso = embudo.pasos[embudo.mayorCaida];
    const anterior = embudo.pasos[embudo.mayorCaida - 1];
    const deCada10 = Math.round((paso.conversion as number) * 10);
    mensajes.push(
      `La mayor caída está entre ${anterior.paso} y ${paso.paso}: pasan ${deCada10} de cada 10.`,
    );
  }

  // 2. Etapa donde las oportunidades se quedan mucho más que el promedio.
  if (tiempos.promedioGeneral !== null && tiempos.promedioGeneral > 0) {
    const lenta = tiempos.filas
      .filter((f) => f.promedio !== null && f.salidas >= MINIMO_SALIDAS_ETAPA)
      .sort((a, b) => (b.promedio as number) - (a.promedio as number))[0];
    if (lenta) {
      const razon = (lenta.promedio as number) / tiempos.promedioGeneral;
      if (razon >= 2) {
        const veces = razon >= 3 ? "el triple" : "el doble";
        mensajes.push(
          `Las oportunidades pasan ${lenta.promedio} días en ${lenta.etapa}, ${veces} que el promedio (${tiempos.promedioGeneral} días).`,
        );
      }
    }
  }

  // 3. Fuente que cierra mucho mejor que otra.
  const comparables = fuentes.filter(
    (f) => f.cerradas >= MINIMO_CERRADAS_FUENTE && f.tasaCierre !== null && f.tasaCierre > 0,
  );
  if (comparables.length >= 2) {
    const ordenadas = [...comparables].sort((a, b) => (b.tasaCierre as number) - (a.tasaCierre as number));
    const mejor = ordenadas[0];
    const peor = ordenadas.at(-1) as FilaFuente;
    const razon = (mejor.tasaCierre as number) / (peor.tasaCierre as number);
    if (razon >= 1.5) {
      mensajes.push(`${mejor.fuente} cierra ${formatoVeces.format(razon)} veces más que ${peor.fuente}.`);
    }
  }

  return mensajes.slice(0, 3);
}
