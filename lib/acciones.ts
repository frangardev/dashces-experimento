// Cambios sobre los datos del CRM. Funciones puras: reciben Datos y devuelven Datos nuevos.

import { HOY, config, empresas as empresasSemilla } from "@/lib/datos";
import type { Datos } from "@/lib/store";
import type {
  Actividad,
  Contacto,
  Empresa,
  EtapaAbierta,
  Oportunidad,
  Tarea,
  TipoActividad,
  TipoTarea,
} from "@/lib/tipos";

export const RESPONSABLE = empresasSemilla[0]?.responsable ?? "";

/** Siguiente id con el mismo prefijo: "tar-024" → "tar-025". */
export function nuevoId(lista: { id: string }[], prefijo: string): string {
  const max = lista.reduce((m, x) => {
    const n = Number(x.id.slice(prefijo.length + 1));
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  return `${prefijo}-${String(max + 1).padStart(3, "0")}`;
}

export function tituloSugerido(tipo: TipoTarea, empresa: string): string {
  switch (tipo) {
    case "enviar propuesta":
      return `Enviar propuesta a ${empresa}`;
    case "seguimiento":
      return `Dar seguimiento a ${empresa}`;
    case "llamada":
      return `Llamar a ${empresa}`;
    case "buscar contacto":
      return `Buscar contacto en ${empresa}`;
    case "preparar diagnóstico":
      return `Preparar diagnóstico de ${empresa}`;
  }
}

export function tipoActividadPara(tipo: TipoTarea): TipoActividad {
  switch (tipo) {
    case "llamada":
      return "llamada";
    case "enviar propuesta":
    case "seguimiento":
      return "correo";
    default:
      return "nota";
  }
}

export type NuevaTarea = Omit<Tarea, "id" | "estado" | "completadaEl">;

export function crearTarea(d: Datos, t: NuevaTarea): Datos {
  const tarea: Tarea = {
    ...t,
    id: nuevoId(d.tareas, "tar"),
    estado: "Pendiente",
    completadaEl: null,
  };
  return { ...d, tareas: [...d.tareas, tarea] };
}

export function completarTarea(d: Datos, id: string): Datos {
  return {
    ...d,
    tareas: d.tareas.map((t) =>
      t.id === id ? { ...t, estado: "Hecha", completadaEl: HOY } : t,
    ),
  };
}

export function posponerTarea(d: Datos, id: string, fecha: string): Datos {
  return {
    ...d,
    tareas: d.tareas.map((t) => (t.id === id ? { ...t, vencimiento: fecha } : t)),
  };
}

export type NuevaActividad = Omit<Actividad, "id">;

export function registrarActividad(d: Datos, a: NuevaActividad): Datos {
  const actividad: Actividad = { ...a, id: nuevoId(d.actividades, "act") };
  const masReciente = (actual: string) => (a.fecha > actual ? a.fecha : actual);
  return {
    ...d,
    actividades: [actividad, ...d.actividades],
    oportunidades: d.oportunidades.map((o) =>
      o.id === a.oportunidadId
        ? { ...o, ultimaActividad: masReciente(o.ultimaActividad) }
        : o,
    ),
    empresas: d.empresas.map((e) =>
      e.id === a.empresaId
        ? { ...e, ultimaActividad: masReciente(e.ultimaActividad) }
        : e,
    ),
  };
}

export type NuevaEmpresa = Pick<
  Empresa,
  "nombre" | "sitioWeb" | "industria" | "tamano" | "pais" | "fuente" | "porQueEncaja" | "senalDeCompra"
>;

export function crearEmpresa(d: Datos, e: NuevaEmpresa): { datos: Datos; id: string } {
  const id = nuevoId(d.empresas, "emp");
  const empresa: Empresa = {
    ...e,
    id,
    estado: "Identificada",
    fechaAlta: HOY,
    responsable: RESPONSABLE,
    ultimaActividad: HOY,
  };
  return { datos: { ...d, empresas: [...d.empresas, empresa] }, id };
}

export type NuevoContacto = Omit<Contacto, "id">;

/** Agrega un contacto; si la empresa estaba Identificada pasa a Con contacto. */
export function crearContacto(d: Datos, c: NuevoContacto): Datos {
  const contacto: Contacto = { ...c, id: nuevoId(d.contactos, "con") };
  return {
    ...d,
    contactos: [...d.contactos, contacto],
    empresas: d.empresas.map((e) =>
      e.id === c.empresaId && e.estado === "Identificada"
        ? { ...e, estado: "Con contacto", ultimaActividad: HOY }
        : e,
    ),
  };
}

export interface NuevaOportunidad {
  empresaId: string;
  contactoId: string;
  servicio: Oportunidad["servicio"];
  valor: number;
  etapa: EtapaAbierta;
  fechaCierreEstimada: string | null;
  /** Si no se indica, se usa la fuente de la empresa. */
  fuente?: Oportunidad["fuente"];
}

/** Crea una oportunidad abierta; la empresa pasa a En proceso. */
export function crearOportunidad(
  d: Datos,
  o: NuevaOportunidad,
): { datos: Datos; id: string } {
  const empresa = d.empresas.find((e) => e.id === o.empresaId);
  const id = nuevoId(d.oportunidades, "opp");
  const oportunidad: Oportunidad = {
    id,
    empresaId: o.empresaId,
    contactoId: o.contactoId,
    nombre: `${o.servicio} · ${empresa?.nombre ?? ""}`,
    servicio: o.servicio,
    valor: o.valor,
    probabilidad: config.probabilidadPorEtapa[o.etapa],
    etapa: o.etapa,
    estado: "Abierta",
    fuente: o.fuente ?? empresa?.fuente ?? config.fuentes[0],
    historialEtapas: [{ etapa: o.etapa, desde: HOY }],
    fechaCreacion: HOY,
    fechaCierreEstimada: o.fechaCierreEstimada,
    fechaCierre: null,
    motivoPerdida: null,
    responsable: RESPONSABLE,
    propuesta: null,
    ultimaActividad: HOY,
  };
  return {
    id,
    datos: {
      ...d,
      oportunidades: [...d.oportunidades, oportunidad],
      empresas: d.empresas.map((e) =>
        e.id === o.empresaId && e.estado !== "Cliente"
          ? { ...e, estado: "En proceso", ultimaActividad: HOY }
          : e,
      ),
    },
  };
}
