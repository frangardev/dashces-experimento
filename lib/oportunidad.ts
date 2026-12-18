// Cálculos del detalle de oportunidad. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import { diferenciaDias } from "@/lib/fechas";
import type { DatosCrm } from "@/lib/store";
import type { Actividad, EtapaAbierta, Oportunidad, Tarea, TipoActividad } from "@/lib/tipos";

/**
 * Días que la oportunidad pasó en cada etapa abierta, según su historial. Si volvió a una
 * etapa, se suman ambos periodos. La etapa en curso cuenta hasta hoy; una cerrada, hasta su cierre.
 * Las etapas por las que no pasó no aparecen.
 */
export function diasPorEtapa(o: Oportunidad, hoy: string): Map<EtapaAbierta, number> {
  const fin = o.estado === "Abierta" ? hoy : (o.fechaCierre ?? hoy);
  const dias = new Map<EtapaAbierta, number>();
  o.historialEtapas.forEach((cambio, i) => {
    const hasta = o.historialEtapas[i + 1]?.desde ?? fin;
    dias.set(cambio.etapa, (dias.get(cambio.etapa) ?? 0) + Math.max(0, diferenciaDias(cambio.desde, hasta)));
  });
  return dias;
}

/** Última etapa abierta por la que pasó (la actual si sigue abierta). */
export function ultimaEtapaAbierta(o: Oportunidad): EtapaAbierta | null {
  if ((config.etapas as string[]).includes(o.etapa)) return o.etapa as EtapaAbierta;
  return o.historialEtapas.at(-1)?.etapa ?? null;
}

/** Tareas pendientes de la oportunidad, de la más próxima a la más lejana. */
export function tareasPendientes(datos: DatosCrm, oportunidadId: string): Tarea[] {
  return datos.tareas
    .filter((t) => t.oportunidadId === oportunidadId && t.estado === "Pendiente")
    .sort(
      (a, b) => a.vencimiento.localeCompare(b.vencimiento) || (a.hora ?? "99").localeCompare(b.hora ?? "99"),
    );
}

/** Actividades de la oportunidad, de la más reciente a la más antigua. */
export function actividadesDe(datos: DatosCrm, oportunidadId: string): Actividad[] {
  // sort es estable: en la misma fecha se conserva el orden guardado (las nuevas van primero).
  return datos.actividades.filter((a) => a.oportunidadId === oportunidadId).sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export const ETIQUETA_ACTIVIDAD: Record<TipoActividad, string> = {
  llamada: "Llamada",
  correo: "Correo",
  whatsapp: "WhatsApp",
  "mensaje de linkedin": "LinkedIn",
  reunión: "Reunión",
  nota: "Nota",
};

/** Título de una actividad en el historial: "Llamada con Valeria Mendoza", "Nota". */
export function tituloActividad(tipo: TipoActividad, contacto: string | undefined): string {
  if (tipo === "nota" || !contacto) return ETIQUETA_ACTIVIDAD[tipo];
  const preposicion = tipo === "correo" || tipo === "whatsapp" || tipo === "mensaje de linkedin" ? "a" : "con";
  return `${ETIQUETA_ACTIVIDAD[tipo]} ${preposicion} ${contacto}`;
}

/** URL navegable para un enlace guardado sin protocolo ("linkedin.com/in/…"). */
export function urlExterna(enlace: string): string {
  const limpio = enlace.trim();
  return /^https?:\/\//i.test(limpio) ? limpio : `https://${limpio}`;
}
