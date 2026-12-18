// Cálculos de la página Hoy. Funciones puras sobre los datos del CRM.

import { diferenciaDias, sumarDias } from "@/lib/fechas";
import type { DatosCrm } from "@/lib/store";
import type { Empresa, Oportunidad, Prioridad, Tarea, TipoTarea } from "@/lib/tipos";

const PESO_PRIORIDAD: Record<Prioridad, number> = { Alta: 0, Media: 1, Baja: 2 };

export const ETIQUETA_TIPO_TAREA: Record<TipoTarea, string> = {
  "enviar propuesta": "Propuesta",
  seguimiento: "Seguimiento",
  llamada: "Llamada",
  "buscar contacto": "Buscar contacto",
  "preparar diagnóstico": "Diagnóstico",
};

const PREPOSICION: Record<TipoTarea, string> = {
  "enviar propuesta": "a",
  seguimiento: "a",
  llamada: "con",
  "buscar contacto": "en",
  "preparar diagnóstico": "para",
};

/**
 * Título con verbo y objeto. Los datos traen algunos títulos con la forma
 * "Dar seguimiento · Kinetia"; se muestran como "Dar seguimiento a Kinetia".
 */
export function tituloTarea(tarea: Tarea): string {
  const separado = tarea.titulo.match(/^(.+?)\s+·\s+(.+)$/);
  if (separado) {
    const [, accion, objeto] = separado;
    return `${accion} ${PREPOSICION[tarea.tipo]} ${objeto}`;
  }
  const espera = tarea.titulo.match(/^Esperar respuesta de (.+)$/i);
  if (espera) return `Dar seguimiento a la ${espera[1]}`;
  return tarea.titulo;
}

export interface FilaTarea {
  tarea: Tarea;
  titulo: string;
  empresa: Empresa | undefined;
  oportunidad: Oportunidad | undefined;
}

export interface GruposTareas {
  vencidas: FilaTarea[];
  hoy: FilaTarea[];
  proximos: FilaTarea[];
}

function ordenar(a: FilaTarea, b: FilaTarea): number {
  return (
    a.tarea.vencimiento.localeCompare(b.tarea.vencimiento) ||
    (a.tarea.hora ?? "99").localeCompare(b.tarea.hora ?? "99") ||
    PESO_PRIORIDAD[a.tarea.prioridad] - PESO_PRIORIDAD[b.tarea.prioridad] ||
    a.titulo.localeCompare(b.titulo, "es")
  );
}

/**
 * Agrupa las tareas en Vencidas, Hoy y Próximos 7 días. Las completadas hoy siguen
 * visibles (tachadas) en el grupo de su vencimiento para que se vea el avance del día.
 */
export function agruparTareas(datos: DatosCrm, hoy: string): GruposTareas {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));
  const oportunidades = new Map(datos.oportunidades.map((o) => [o.id, o]));
  const limite = sumarDias(hoy, 7);
  const grupos: GruposTareas = { vencidas: [], hoy: [], proximos: [] };

  for (const tarea of datos.tareas) {
    const visible = tarea.estado === "Pendiente" || tarea.completadaEl === hoy;
    if (!visible || tarea.vencimiento > limite) continue;
    const empresa = empresas.get(tarea.empresaId);
    const fila: FilaTarea = {
      tarea,
      titulo: tituloTarea(tarea),
      empresa,
      oportunidad: tarea.oportunidadId ? oportunidades.get(tarea.oportunidadId) : undefined,
    };
    if (tarea.vencimiento < hoy) grupos.vencidas.push(fila);
    else if (tarea.vencimiento === hoy) grupos.hoy.push(fila);
    else grupos.proximos.push(fila);
  }

  // Pendientes primero; las hechas al final de su grupo.
  const conHechasAlFinal = (a: FilaTarea, b: FilaTarea) =>
    Number(a.tarea.estado === "Hecha") - Number(b.tarea.estado === "Hecha") || ordenar(a, b);
  grupos.vencidas.sort(conHechasAlFinal);
  grupos.hoy.sort(conHechasAlFinal);
  grupos.proximos.sort(conHechasAlFinal);
  return grupos;
}

export interface FilaSinPaso {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  diasSinActividad: number;
}

/** Oportunidades abiertas sin ninguna tarea pendiente, de la más olvidada a la más reciente. */
export function oportunidadesSinPaso(datos: DatosCrm, hoy: string): FilaSinPaso[] {
  const conPaso = new Set(
    datos.tareas.filter((t) => t.estado === "Pendiente" && t.oportunidadId).map((t) => t.oportunidadId),
  );
  const ultimaPorOportunidad = new Map<string, string>();
  for (const a of datos.actividades) {
    const previa = ultimaPorOportunidad.get(a.oportunidadId);
    if (!previa || a.fecha > previa) ultimaPorOportunidad.set(a.oportunidadId, a.fecha);
  }
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));

  return datos.oportunidades
    .filter((o) => o.estado === "Abierta" && !conPaso.has(o.id))
    .map((oportunidad) => {
      const deActividades = ultimaPorOportunidad.get(oportunidad.id);
      const ultima =
        deActividades && deActividades > oportunidad.ultimaActividad ? deActividades : oportunidad.ultimaActividad;
      return {
        oportunidad,
        empresa: empresas.get(oportunidad.empresaId),
        diasSinActividad: Math.max(0, diferenciaDias(ultima, hoy)),
      };
    })
    .sort((a, b) => b.diasSinActividad - a.diasSinActividad || b.oportunidad.valor - a.oportunidad.valor);
}

/** Las empresas en estado Identificada, de la más reciente a la más antigua. */
export function empresasPorInvestigar(datos: DatosCrm): Empresa[] {
  return datos.empresas
    .filter((e) => e.estado === "Identificada")
    .sort((a, b) => b.fechaAlta.localeCompare(a.fechaAlta) || a.nombre.localeCompare(b.nombre, "es"));
}

/** Próximo paso sugerido según la etapa de la oportunidad. */
export function sugerirSiguientePaso(
  oportunidad: Oportunidad,
  empresa: Empresa | undefined,
): { titulo: string; tipo: TipoTarea } {
  const nombre = empresa?.nombre ?? oportunidad.nombre;
  switch (oportunidad.etapa) {
    case "Por contactar":
      return { titulo: `Enviar primer mensaje a ${nombre}`, tipo: "seguimiento" };
    case "Contactado":
      return { titulo: `Dar seguimiento a ${nombre}`, tipo: "seguimiento" };
    case "Conversación":
      return { titulo: `Agendar llamada de diagnóstico con ${nombre}`, tipo: "llamada" };
    case "Diagnóstico":
      return { titulo: `Preparar propuesta para ${nombre}`, tipo: "enviar propuesta" };
    case "Propuesta enviada":
      return { titulo: `Dar seguimiento a la propuesta de ${nombre}`, tipo: "seguimiento" };
    case "Negociación":
      return { titulo: `Cerrar acuerdo con ${nombre}`, tipo: "llamada" };
    default:
      return { titulo: `Dar seguimiento a ${nombre}`, tipo: "seguimiento" };
  }
}

export function plural(n: number, singular: string, pluralTexto: string): string {
  return `${n} ${n === 1 ? singular : pluralTexto}`;
}
