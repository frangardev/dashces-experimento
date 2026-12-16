// Estado del CRM en el navegador. Parte de los JSON de data/ y guarda los
// cambios en localStorage. Las páginas lo leen con `useCRM()`.

import { useSyncExternalStore } from "react";
import {
  HOY,
  actividades as actividadesBase,
  contactos as contactosBase,
  empresas as empresasBase,
  oportunidades as oportunidadesBase,
  proyectos as proyectosBase,
  tareas as tareasBase,
} from "@/lib/datos";
import type {
  Actividad,
  Contacto,
  Empresa,
  MotivoPerdida,
  Oportunidad,
  Prioridad,
  Proyecto,
  Servicio,
  Fuente,
  Tarea,
  TipoActividad,
  TipoTarea,
  EtapaAbierta,
  EstadoEmpresa,
  EtapaProyecto,
} from "@/lib/tipos";
import { config } from "@/lib/datos";

export interface Datos {
  empresas: Empresa[];
  contactos: Contacto[];
  oportunidades: Oportunidad[];
  actividades: Actividad[];
  tareas: Tarea[];
  proyectos: Proyecto[];
}

export type EstadoCRM =
  | { estado: "cargando" }
  | { estado: "error"; mensaje: string }
  | { estado: "listo"; datos: Datos };

const CLAVE = "crm:datos:v1";
const CARGANDO: EstadoCRM = { estado: "cargando" };

function datosBase(): Datos {
  return {
    empresas: empresasBase,
    contactos: contactosBase,
    oportunidades: oportunidadesBase,
    actividades: actividadesBase,
    tareas: tareasBase,
    proyectos: proyectosBase,
  };
}

function leer(): EstadoCRM {
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (crudo === null) return { estado: "listo", datos: datosBase() };
    const datos = JSON.parse(crudo) as Partial<Datos>;
    const claves: (keyof Datos)[] = ["empresas", "contactos", "oportunidades", "actividades", "tareas"];
    if (!datos || claves.some((k) => !Array.isArray(datos[k]))) {
      return { estado: "error", mensaje: "Los datos guardados en este navegador están incompletos." };
    }
    // Datos guardados antes de que los proyectos vivieran en el navegador.
    if (!Array.isArray(datos.proyectos)) datos.proyectos = proyectosBase;
    return { estado: "listo", datos: datos as Datos };
  } catch {
    return { estado: "error", mensaje: "No se pudieron leer los datos guardados en este navegador." };
  }
}

let actual: EstadoCRM | null = null;
const suscriptores = new Set<() => void>();

function emitir() {
  suscriptores.forEach((fn) => fn());
}

function suscribir(fn: () => void) {
  suscriptores.add(fn);
  const alCambiarEnOtraPestana = (e: StorageEvent) => {
    if (e.key === CLAVE || e.key === null) {
      actual = leer();
      emitir();
    }
  };
  window.addEventListener("storage", alCambiarEnOtraPestana);
  return () => {
    suscriptores.delete(fn);
    window.removeEventListener("storage", alCambiarEnOtraPestana);
  };
}

function obtener(): EstadoCRM {
  if (actual === null) actual = leer();
  return actual;
}

export function useCRM(): EstadoCRM {
  return useSyncExternalStore(suscribir, obtener, () => CARGANDO);
}

/** Vuelve a leer lo guardado (por ejemplo, después de un error). */
export function reintentar() {
  actual = leer();
  emitir();
}

/** Borra los cambios locales y vuelve a los datos de data/. */
export function restablecer() {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    // Si localStorage no está disponible, seguimos en memoria.
  }
  actual = { estado: "listo", datos: datosBase() };
  emitir();
}

function guardar(datos: Datos) {
  actual = { estado: "listo", datos };
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // Sin espacio o sin permiso: el cambio queda en memoria para esta sesión.
  }
  emitir();
}

function actualizar(fn: (d: Datos) => Datos) {
  const e = obtener();
  if (e.estado !== "listo") return;
  guardar(fn(e.datos));
}

/** Copia del estado actual, para poder deshacer una acción con `restaurar`. */
export function instantanea(): Datos | null {
  const e = obtener();
  return e.estado === "listo" ? e.datos : null;
}

export function restaurar(datos: Datos) {
  guardar(datos);
}

let contador = 0;
function nuevoId(prefijo: string) {
  contador += 1;
  return `${prefijo}-${Date.now().toString(36)}${contador.toString(36)}`;
}

function masReciente(a: string, b: string) {
  return a >= b ? a : b;
}

// ─── Acciones ──────────────────────────────────────────────────────────────

export interface NuevaTareaInput {
  titulo: string;
  tipo: TipoTarea;
  vencimiento: string;
  hora: string | null;
  prioridad: Prioridad;
  empresaId: string;
  oportunidadId: string | null;
}

export interface NuevaActividadInput {
  tipo: TipoActividad;
  fecha: string;
  resumen: string;
  empresaId: string;
  oportunidadId: string;
  contactoId: string;
}

function tareaDesde(input: NuevaTareaInput): Tarea {
  return {
    id: nuevoId("tar"),
    ...input,
    estado: "Pendiente",
    completadaEl: null,
  };
}

function conActividad(d: Datos, input: NuevaActividadInput): Datos {
  const actividad: Actividad = { id: nuevoId("act"), ...input };
  return {
    ...d,
    actividades: [actividad, ...d.actividades],
    oportunidades: d.oportunidades.map((o) =>
      o.id === input.oportunidadId
        ? { ...o, ultimaActividad: masReciente(o.ultimaActividad, input.fecha) }
        : o,
    ),
    empresas: d.empresas.map((e) =>
      e.id === input.empresaId
        ? { ...e, ultimaActividad: masReciente(e.ultimaActividad, input.fecha) }
        : e,
    ),
  };
}

export function crearTarea(input: NuevaTareaInput) {
  actualizar((d) => ({ ...d, tareas: [...d.tareas, tareaDesde(input)] }));
}

export function registrarActividad(input: NuevaActividadInput, siguiente?: NuevaTareaInput) {
  actualizar((d) => {
    const conAct = conActividad(d, input);
    return siguiente ? { ...conAct, tareas: [...conAct.tareas, tareaDesde(siguiente)] } : conAct;
  });
}

export function completarTarea(
  id: string,
  extras: { actividad?: NuevaActividadInput; siguiente?: NuevaTareaInput } = {},
) {
  actualizar((d) => {
    let r: Datos = {
      ...d,
      tareas: d.tareas.map((t) =>
        t.id === id ? { ...t, estado: "Hecha", completadaEl: HOY } : t,
      ),
    };
    if (extras.actividad) r = conActividad(r, extras.actividad);
    if (extras.siguiente) r = { ...r, tareas: [...r.tareas, tareaDesde(extras.siguiente)] };
    return r;
  });
}

export function posponerTarea(id: string, vencimiento: string) {
  actualizar((d) => ({
    ...d,
    tareas: d.tareas.map((t) => (t.id === id ? { ...t, vencimiento } : t)),
  }));
}

export interface NuevoContactoInput {
  empresaId: string;
  nombre: string;
  puesto: string;
  correo: string;
  telefono: string;
  linkedin: string;
}

/**
 * Agrega un contacto. Si la empresa estaba Identificada pasa a Con contacto, y
 * las tareas pendientes de "buscar contacto" de esa empresa se dan por hechas.
 */
export function crearContacto(input: NuevoContactoInput): string {
  const id = nuevoId("con");
  actualizar((d) => ({
    ...d,
    contactos: [...d.contactos, { id, ...input, notas: "" }],
    empresas: d.empresas.map((e) =>
      e.id === input.empresaId && e.estado === "Identificada"
        ? { ...e, estado: "Con contacto", ultimaActividad: masReciente(e.ultimaActividad, HOY) }
        : e,
    ),
    tareas: d.tareas.map((t) =>
      t.empresaId === input.empresaId && t.tipo === "buscar contacto" && t.estado === "Pendiente"
        ? { ...t, estado: "Hecha", completadaEl: HOY }
        : t,
    ),
  }));
  return id;
}

export interface NuevaEmpresaInput {
  nombre: string;
  sitioWeb: string;
  industria: string;
  tamano: string;
  /** Código de país ("MX", "CO", …). Si no se indica, México. */
  pais?: string;
  fuente: Fuente;
  porQueEncaja: string;
  senalDeCompra: string | null;
}

export function crearEmpresa(input: NuevaEmpresaInput): string {
  const id = nuevoId("emp");
  actualizar((d) => ({
    ...d,
    empresas: [
      ...d.empresas,
      {
        id,
        ...input,
        pais: input.pais || "MX",
        estado: "Identificada",
        fechaAlta: HOY,
        responsable: "Fran",
        ultimaActividad: HOY,
      },
    ],
  }));
  return id;
}

export interface NuevaOportunidadInput {
  empresaId: string;
  contactoId: string;
  servicio: Servicio;
  valor: number;
  etapa: EtapaAbierta;
  fuente: Fuente;
  fechaCierreEstimada: string | null;
}

/** Crea la oportunidad junto con su primera tarea: ninguna oportunidad abierta queda sin próximo paso. */
export function crearOportunidad(input: NuevaOportunidadInput, primeraTarea: Omit<NuevaTareaInput, "oportunidadId" | "empresaId">) {
  const id = nuevoId("opp");
  actualizar((d) => {
    const empresa = d.empresas.find((e) => e.id === input.empresaId);
    const indice = config.etapas.indexOf(input.etapa);
    const oportunidad: Oportunidad = {
      id,
      ...input,
      nombre: `${input.servicio} · ${empresa?.nombre ?? ""}`,
      probabilidad: config.probabilidadPorEtapa[input.etapa],
      estado: "Abierta",
      historialEtapas: config.etapas.slice(0, indice + 1).map((etapa) => ({ etapa, desde: HOY })),
      fechaCreacion: HOY,
      fechaCierre: null,
      motivoPerdida: null,
      responsable: "Fran",
      propuesta: null,
      ultimaActividad: HOY,
    };
    return {
      ...d,
      oportunidades: [...d.oportunidades, oportunidad],
      empresas: d.empresas.map((e) =>
        e.id === input.empresaId && e.estado !== "Cliente" ? { ...e, estado: "En proceso" } : e,
      ),
      tareas: [
        ...d.tareas,
        tareaDesde({ ...primeraTarea, empresaId: input.empresaId, oportunidadId: id }),
      ],
    };
  });
  return id;
}

// ─── Empresas: estado, descarte y acciones en lote ────────────────────────

/**
 * Estado que le corresponde a una empresa según sus datos: Cliente si tiene una
 * oportunidad ganada, En proceso si tiene una abierta, Con contacto si tiene
 * contactos y, si no, Identificada. No considera el descarte.
 */
export function estadoSegunDatos(d: Datos, empresaId: string): EstadoEmpresa {
  const ops = d.oportunidades.filter((o) => o.empresaId === empresaId);
  if (ops.some((o) => o.estado === "Ganada")) return "Cliente";
  if (ops.some((o) => o.estado === "Abierta")) return "En proceso";
  if (d.contactos.some((c) => c.empresaId === empresaId)) return "Con contacto";
  return "Identificada";
}

/** Descarta empresas con un motivo. Sus oportunidades y tareas no se tocan. */
export function descartarEmpresas(ids: string[], motivo: string) {
  const set = new Set(ids);
  actualizar((d) => ({
    ...d,
    empresas: d.empresas.map((e) =>
      set.has(e.id) ? { ...e, estado: "Descartada", motivoDescarte: motivo } : e,
    ),
  }));
}

/** Cambia el estado de varias empresas. Para Descartada usa `descartarEmpresas`. */
export function cambiarEstadoEmpresas(ids: string[], estado: Exclude<EstadoEmpresa, "Descartada">) {
  const set = new Set(ids);
  actualizar((d) => ({
    ...d,
    empresas: d.empresas.map((e) => (set.has(e.id) ? { ...e, estado, motivoDescarte: null } : e)),
  }));
}

/** Saca empresas del descarte y les devuelve el estado que indican sus datos. */
export function reactivarEmpresas(ids: string[]) {
  const set = new Set(ids);
  actualizar((d) => ({
    ...d,
    empresas: d.empresas.map((e) =>
      set.has(e.id) ? { ...e, estado: estadoSegunDatos(d, e.id), motivoDescarte: null } : e,
    ),
  }));
}

/**
 * Crea una tarea "Buscar contacto" para cada empresa que no tenga ya una
 * pendiente. Devuelve cuántas se crearon.
 */
export function crearTareasBuscarContacto(
  empresas: { id: string; nombre: string }[],
  opciones: { vencimiento: string; prioridad: Prioridad },
): number {
  let creadas = 0;
  actualizar((d) => {
    const conTarea = new Set(
      d.tareas
        .filter((t) => t.tipo === "buscar contacto" && t.estado === "Pendiente")
        .map((t) => t.empresaId),
    );
    const nuevas = empresas
      .filter((e) => !conTarea.has(e.id))
      .map((e) =>
        tareaDesde({
          titulo: `Buscar contacto en ${e.nombre}`,
          tipo: "buscar contacto",
          vencimiento: opciones.vencimiento,
          hora: null,
          prioridad: opciones.prioridad,
          empresaId: e.id,
          oportunidadId: null,
        }),
      );
    creadas = nuevas.length;
    return { ...d, tareas: [...d.tareas, ...nuevas] };
  });
  return creadas;
}

// ─── Pipeline: cambio de etapa y cierre ──────────────────────────────────

/** Mueve una oportunidad abierta a otra etapa y le asigna la probabilidad por defecto de esa etapa. */
export function moverEtapa(id: string, etapa: EtapaAbierta) {
  actualizar((d) => ({
    ...d,
    oportunidades: d.oportunidades.map((o) =>
      o.id === id && o.estado === "Abierta" && o.etapa !== etapa
        ? {
            ...o,
            etapa,
            probabilidad: config.probabilidadPorEtapa[etapa],
            historialEtapas: [...o.historialEtapas, { etapa, desde: HOY }],
          }
        : o,
    ),
  }));
}

export type CambiosOportunidad = Partial<
  Pick<
    Oportunidad,
    | "nombre"
    | "valor"
    | "probabilidad"
    | "fechaCierreEstimada"
    | "responsable"
    | "servicio"
    | "fuente"
    | "contactoId"
    | "propuesta"
    | "notas"
  >
>;

/** Edita los datos de una oportunidad abierta. Las cerradas son de solo lectura. */
export function editarOportunidad(id: string, cambios: CambiosOportunidad) {
  actualizar((d) => ({
    ...d,
    oportunidades: d.oportunidades.map((o) => (o.id === id && o.estado === "Abierta" ? { ...o, ...cambios } : o)),
  }));
}

/** Recalcula el estado de la empresa después de cerrar una oportunidad (las descartadas no se tocan). */
function recalcularEmpresa(d: Datos, empresaId: string): Datos {
  return {
    ...d,
    empresas: d.empresas.map((e) =>
      e.id === empresaId && e.estado !== "Descartada" ? { ...e, estado: estadoSegunDatos(d, e.id) } : e,
    ),
  };
}

/** Al cerrar una oportunidad sus tareas pendientes dejan de tener sentido: se dan por hechas. */
function cerrarTareas(d: Datos, oportunidadId: string): Datos {
  return {
    ...d,
    tareas: d.tareas.map((t) =>
      t.oportunidadId === oportunidadId && t.estado === "Pendiente"
        ? { ...t, estado: "Hecha", completadaEl: HOY }
        : t,
    ),
  };
}

export function marcarPerdida(id: string, motivo: MotivoPerdida) {
  actualizar((d) => {
    const o = d.oportunidades.find((x) => x.id === id);
    if (!o || o.estado !== "Abierta") return d;
    const r: Datos = {
      ...d,
      oportunidades: d.oportunidades.map((x) =>
        x.id === id
          ? { ...x, estado: "Perdida", etapa: "Perdida", probabilidad: 0, motivoPerdida: motivo, fechaCierre: HOY }
          : x,
      ),
    };
    return recalcularEmpresa(cerrarTareas(r, id), o.empresaId);
  });
}

// ─── Proyectos ────────────────────────────────────────────────────────────

/** Mueve un proyecto de etapa. Al pasar a Entregado su avance queda en 100%. */
export function moverEtapaProyecto(id: string, etapa: EtapaProyecto) {
  actualizar((d) => ({
    ...d,
    proyectos: d.proyectos.map((p) =>
      p.id === id && p.etapa !== etapa
        ? { ...p, etapa, avance: etapa === "Entregado" ? 100 : p.avance }
        : p,
    ),
  }));
}

export interface ProyectoNuevoInput {
  fechaInicio: string;
  fechaEntrega: string;
}

/**
 * Marca una oportunidad como ganada con su valor final; la empresa pasa a
 * Cliente. Si se pasa `proyecto`, crea el proyecto en Arranque y devuelve su id.
 */
export function marcarGanada(id: string, valorFinal: number, proyecto?: ProyectoNuevoInput): string | null {
  const proyectoId = proyecto ? nuevoId("pro") : null;
  actualizar((d) => {
    const o = d.oportunidades.find((x) => x.id === id);
    if (!o || o.estado !== "Abierta") return d;
    let r: Datos = {
      ...d,
      oportunidades: d.oportunidades.map((x) =>
        x.id === id
          ? {
              ...x,
              estado: "Ganada",
              etapa: "Ganada",
              probabilidad: 100,
              valor: valorFinal,
              fechaCierre: HOY,
              motivoPerdida: null,
            }
          : x,
      ),
    };
    r = recalcularEmpresa(cerrarTareas(r, id), o.empresaId);
    if (proyecto && proyectoId) {
      const nuevo: Proyecto = {
        id: proyectoId,
        nombre: o.nombre,
        empresaId: o.empresaId,
        oportunidadId: o.id,
        valor: valorFinal,
        etapa: "Arranque",
        fechaInicio: proyecto.fechaInicio,
        fechaEntrega: proyecto.fechaEntrega,
        avance: 0,
        responsable: o.responsable,
      };
      r = { ...r, proyectos: [...r.proyectos, nuevo] };
    }
    return r;
  });
  return proyectoId;
}
