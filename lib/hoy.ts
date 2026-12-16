// Cálculos de la página Hoy. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import { diasEntre, sumarDias } from "@/lib/fechas";
import type { Datos } from "@/lib/store";
import type { Empresa, Oportunidad, Prioridad, Tarea } from "@/lib/tipos";

const ORDEN_PRIORIDAD: Record<Prioridad, number> = { Alta: 0, Media: 1, Baja: 2 };

function porVencimiento(a: Tarea, b: Tarea) {
  return (
    a.vencimiento.localeCompare(b.vencimiento) ||
    // Las que tienen hora van primero y en orden de hora.
    (a.hora ?? "99").localeCompare(b.hora ?? "99") ||
    ORDEN_PRIORIDAD[a.prioridad] - ORDEN_PRIORIDAD[b.prioridad]
  );
}

export interface GruposDeTareas {
  vencidas: Tarea[];
  hoy: Tarea[];
  proximos: Tarea[];
  /** Pendientes con vencimiento después de los próximos 7 días. */
  masAdelante: number;
}

export function agruparTareas(tareas: Tarea[], hoy: string): GruposDeTareas {
  const limite = sumarDias(hoy, 7);
  const pendientes = tareas.filter((t) => t.estado === "Pendiente").sort(porVencimiento);
  return {
    vencidas: pendientes.filter((t) => t.vencimiento < hoy),
    hoy: pendientes.filter((t) => t.vencimiento === hoy),
    proximos: pendientes.filter((t) => t.vencimiento > hoy && t.vencimiento <= limite),
    masAdelante: pendientes.filter((t) => t.vencimiento > limite).length,
  };
}

/** Fecha de la última actividad de una oportunidad (campo o registro más reciente). */
export function ultimaActividad(o: Oportunidad, datos: Datos): string {
  return datos.actividades.reduce(
    (max, a) => (a.oportunidadId === o.id && a.fecha > max ? a.fecha : max),
    o.ultimaActividad,
  );
}

export interface OportunidadSinPaso {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  diasSinActividad: number;
}

/** Oportunidades abiertas sin ninguna tarea pendiente. Las más valiosas primero. */
export function oportunidadesSinProximoPaso(datos: Datos, hoy: string): OportunidadSinPaso[] {
  const conTarea = new Set(
    datos.tareas.filter((t) => t.estado === "Pendiente" && t.oportunidadId).map((t) => t.oportunidadId),
  );
  return datos.oportunidades
    .filter((o) => o.estado === "Abierta" && !conTarea.has(o.id))
    .map((o) => ({
      oportunidad: o,
      empresa: datos.empresas.find((e) => e.id === o.empresaId),
      diasSinActividad: Math.max(0, diasEntre(ultimaActividad(o, datos), hoy)),
    }))
    .sort((a, b) => b.oportunidad.valor - a.oportunidad.valor);
}

export interface EmpresaPorInvestigar {
  empresa: Empresa;
  /** Tarea pendiente de "buscar contacto", si ya existe. */
  tareaBuscar: Tarea | undefined;
}

/** Las cinco empresas Identificadas más recientes. */
export function empresasPorInvestigar(datos: Datos, limite = 5): EmpresaPorInvestigar[] {
  return datos.empresas
    .filter((e) => e.estado === "Identificada")
    .sort((a, b) => b.fechaAlta.localeCompare(a.fechaAlta) || a.nombre.localeCompare(b.nombre, config.locale))
    .slice(0, limite)
    .map((empresa) => ({
      empresa,
      tareaBuscar: datos.tareas.find(
        (t) => t.empresaId === empresa.id && t.tipo === "buscar contacto" && t.estado === "Pendiente",
      ),
    }));
}
