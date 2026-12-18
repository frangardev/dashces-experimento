// Detalle de oportunidad: lo que se deriva de una oportunidad y los cambios que se le hacen desde su página.

import { config } from "@/lib/datos";
import { actualizarCRM, type DatosCRM } from "@/lib/estado";
import { HOY } from "@/lib/crm";
import { diasEntre } from "@/lib/formato";
import type { Actividad, EtapaAbierta, Oportunidad, Tarea } from "@/lib/tipos";

/**
 * Días que la oportunidad pasó en cada etapa abierta, según su historial. Si volvió a una etapa,
 * se suman las veces. La etapa en curso cuenta hasta hoy; en una cerrada, hasta la fecha de cierre.
 * Las etapas por las que no pasó quedan en `null`.
 */
export function diasPorEtapa(oportunidad: Oportunidad, hoy: string = HOY): Record<EtapaAbierta, number | null> {
  const dias = Object.fromEntries(config.etapas.map((e) => [e, null])) as Record<EtapaAbierta, number | null>;
  const fin = oportunidad.estado === "Abierta" ? hoy : (oportunidad.fechaCierre ?? hoy);
  oportunidad.historialEtapas.forEach((cambio, i) => {
    const hasta = oportunidad.historialEtapas[i + 1]?.desde ?? fin;
    dias[cambio.etapa] = (dias[cambio.etapa] ?? 0) + Math.max(0, diasEntre(cambio.desde, hasta));
  });
  return dias;
}

function ordenarTareas(a: Tarea, b: Tarea): number {
  return a.vencimiento.localeCompare(b.vencimiento) || (a.hora ?? "99:99").localeCompare(b.hora ?? "99:99");
}

/** Tareas pendientes de la oportunidad, de la más cercana a la más lejana. */
export function tareasPendientes(datos: DatosCRM, oportunidadId: string): Tarea[] {
  return datos.tareas
    .filter((t) => t.estado === "Pendiente" && t.oportunidadId === oportunidadId)
    .sort(ordenarTareas);
}

/** Actividades de la oportunidad, de la más reciente a la más antigua. */
export function actividadesDe(datos: DatosCRM, oportunidadId: string): Actividad[] {
  return datos.actividades
    .filter((a) => a.oportunidadId === oportunidadId)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

// ── Cambios ────────────────────────────────────────────────────────────────

export type CambiosOportunidad = Pick<
  Oportunidad,
  | "nombre"
  | "contactoId"
  | "servicio"
  | "fuente"
  | "valor"
  | "probabilidad"
  | "fechaCierreEstimada"
  | "responsable"
  | "propuesta"
>;

/** Edita los datos de una oportunidad abierta. Devuelve la versión anterior para deshacer. */
export function editarOportunidad(id: string, cambios: CambiosOportunidad): Oportunidad | null {
  let anterior: Oportunidad | null = null;
  actualizarCRM((d) => ({
    ...d,
    oportunidades: d.oportunidades.map((o) => {
      if (o.id !== id || o.estado !== "Abierta") return o;
      anterior = o;
      return { ...o, ...cambios };
    }),
  }));
  return anterior;
}

/** Devuelve una oportunidad a una versión guardada (deshacer una edición). */
export function restaurarOportunidad(oportunidad: Oportunidad) {
  actualizarCRM((d) => ({
    ...d,
    oportunidades: d.oportunidades.map((o) => (o.id === oportunidad.id ? oportunidad : o)),
  }));
}

export function guardarNotas(id: string, notas: string) {
  actualizarCRM((d) => ({
    ...d,
    oportunidades: d.oportunidades.map((o) => (o.id === id ? { ...o, notas } : o)),
  }));
}
