// Reglas del CRM: lo que se deriva de los datos y los cambios que se pueden hacer.

import { config } from "@/lib/datos";
import { actualizarCRM, nuevoId, type DatosCRM } from "@/lib/estado";
import { diasEntre, sumarDias } from "@/lib/formato";
import type {
  Actividad,
  Contacto,
  Empresa,
  EstadoEmpresa,
  EtapaAbierta,
  MotivoPerdida,
  Oportunidad,
  Prioridad,
  Tarea,
  TipoActividad,
  TipoTarea,
} from "@/lib/tipos";

export const HOY = config.hoy;

// ── Textos ─────────────────────────────────────────────────────────────────

export const TIPO_TAREA: Record<TipoTarea, string> = {
  "enviar propuesta": "Propuesta",
  seguimiento: "Seguimiento",
  llamada: "Llamada",
  "buscar contacto": "Buscar contacto",
  "preparar diagnóstico": "Diagnóstico",
};

export const TIPO_ACTIVIDAD: Record<TipoActividad, string> = {
  llamada: "Llamada",
  correo: "Correo",
  whatsapp: "WhatsApp",
  "mensaje de linkedin": "Mensaje de LinkedIn",
  reunión: "Reunión",
  nota: "Nota",
};

export const PRIORIDADES: Prioridad[] = ["Alta", "Media", "Baja"];
const ORDEN_PRIORIDAD: Record<Prioridad, number> = { Alta: 0, Media: 1, Baja: 2 };

/** Tipo de actividad que normalmente deja una tarea al completarse. */
export const ACTIVIDAD_POR_TAREA: Record<TipoTarea, TipoActividad> = {
  "enviar propuesta": "correo",
  seguimiento: "correo",
  llamada: "llamada",
  "buscar contacto": "nota",
  "preparar diagnóstico": "nota",
};

const CONECTOR: Record<string, string> = {
  Enviar: "a",
  Dar: "a",
  Llamar: "a",
  Preparar: "para",
  Agendar: "con",
  Hacer: "con",
  Buscar: "en",
};

/**
 * Título de una tarea empezando con verbo: "Dar seguimiento · Kinetia" → "Dar seguimiento a Kinetia",
 * "Llamada de diagnóstico con Pago Claro" → "Hacer llamada de diagnóstico con Pago Claro".
 */
export function tituloConVerbo(titulo: string): string {
  const [original, objeto] = titulo.split(" · ");
  const primera = original.split(" ")[0];
  const accion = /(ar|er|ir)$/i.test(primera)
    ? original
    : `Hacer ${original.charAt(0).toLowerCase()}${original.slice(1)}`;
  if (!objeto) return accion;
  const verbo = accion.split(" ")[0];
  return `${accion} ${CONECTOR[verbo] ?? "con"} ${objeto}`;
}

/** Próximo paso sugerido para una oportunidad según su etapa. */
export function siguientePasoSugerido(
  etapa: EtapaAbierta,
  empresa: string,
): { titulo: string; tipo: TipoTarea } {
  switch (etapa) {
    case "Por contactar":
      return { titulo: `Enviar primer mensaje a ${empresa}`, tipo: "seguimiento" };
    case "Contactado":
      return { titulo: `Dar seguimiento a ${empresa}`, tipo: "seguimiento" };
    case "Conversación":
      return { titulo: `Agendar llamada de diagnóstico con ${empresa}`, tipo: "llamada" };
    case "Diagnóstico":
      return { titulo: `Preparar diagnóstico para ${empresa}`, tipo: "preparar diagnóstico" };
    case "Propuesta enviada":
      return { titulo: `Dar seguimiento a la propuesta de ${empresa}`, tipo: "seguimiento" };
    case "Negociación":
      return { titulo: `Llamar a ${empresa} para cerrar`, tipo: "llamada" };
  }
}

// ── Derivados para la página Hoy ───────────────────────────────────────────

export interface GruposDeTareas {
  vencidas: Tarea[];
  hoy: Tarea[];
  proximas: Tarea[];
}

function ordenarTareas(a: Tarea, b: Tarea): number {
  return (
    a.vencimiento.localeCompare(b.vencimiento) ||
    (a.hora ?? "99:99").localeCompare(b.hora ?? "99:99") ||
    ORDEN_PRIORIDAD[a.prioridad] - ORDEN_PRIORIDAD[b.prioridad]
  );
}

/**
 * Tareas pendientes agrupadas en Vencidas, Hoy y Próximos 7 días. Las completadas hoy siguen
 * visibles (tachadas) en su grupo para que se vea el avance del día.
 */
export function agruparTareas(tareas: Tarea[], hoy: string): GruposDeTareas {
  const limite = sumarDias(hoy, 7);
  const grupos: GruposDeTareas = { vencidas: [], hoy: [], proximas: [] };
  for (const tarea of tareas) {
    const visible =
      tarea.estado === "Pendiente" || (tarea.estado === "Hecha" && tarea.completadaEl === hoy);
    if (!visible) continue;
    if (tarea.vencimiento < hoy) grupos.vencidas.push(tarea);
    else if (tarea.vencimiento === hoy) grupos.hoy.push(tarea);
    else if (tarea.vencimiento <= limite) grupos.proximas.push(tarea);
  }
  grupos.vencidas.sort(ordenarTareas);
  grupos.hoy.sort(ordenarTareas);
  grupos.proximas.sort(ordenarTareas);
  return grupos;
}

export interface OportunidadSinPaso {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  diasSinActividad: number;
}

/** Oportunidades abiertas sin ninguna tarea pendiente, de la más olvidada a la más reciente. */
export function oportunidadesSinProximoPaso(datos: DatosCRM, hoy: string): OportunidadSinPaso[] {
  const conTarea = new Set(
    datos.tareas.filter((t) => t.estado === "Pendiente" && t.oportunidadId).map((t) => t.oportunidadId),
  );
  return datos.oportunidades
    .filter((o) => o.estado === "Abierta" && !conTarea.has(o.id))
    .map((oportunidad) => ({
      oportunidad,
      empresa: datos.empresas.find((e) => e.id === oportunidad.empresaId),
      diasSinActividad: Math.max(0, diasEntre(oportunidad.ultimaActividad, hoy)),
    }))
    .sort((a, b) => b.diasSinActividad - a.diasSinActividad || b.oportunidad.valor - a.oportunidad.valor);
}

/** Las empresas más recientes en estado Identificada (sin contacto). */
export function empresasPorInvestigar(datos: DatosCRM, cantidad = 5): Empresa[] {
  return datos.empresas
    .filter((e) => e.estado === "Identificada")
    .sort((a, b) => b.fechaAlta.localeCompare(a.fechaAlta) || a.nombre.localeCompare(b.nombre))
    .slice(0, cantidad);
}

// ── Cambios ────────────────────────────────────────────────────────────────

export function completarTarea(id: string) {
  actualizarCRM((d) => ({
    ...d,
    tareas: d.tareas.map((t) => (t.id === id ? { ...t, estado: "Hecha", completadaEl: HOY } : t)),
  }));
}

export function reabrirTarea(id: string) {
  actualizarCRM((d) => ({
    ...d,
    tareas: d.tareas.map((t) => (t.id === id ? { ...t, estado: "Pendiente", completadaEl: null } : t)),
  }));
}

export function posponerTarea(id: string, vencimiento: string) {
  actualizarCRM((d) => ({
    ...d,
    tareas: d.tareas.map((t) => (t.id === id ? { ...t, vencimiento } : t)),
  }));
}

export type NuevaTarea = Pick<
  Tarea,
  "titulo" | "tipo" | "vencimiento" | "hora" | "prioridad" | "oportunidadId" | "empresaId"
>;

export function crearTarea(nueva: NuevaTarea): string {
  const id = nuevoId("tar");
  actualizarCRM((d) => ({
    ...d,
    tareas: [...d.tareas, { ...nueva, id, estado: "Pendiente", completadaEl: null }],
  }));
  return id;
}

export function eliminarTarea(id: string) {
  actualizarCRM((d) => ({ ...d, tareas: d.tareas.filter((t) => t.id !== id) }));
}

export type NuevaActividad = Omit<Actividad, "id">;

/** Registra una actividad y actualiza la última actividad de la empresa y la oportunidad. */
export function registrarActividad(nueva: NuevaActividad): string {
  const id = nuevoId("act");
  actualizarCRM((d) => ({
    ...d,
    actividades: [{ ...nueva, id }, ...d.actividades],
    empresas: d.empresas.map((e) =>
      e.id === nueva.empresaId && nueva.fecha > e.ultimaActividad ? { ...e, ultimaActividad: nueva.fecha } : e,
    ),
    oportunidades: d.oportunidades.map((o) =>
      o.id === nueva.oportunidadId && nueva.fecha > o.ultimaActividad
        ? { ...o, ultimaActividad: nueva.fecha }
        : o,
    ),
  }));
  return id;
}

export function eliminarActividad(id: string) {
  actualizarCRM((d) => ({ ...d, actividades: d.actividades.filter((a) => a.id !== id) }));
}

export type NuevaEmpresa = Pick<
  Empresa,
  "nombre" | "sitioWeb" | "industria" | "tamano" | "pais" | "fuente" | "porQueEncaja" | "senalDeCompra"
>;

/** Tamaños de empresa (número de personas), del más chico al más grande. */
export const TAMANOS = ["1-10", "11-50", "51-200", "201-500", "501+"];

/** Países por código, como se guardan en las empresas. */
export const PAISES: Record<string, string> = {
  MX: "México",
  CO: "Colombia",
  CL: "Chile",
  PE: "Perú",
  AR: "Argentina",
  ES: "España",
  US: "Estados Unidos",
};

/** "novalogistica.mx" a partir de "https://www.novalogistica.mx/". */
export function normalizarSitio(sitio: string): string {
  return sitio
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

export function crearEmpresa(nueva: NuevaEmpresa): string {
  const id = nuevoId("emp");
  const empresa: Empresa = {
    ...nueva,
    id,
    estado: "Identificada",
    motivoDescarte: null,
    fechaAlta: HOY,
    responsable: "Fran",
    ultimaActividad: HOY,
  };
  actualizarCRM((d) => ({ ...d, empresas: [empresa, ...d.empresas] }));
  return id;
}

export type NuevoContacto = Omit<Contacto, "id">;

/** Agrega un contacto. Una empresa Identificada pasa a Con contacto. */
export function crearContacto(nuevo: NuevoContacto): string {
  const id = nuevoId("con");
  actualizarCRM((d) => ({
    ...d,
    contactos: [...d.contactos, { ...nuevo, id }],
    empresas: d.empresas.map((e) =>
      e.id === nuevo.empresaId && e.estado === "Identificada" ? { ...e, estado: "Con contacto" } : e,
    ),
  }));
  return id;
}

export type NuevaOportunidad = Pick<
  Oportunidad,
  "empresaId" | "contactoId" | "nombre" | "servicio" | "valor" | "etapa" | "fuente" | "fechaCierreEstimada"
>;

/** Crea una oportunidad abierta. La empresa pasa a En proceso (salvo si ya es Cliente). */
export function crearOportunidad(nueva: NuevaOportunidad): string {
  const id = nuevoId("opp");
  const etapa = nueva.etapa as EtapaAbierta;
  const oportunidad: Oportunidad = {
    ...nueva,
    id,
    probabilidad: config.probabilidadPorEtapa[etapa],
    estado: "Abierta",
    historialEtapas: [{ etapa, desde: HOY }],
    fechaCreacion: HOY,
    fechaCierre: null,
    motivoPerdida: null,
    responsable: "Fran",
    propuesta: null,
    ultimaActividad: HOY,
  };
  actualizarCRM((d) => ({
    ...d,
    oportunidades: [...d.oportunidades, oportunidad],
    empresas: d.empresas.map((e) =>
      e.id === nueva.empresaId && e.estado !== "Cliente" ? { ...e, estado: "En proceso" } : e,
    ),
  }));
  return id;
}

// ── Empresas ───────────────────────────────────────────────────────────────

/** Copia de los registros que toca un cambio, para poder deshacerlo. */
export interface Respaldo {
  empresas: Empresa[];
  oportunidades: Oportunidad[];
}

/**
 * Cambia el estado de varias empresas. Al descartar se guarda el motivo y sus oportunidades
 * abiertas se marcan como perdidas con ese mismo motivo. Devuelve lo necesario para deshacer.
 */
export function cambiarEstadoEmpresas(
  ids: string[],
  estado: EstadoEmpresa,
  motivo: MotivoPerdida | null = null,
): Respaldo {
  const elegidas = new Set(ids);
  const respaldo: Respaldo = { empresas: [], oportunidades: [] };
  const descartar = estado === "Descartada";
  actualizarCRM((d) => {
    respaldo.empresas = d.empresas.filter((e) => elegidas.has(e.id));
    respaldo.oportunidades = descartar
      ? d.oportunidades.filter((o) => elegidas.has(o.empresaId) && o.estado === "Abierta")
      : [];
    const perdidas = new Set(respaldo.oportunidades.map((o) => o.id));
    return {
      ...d,
      empresas: d.empresas.map((e) =>
        elegidas.has(e.id) ? { ...e, estado, motivoDescarte: descartar ? motivo : null } : e,
      ),
      oportunidades: d.oportunidades.map((o) =>
        perdidas.has(o.id)
          ? { ...o, estado: "Perdida", etapa: "Perdida", motivoPerdida: motivo, fechaCierre: HOY }
          : o,
      ),
    };
  });
  return respaldo;
}

/** Deshace un cambio: devuelve los registros respaldados a como estaban. */
export function restaurar(respaldo: Respaldo) {
  const empresas = new Map(respaldo.empresas.map((e) => [e.id, e]));
  const oportunidades = new Map(respaldo.oportunidades.map((o) => [o.id, o]));
  actualizarCRM((d) => ({
    ...d,
    empresas: d.empresas.map((e) => empresas.get(e.id) ?? e),
    oportunidades: d.oportunidades.map((o) => oportunidades.get(o.id) ?? o),
  }));
}

/** Tarea "Buscar contacto" pendiente de una empresa, si existe. */
export function tareaBuscarContacto(tareas: Tarea[], empresaId: string): Tarea | undefined {
  return tareas.find((t) => t.empresaId === empresaId && t.tipo === "buscar contacto" && t.estado === "Pendiente");
}

/**
 * Crea una tarea "Buscar contacto" para hoy en cada empresa que todavía no tiene una pendiente.
 * Devuelve los ids de las tareas creadas.
 */
export function crearTareasBuscarContacto(empresas: Empresa[], tareas: Tarea[]): string[] {
  const nuevas: Tarea[] = empresas
    .filter((e) => !tareaBuscarContacto(tareas, e.id))
    .map((e) => ({
      id: nuevoId("tar"),
      titulo: `Buscar contacto en ${e.nombre}`,
      tipo: "buscar contacto",
      vencimiento: HOY,
      hora: null,
      prioridad: "Media",
      estado: "Pendiente",
      completadaEl: null,
      oportunidadId: null,
      empresaId: e.id,
    }));
  if (nuevas.length) actualizarCRM((d) => ({ ...d, tareas: [...d.tareas, ...nuevas] }));
  return nuevas.map((t) => t.id);
}

export function eliminarTareas(ids: string[]) {
  const quitar = new Set(ids);
  actualizarCRM((d) => ({ ...d, tareas: d.tareas.filter((t) => !quitar.has(t.id)) }));
}
