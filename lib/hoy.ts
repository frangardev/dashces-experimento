// Cálculos de la página Hoy. Funciones puras sobre los datos del CRM.

import type { DatosCrm } from "@/lib/crm";
import { diasEntre, sumarDias } from "@/lib/fechas";
import type { Empresa, Oportunidad, Prioridad, Tarea, TipoTarea } from "@/lib/tipos";

const PESO_PRIORIDAD: Record<Prioridad, number> = { Alta: 0, Media: 1, Baja: 2 };

/** Por fecha, luego por hora (las que tienen hora primero) y luego por prioridad. */
function compararTareas(a: Tarea, b: Tarea): number {
  if (a.vencimiento !== b.vencimiento) return a.vencimiento < b.vencimiento ? -1 : 1;
  if (a.hora !== b.hora) {
    if (a.hora === null) return 1;
    if (b.hora === null) return -1;
    return a.hora < b.hora ? -1 : 1;
  }
  return PESO_PRIORIDAD[a.prioridad] - PESO_PRIORIDAD[b.prioridad];
}

export interface TareasDeHoy {
  vencidas: Tarea[];
  hoy: Tarea[];
  /** Completadas hoy: se quedan a la vista (tachadas) para poder deshacer. */
  hechasHoy: Tarea[];
  proximas: Tarea[];
  /** Pendientes que vencen después de los próximos 7 días. */
  masAdelante: number;
}

export function agruparTareas(tareas: Tarea[], hoy: string): TareasDeHoy {
  const limite = sumarDias(hoy, 7);
  const grupos: TareasDeHoy = { vencidas: [], hoy: [], hechasHoy: [], proximas: [], masAdelante: 0 };
  for (const tarea of tareas) {
    if (tarea.estado === "Hecha") {
      if (tarea.completadaEl === hoy) grupos.hechasHoy.push(tarea);
      continue;
    }
    if (tarea.vencimiento < hoy) grupos.vencidas.push(tarea);
    else if (tarea.vencimiento === hoy) grupos.hoy.push(tarea);
    else if (tarea.vencimiento <= limite) grupos.proximas.push(tarea);
    else grupos.masAdelante += 1;
  }
  grupos.vencidas.sort(compararTareas);
  grupos.hoy.sort(compararTareas);
  grupos.hechasHoy.sort(compararTareas);
  grupos.proximas.sort(compararTareas);
  return grupos;
}

export interface OportunidadSinPaso {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  diasSinActividad: number;
}

/** Oportunidades abiertas sin ninguna tarea pendiente. Las más olvidadas primero. */
export function oportunidadesSinProximoPaso(datos: DatosCrm, hoy: string): OportunidadSinPaso[] {
  const conPaso = new Set(
    datos.tareas.filter((t) => t.estado === "Pendiente" && t.oportunidadId).map((t) => t.oportunidadId),
  );
  return datos.oportunidades
    .filter((o) => o.estado === "Abierta" && !conPaso.has(o.id))
    .map((oportunidad) => ({
      oportunidad,
      empresa: datos.empresas.find((e) => e.id === oportunidad.empresaId),
      diasSinActividad: Math.max(0, diasEntre(oportunidad.ultimaActividad, hoy)),
    }))
    .sort((a, b) => b.diasSinActividad - a.diasSinActividad || b.oportunidad.valor - a.oportunidad.valor);
}

/** Empresas en estado Identificada, de la más reciente a la más antigua. */
export function empresasPorInvestigar(datos: DatosCrm): Empresa[] {
  return datos.empresas
    .filter((e) => e.estado === "Identificada")
    .sort((a, b) => (a.fechaAlta < b.fechaAlta ? 1 : a.fechaAlta > b.fechaAlta ? -1 : 0));
}

const VERBO_POR_TIPO: Record<TipoTarea, (empresa: string) => string> = {
  "enviar propuesta": (e) => `Enviar propuesta a ${e}`,
  seguimiento: (e) => `Dar seguimiento a ${e}`,
  llamada: (e) => `Llamar a ${e}`,
  "buscar contacto": (e) => `Buscar contacto en ${e}`,
  "preparar diagnóstico": (e) => `Preparar diagnóstico de ${e}`,
};

/** Título sugerido, empezando con verbo: "Enviar propuesta a Nova Logística". */
export function tituloSugerido(tipo: TipoTarea, empresa: string): string {
  return VERBO_POR_TIPO[tipo](empresa || "…");
}

export const ETIQUETA_TIPO_TAREA: Record<TipoTarea, string> = {
  "enviar propuesta": "Propuesta",
  seguimiento: "Seguimiento",
  llamada: "Llamada",
  "buscar contacto": "Buscar contacto",
  "preparar diagnóstico": "Diagnóstico",
};

/** Siguiente paso típico según la etapa de la oportunidad. */
export function tipoSugeridoPorEtapa(etapa: string): TipoTarea {
  switch (etapa) {
    case "Diagnóstico":
      return "enviar propuesta";
    case "Conversación":
      return "preparar diagnóstico";
    case "Por contactar":
      return "llamada";
    default:
      return "seguimiento";
  }
}
