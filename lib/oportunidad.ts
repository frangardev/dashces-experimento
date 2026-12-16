// Cálculos de la página Detalle de oportunidad. Funciones puras sobre los datos del CRM.

import type { DatosCrm } from "@/lib/crm";
import { diasEntre } from "@/lib/fechas";
import type { Actividad, EtapaAbierta, Oportunidad, Tarea, TipoActividad } from "@/lib/tipos";

/**
 * Días que la oportunidad pasó en cada etapa, sumando si volvió a una etapa.
 * La última etapa cuenta hasta hoy (o hasta el cierre). Las etapas por las que
 * no pasó no aparecen en el mapa.
 */
export function diasPorEtapa(o: Oportunidad, hoy: string): Map<EtapaAbierta, number> {
  const mapa = new Map<EtapaAbierta, number>();
  const historial = [...o.historialEtapas].sort((a, b) => (a.desde < b.desde ? -1 : a.desde > b.desde ? 1 : 0));
  historial.forEach((cambio, i) => {
    const hasta = historial[i + 1]?.desde ?? o.fechaCierre ?? hoy;
    const dias = Math.max(0, diasEntre(cambio.desde, hasta));
    mapa.set(cambio.etapa, (mapa.get(cambio.etapa) ?? 0) + dias);
  });
  return mapa;
}

/** Etapa abierta de referencia: la actual, o la última antes de cerrarse. */
export function etapaDeReferencia(o: Oportunidad): EtapaAbierta | undefined {
  if (o.estado === "Abierta") return o.etapa as EtapaAbierta;
  return o.historialEtapas.at(-1)?.etapa;
}

function compararTareas(a: Tarea, b: Tarea): number {
  if (a.vencimiento !== b.vencimiento) return a.vencimiento < b.vencimiento ? -1 : 1;
  return (a.hora ?? "99") < (b.hora ?? "99") ? -1 : (a.hora ?? "99") > (b.hora ?? "99") ? 1 : 0;
}

/** Tareas pendientes de la oportunidad, de la más cercana a la más lejana. */
export function pendientesDe(datos: DatosCrm, oportunidadId: string): Tarea[] {
  return datos.tareas
    .filter((t) => t.oportunidadId === oportunidadId && t.estado === "Pendiente")
    .sort(compararTareas);
}

/** Actividades de la oportunidad, de la más reciente a la más antigua. */
export function actividadesDe(datos: DatosCrm, oportunidadId: string): Actividad[] {
  // El orden del arreglo desempata: las nuevas se agregan al principio.
  return datos.actividades
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => a.oportunidadId === oportunidadId)
    .sort((x, y) => (x.a.fecha < y.a.fecha ? 1 : x.a.fecha > y.a.fecha ? -1 : x.i - y.i))
    .map(({ a }) => a);
}

/** Conteo por tipo, para el filtro del historial. */
export function conteoPorTipo(actividades: Actividad[]): Map<TipoActividad, number> {
  const mapa = new Map<TipoActividad, number>();
  for (const a of actividades) mapa.set(a.tipo, (mapa.get(a.tipo) ?? 0) + 1);
  return mapa;
}

/** "Menos de 1 día", "1 día", "12 días" para el indicador de etapas. */
export function textoDias(dias: number): string {
  if (dias === 0) return "Menos de 1 día";
  return dias === 1 ? "1 día" : `${dias} días`;
}
