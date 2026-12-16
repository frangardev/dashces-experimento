// Cálculos de la página Pipeline. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import { diasEntre } from "@/lib/fechas";
import { ultimaActividad } from "@/lib/hoy";
import type { Datos } from "@/lib/store";
import type {
  Contacto,
  Empresa,
  EtapaAbierta,
  Fuente,
  MotivoPerdida,
  Oportunidad,
  Servicio,
  Tarea,
} from "@/lib/tipos";

export type Vista = "abiertas" | "Ganada" | "Perdida";

export const RANGOS_VALOR = [
  { id: "hasta-50", etiqueta: "Hasta $50,000", min: 0, max: 50_000 },
  { id: "50-100", etiqueta: "$50,000 a $100,000", min: 50_000, max: 100_000 },
  { id: "100-150", etiqueta: "$100,000 a $150,000", min: 100_000, max: 150_000 },
  { id: "mas-150", etiqueta: "Más de $150,000", min: 150_000, max: Infinity },
] as const;

export type RangoValor = (typeof RANGOS_VALOR)[number]["id"];

export interface Filtros {
  servicio: Servicio | "";
  fuente: Fuente | "";
  responsable: string;
  valor: RangoValor | "";
  motivo: MotivoPerdida | "";
  busqueda: string;
}

/** Filtros que viven en la URL (la búsqueda no, para no reescribir la URL en cada tecla). */
export function filtrosDesdeURL(p: URLSearchParams): Omit<Filtros, "busqueda"> {
  const elegir = <T extends string>(valor: string | null, permitidos: readonly T[]): T | "" =>
    valor && (permitidos as readonly string[]).includes(valor) ? (valor as T) : "";
  return {
    servicio: elegir(p.get("servicio"), config.servicios),
    fuente: elegir(p.get("fuente"), config.fuentes),
    responsable: p.get("responsable") ?? "",
    valor: elegir(
      p.get("valor"),
      RANGOS_VALOR.map((r) => r.id),
    ),
    motivo: elegir(p.get("motivo"), config.motivosPerdida),
  };
}

/** `?etapa=` puede abrir las cerradas (Ganada/Perdida) o señalar una columna abierta. */
export function etapaDesdeURL(valor: string | null): { vista: Vista; columna: EtapaAbierta | null } {
  if (valor === "Ganada" || valor === "Perdida") return { vista: valor, columna: null };
  if (valor && (config.etapas as string[]).includes(valor)) return { vista: "abiertas", columna: valor as EtapaAbierta };
  return { vista: "abiertas", columna: null };
}

export function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

export interface Tarjeta {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  contacto: Contacto | undefined;
  /** Tarea pendiente más próxima de la oportunidad. */
  proximoPaso: Tarea | undefined;
  diasEnEtapa: number;
  diasSinActividad: number;
  estancada: boolean;
}

function porVencimiento(a: Tarea, b: Tarea) {
  return a.vencimiento.localeCompare(b.vencimiento) || (a.hora ?? "99").localeCompare(b.hora ?? "99");
}

/** Desde cuándo está la oportunidad en su etapa actual. */
export function inicioEtapa(o: Oportunidad): string {
  for (let i = o.historialEtapas.length - 1; i >= 0; i--) {
    if (o.historialEtapas[i].etapa === o.etapa) return o.historialEtapas[i].desde;
  }
  return o.historialEtapas.at(-1)?.desde ?? o.fechaCreacion;
}

export function tarjetas(datos: Datos, hoy: string): Tarjeta[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));
  const contactos = new Map(datos.contactos.map((c) => [c.id, c]));
  const pasos = new Map<string, Tarea>();
  for (const t of datos.tareas) {
    if (t.estado !== "Pendiente" || !t.oportunidadId) continue;
    const actual = pasos.get(t.oportunidadId);
    if (!actual || porVencimiento(t, actual) < 0) pasos.set(t.oportunidadId, t);
  }
  return datos.oportunidades.map((o) => {
    const diasSinActividad = Math.max(0, diasEntre(ultimaActividad(o, datos), hoy));
    return {
      oportunidad: o,
      empresa: empresas.get(o.empresaId),
      contacto: contactos.get(o.contactoId),
      proximoPaso: pasos.get(o.id),
      diasEnEtapa: Math.max(0, diasEntre(inicioEtapa(o), hoy)),
      diasSinActividad,
      estancada: o.estado === "Abierta" && diasSinActividad > config.diasParaEstancada,
    };
  });
}

/** Aplica los filtros comunes (no la vista ni el motivo). */
export function filtrar(lista: Tarjeta[], f: Filtros): Tarjeta[] {
  const q = normalizar(f.busqueda.trim());
  const rango = RANGOS_VALOR.find((r) => r.id === f.valor);
  return lista.filter(({ oportunidad: o, empresa, contacto }) => {
    if (f.servicio && o.servicio !== f.servicio) return false;
    if (f.fuente && o.fuente !== f.fuente) return false;
    if (f.responsable && o.responsable !== f.responsable) return false;
    if (rango && (o.valor < rango.min || o.valor >= rango.max)) return false;
    if (q && !normalizar(`${o.nombre} ${empresa?.nombre ?? ""} ${contacto?.nombre ?? ""}`).includes(q)) return false;
    return true;
  });
}

export function hayFiltros(f: Filtros) {
  return Boolean(f.servicio || f.fuente || f.responsable || f.valor || f.motivo || f.busqueda.trim());
}

export interface Resumen {
  cantidad: number;
  valor: number;
  ponderado: number;
}

export function resumir(lista: Tarjeta[]): Resumen {
  return lista.reduce<Resumen>(
    (r, { oportunidad: o }) => ({
      cantidad: r.cantidad + 1,
      valor: r.valor + o.valor,
      ponderado: r.ponderado + (o.valor * o.probabilidad) / 100,
    }),
    { cantidad: 0, valor: 0, ponderado: 0 },
  );
}

/** Tarjetas abiertas agrupadas por etapa. Dentro de cada columna: estancadas y sin paso primero, luego por valor. */
export function porEtapa(lista: Tarjeta[]): Record<EtapaAbierta, Tarjeta[]> {
  const columnas = Object.fromEntries(config.etapas.map((e) => [e, [] as Tarjeta[]])) as Record<
    EtapaAbierta,
    Tarjeta[]
  >;
  for (const t of lista) {
    if (t.oportunidad.estado !== "Abierta") continue;
    columnas[t.oportunidad.etapa as EtapaAbierta]?.push(t);
  }
  const atencion = (t: Tarjeta) => (t.estancada || !t.proximoPaso ? 0 : 1);
  for (const e of config.etapas) {
    columnas[e].sort((a, b) => atencion(a) - atencion(b) || b.oportunidad.valor - a.oportunidad.valor);
  }
  return columnas;
}

/** Valores distintos de responsable, para el filtro. */
export function responsables(datos: Datos): string[] {
  return [...new Set(datos.oportunidades.map((o) => o.responsable).filter(Boolean))].sort();
}
