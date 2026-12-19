// Lecturas derivadas de los datos del CRM.
import type { DatosCrm } from "@/lib/estado";
import { diasEntre, sumarDias } from "@/lib/fechas";
import type { Empresa, Oportunidad, Prioridad, Tarea, TipoTarea } from "@/lib/tipos";

const PREPOSICION: [string, string][] = [
  ["Dar seguimiento", "a"],
  ["Enviar", "a"],
  ["Preparar", "para"],
  ["Agendar", "con"],
  ["Llamada", "con"],
  ["Buscar", "en"],
];

/**
 * Título de la tarea empezando con verbo: "Dar seguimiento · Kinetia" → "Dar seguimiento a Kinetia",
 * "Llamada de diagnóstico con Pago Claro" → "Hacer llamada de diagnóstico con Pago Claro".
 */
export function tituloTarea(tarea: Tarea): string {
  let titulo = tarea.titulo.trim();
  const partes = titulo.split(" · ");
  if (partes.length === 2) {
    const [accion, objeto] = partes;
    const prep = PREPOSICION.find(([inicio]) => accion.startsWith(inicio))?.[1] ?? "con";
    titulo = `${accion} ${prep} ${objeto}`;
  }
  if (titulo.startsWith("Llamada")) {
    titulo = `Hacer ${titulo.charAt(0).toLowerCase()}${titulo.slice(1)}`;
  }
  return titulo;
}

export function etiquetaTipo(tipo: TipoTarea | string): string {
  return tipo.charAt(0).toUpperCase() + tipo.slice(1);
}

const ORDEN_PRIORIDAD: Record<Prioridad, number> = { Alta: 0, Media: 1, Baja: 2 };

export function compararTareas(a: Tarea, b: Tarea): number {
  if (a.vencimiento !== b.vencimiento) return a.vencimiento < b.vencimiento ? -1 : 1;
  if (a.hora !== b.hora) {
    if (a.hora === null) return 1;
    if (b.hora === null) return -1;
    return a.hora < b.hora ? -1 : 1;
  }
  return ORDEN_PRIORIDAD[a.prioridad] - ORDEN_PRIORIDAD[b.prioridad];
}

export interface TareasDeHoy {
  vencidas: Tarea[];
  hoy: Tarea[];
  /** Hechas hoy: siguen visibles, tachadas, durante el día. */
  hechasHoy: Tarea[];
  proximas: Tarea[];
}

export function agruparTareas(tareas: Tarea[], hoy: string): TareasDeHoy {
  const limite = sumarDias(hoy, 7);
  const pendientes = tareas.filter((t) => t.estado === "Pendiente").sort(compararTareas);
  return {
    vencidas: pendientes.filter((t) => t.vencimiento < hoy),
    hoy: pendientes.filter((t) => t.vencimiento === hoy),
    hechasHoy: tareas.filter((t) => t.estado === "Hecha" && t.completadaEl === hoy),
    proximas: pendientes.filter((t) => t.vencimiento > hoy && t.vencimiento <= limite),
  };
}

export interface OportunidadSinPaso {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  diasSinActividad: number;
}

/** Oportunidades abiertas sin ninguna tarea pendiente. Las más frías primero. */
export function oportunidadesSinProximoPaso(d: DatosCrm, hoy: string): OportunidadSinPaso[] {
  const conTarea = new Set(
    d.tareas.filter((t) => t.estado === "Pendiente" && t.oportunidadId).map((t) => t.oportunidadId),
  );
  return d.oportunidades
    .filter((o) => o.estado === "Abierta" && !conTarea.has(o.id))
    .map((o) => ({
      oportunidad: o,
      empresa: d.empresas.find((e) => e.id === o.empresaId),
      diasSinActividad: Math.max(0, diasEntre(o.ultimaActividad, hoy)),
    }))
    .sort((a, b) => b.diasSinActividad - a.diasSinActividad);
}

/** Las cinco empresas en estado Identificada dadas de alta más recientemente. */
export function empresasPorInvestigar(d: DatosCrm, cuantas = 5): Empresa[] {
  return d.empresas
    .filter((e) => e.estado === "Identificada")
    .sort((a, b) => (a.fechaAlta < b.fechaAlta ? 1 : a.fechaAlta > b.fechaAlta ? -1 : 0))
    .slice(0, cuantas);
}

export function tareaPendienteDe(d: DatosCrm, empresaId: string, tipo: TipoTarea): Tarea | undefined {
  return d.tareas.find(
    (t) => t.estado === "Pendiente" && t.empresaId === empresaId && t.tipo === tipo,
  );
}

export function rutaEmpresa(empresaId: string): string {
  return `/empresas?empresa=${encodeURIComponent(empresaId)}`;
}

export function rutaOportunidad(oportunidadId: string): string {
  return `/oportunidades/${encodeURIComponent(oportunidadId)}`;
}
