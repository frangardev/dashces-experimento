// Lecturas derivadas de los datos para la página Hoy.

import { diasEntre, sumarDias } from "@/lib/formato";
import type { Datos } from "@/lib/store";
import type { Empresa, Oportunidad, Prioridad, Tarea } from "@/lib/tipos";

const PESO_PRIORIDAD: Record<Prioridad, number> = { Alta: 0, Media: 1, Baja: 2 };

function compararTareas(a: Tarea, b: Tarea): number {
  if (a.vencimiento !== b.vencimiento) return a.vencimiento < b.vencimiento ? -1 : 1;
  // Con hora primero, en orden; sin hora al final.
  if (a.hora !== b.hora) {
    if (a.hora === null) return 1;
    if (b.hora === null) return -1;
    return a.hora < b.hora ? -1 : 1;
  }
  return PESO_PRIORIDAD[a.prioridad] - PESO_PRIORIDAD[b.prioridad];
}

export interface TareasAgrupadas {
  vencidas: Tarea[];
  hoy: Tarea[];
  proximos: Tarea[];
  masAdelante: number;
}

export function agruparTareas(d: Datos, hoy: string): TareasAgrupadas {
  const limite = sumarDias(hoy, 7);
  const pendientes = d.tareas
    .filter((t) => t.estado === "Pendiente")
    .sort(compararTareas);
  return {
    vencidas: pendientes.filter((t) => t.vencimiento < hoy),
    hoy: pendientes.filter((t) => t.vencimiento === hoy),
    proximos: pendientes.filter((t) => t.vencimiento > hoy && t.vencimiento <= limite),
    masAdelante: pendientes.filter((t) => t.vencimiento > limite).length,
  };
}

/** Fecha más reciente de actividad de una oportunidad (campo o actividades registradas). */
export function ultimaActividadDe(d: Datos, o: Oportunidad): string {
  return d.actividades.reduce(
    (max, a) => (a.oportunidadId === o.id && a.fecha > max ? a.fecha : max),
    o.ultimaActividad,
  );
}

export interface OportunidadSinPaso {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  diasSinActividad: number;
}

/** Oportunidades abiertas sin ninguna tarea pendiente; las más frías primero. */
export function oportunidadesSinProximoPaso(d: Datos, hoy: string): OportunidadSinPaso[] {
  const conTarea = new Set(
    d.tareas.filter((t) => t.estado === "Pendiente" && t.oportunidadId).map((t) => t.oportunidadId),
  );
  return d.oportunidades
    .filter((o) => o.estado === "Abierta" && !conTarea.has(o.id))
    .map((o) => ({
      oportunidad: o,
      empresa: d.empresas.find((e) => e.id === o.empresaId),
      diasSinActividad: Math.max(0, diasEntre(ultimaActividadDe(d, o), hoy)),
    }))
    .sort((a, b) => b.diasSinActividad - a.diasSinActividad || b.oportunidad.valor - a.oportunidad.valor);
}

export function empresasIdentificadas(d: Datos): Empresa[] {
  return d.empresas
    .filter((e) => e.estado === "Identificada")
    .sort((a, b) =>
      a.fechaAlta !== b.fechaAlta ? (a.fechaAlta < b.fechaAlta ? 1 : -1) : b.id.localeCompare(a.id),
    );
}

/** ¿La oportunidad se quedaría sin tarea pendiente si se completa `tareaId`? */
export function quedaSinProximoPaso(d: Datos, tarea: Tarea): boolean {
  if (!tarea.oportunidadId) return false;
  const opp = d.oportunidades.find((o) => o.id === tarea.oportunidadId);
  if (!opp || opp.estado !== "Abierta") return false;
  return !d.tareas.some(
    (t) => t.id !== tarea.id && t.estado === "Pendiente" && t.oportunidadId === opp.id,
  );
}

export function enlaceEmpresa(empresaId: string): string {
  return `/empresas?id=${encodeURIComponent(empresaId)}`;
}

export function enlaceOportunidad(oportunidadId: string): string {
  return `/oportunidades/${encodeURIComponent(oportunidadId)}`;
}
