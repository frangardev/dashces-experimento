// Lecturas y cambios para la página Detalle de oportunidad.

import { HOY, config } from "@/lib/datos";
import { diasEntre } from "@/lib/formato";
import type { Datos } from "@/lib/store";
import type {
  Actividad,
  EtapaAbierta,
  Fuente,
  Oportunidad,
  Propuesta,
  Servicio,
  Tarea,
} from "@/lib/tipos";

/* ---------- Lecturas ---------- */

export interface PasoEtapa {
  etapa: EtapaAbierta;
  /** Días acumulados en la etapa, o null si nunca pasó por ella. */
  dias: number | null;
  actual: boolean;
  /** Primera fecha en que entró a la etapa. */
  desde: string | null;
}

/**
 * Días que la oportunidad pasó en cada etapa abierta, a partir de su historial.
 * Si volvió a una etapa, los días se suman. La última etapa cuenta hasta hoy
 * (o hasta la fecha de cierre si ya está cerrada).
 */
export function pasosEtapas(o: Oportunidad): PasoEtapa[] {
  const h = o.historialEtapas;
  const fin = o.estado === "Abierta" ? HOY : (o.fechaCierre ?? HOY);
  const dias = new Map<EtapaAbierta, number>();
  const desde = new Map<EtapaAbierta, string>();
  h.forEach((c, i) => {
    const hasta = h[i + 1]?.desde ?? fin;
    dias.set(c.etapa, (dias.get(c.etapa) ?? 0) + Math.max(0, diasEntre(c.desde, hasta)));
    if (!desde.has(c.etapa)) desde.set(c.etapa, c.desde);
  });
  const ultima = h.at(-1)?.etapa ?? (o.estado === "Abierta" ? (o.etapa as EtapaAbierta) : null);
  return config.etapas.map((etapa) => ({
    etapa,
    dias: dias.get(etapa) ?? null,
    actual: etapa === ultima,
    desde: desde.get(etapa) ?? null,
  }));
}

function compararTareas(a: Tarea, b: Tarea): number {
  if (a.vencimiento !== b.vencimiento) return a.vencimiento < b.vencimiento ? -1 : 1;
  if (a.hora !== b.hora) {
    if (a.hora === null) return 1;
    if (b.hora === null) return -1;
    return a.hora < b.hora ? -1 : 1;
  }
  return 0;
}

export function tareasPendientes(d: Datos, oportunidadId: string): Tarea[] {
  return d.tareas
    .filter((t) => t.estado === "Pendiente" && t.oportunidadId === oportunidadId)
    .sort(compararTareas);
}

/** Actividades de la oportunidad, de la más reciente a la más antigua. */
export function actividadesDe(d: Datos, oportunidadId: string): Actividad[] {
  return d.actividades
    .filter((a) => a.oportunidadId === oportunidadId)
    .sort((a, b) => (a.fecha !== b.fecha ? (a.fecha < b.fecha ? 1 : -1) : b.id.localeCompare(a.id)));
}

/* ---------- Cambios ---------- */

export interface CambiosOportunidad {
  nombre: string;
  valor: number;
  probabilidad: number;
  fechaCierreEstimada: string | null;
  responsable: string;
  servicio: Servicio;
  fuente: Fuente;
  contactoId: string;
  propuesta: Propuesta | null;
}

export function editarOportunidad(d: Datos, id: string, c: CambiosOportunidad): Datos {
  return {
    ...d,
    oportunidades: d.oportunidades.map((o) =>
      o.id === id && o.estado === "Abierta" ? { ...o, ...c } : o,
    ),
  };
}

export function guardarNotas(d: Datos, id: string, notas: string): Datos {
  return {
    ...d,
    oportunidades: d.oportunidades.map((o) => (o.id === id ? { ...o, notas } : o)),
  };
}
