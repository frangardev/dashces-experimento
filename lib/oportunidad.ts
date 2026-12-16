// Cálculos de la página Detalle de oportunidad. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import { diasEntre } from "@/lib/fechas";
import type { Datos } from "@/lib/store";
import type { Actividad, EtapaAbierta, Oportunidad, Tarea } from "@/lib/tipos";

export interface TramoEtapa {
  etapa: EtapaAbierta;
  /** Días acumulados en la etapa (null si nunca pasó por ella). */
  dias: number | null;
  actual: boolean;
  /** Etapa anterior a la actual (ya recorrida o saltada). */
  pasada: boolean;
}

/**
 * Días que la oportunidad pasó en cada etapa abierta. Cada tramo dura hasta el
 * siguiente cambio de etapa; el último, hasta el cierre o hasta hoy. Si volvió
 * a una etapa, los días se suman.
 */
export function tramosEtapas(o: Oportunidad, hoy: string): TramoEtapa[] {
  const fin = o.fechaCierre ?? hoy;
  const dias = new Map<EtapaAbierta, number>();
  o.historialEtapas.forEach((c, i) => {
    const hasta = o.historialEtapas[i + 1]?.desde ?? fin;
    dias.set(c.etapa, (dias.get(c.etapa) ?? 0) + Math.max(0, diasEntre(c.desde, hasta)));
  });
  // Para las cerradas, la "actual" es la última etapa abierta en la que estuvo.
  const actual = o.estado === "Abierta" ? (o.etapa as EtapaAbierta) : o.historialEtapas.at(-1)?.etapa;
  const indiceActual = actual ? config.etapas.indexOf(actual) : -1;
  return config.etapas.map((etapa, i) => ({
    etapa,
    dias: dias.has(etapa) ? dias.get(etapa)! : null,
    actual: etapa === actual,
    pasada: i < indiceActual,
  }));
}

function porVencimiento(a: Tarea, b: Tarea) {
  return a.vencimiento.localeCompare(b.vencimiento) || (a.hora ?? "99").localeCompare(b.hora ?? "99");
}

/** Tarea pendiente más cercana de la oportunidad, y cuántas más hay pendientes. */
export function proximoPaso(datos: Datos, oportunidadId: string): { tarea: Tarea | undefined; otras: number } {
  const pendientes = datos.tareas
    .filter((t) => t.oportunidadId === oportunidadId && t.estado === "Pendiente")
    .sort(porVencimiento);
  return { tarea: pendientes[0], otras: Math.max(0, pendientes.length - 1) };
}

/** Actividades de la oportunidad, de la más reciente a la más antigua. */
export function historial(datos: Datos, oportunidadId: string): Actividad[] {
  return datos.actividades
    .filter((a) => a.oportunidadId === oportunidadId)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
}

/** Enlace absoluto a partir de lo capturado ("linkedin.com/in/x" → "https://linkedin.com/in/x"). */
export function urlAbsoluta(enlace: string): string {
  return /^https?:\/\//i.test(enlace) ? enlace : `https://${enlace}`;
}

/** Número para wa.me: solo dígitos. */
export function numeroWhatsApp(telefono: string): string {
  return telefono.replace(/\D/g, "");
}
