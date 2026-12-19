// Cambios sobre los datos del CRM. Funciones puras: reciben los datos y devuelven los nuevos.
import type { DatosCrm } from "@/lib/estado";
import type {
  Actividad,
  Contacto,
  Empresa,
  EtapaAbierta,
  Oportunidad,
  Tarea,
} from "@/lib/tipos";

export function completarTarea(d: DatosCrm, id: string, hoy: string): DatosCrm {
  return {
    ...d,
    tareas: d.tareas.map((t) =>
      t.id === id ? { ...t, estado: "Hecha", completadaEl: hoy } : t,
    ),
  };
}

export function reabrirTarea(d: DatosCrm, id: string): DatosCrm {
  return {
    ...d,
    tareas: d.tareas.map((t) =>
      t.id === id ? { ...t, estado: "Pendiente", completadaEl: null } : t,
    ),
  };
}

export function posponerTarea(d: DatosCrm, id: string, fecha: string): DatosCrm {
  return {
    ...d,
    tareas: d.tareas.map((t) => (t.id === id ? { ...t, vencimiento: fecha } : t)),
  };
}

export function crearTarea(d: DatosCrm, tarea: Tarea): DatosCrm {
  return { ...d, tareas: [...d.tareas, tarea] };
}

export function quitarTarea(d: DatosCrm, id: string): DatosCrm {
  return { ...d, tareas: d.tareas.filter((t) => t.id !== id) };
}

function masReciente(a: string, b: string): string {
  return a > b ? a : b;
}

export function registrarActividad(d: DatosCrm, act: Actividad): DatosCrm {
  return {
    ...d,
    actividades: [...d.actividades, act],
    oportunidades: d.oportunidades.map((o) =>
      o.id === act.oportunidadId
        ? { ...o, ultimaActividad: masReciente(o.ultimaActividad, act.fecha) }
        : o,
    ),
    empresas: d.empresas.map((e) =>
      e.id === act.empresaId
        ? { ...e, ultimaActividad: masReciente(e.ultimaActividad, act.fecha) }
        : e,
    ),
  };
}

export function quitarActividad(d: DatosCrm, id: string): DatosCrm {
  return { ...d, actividades: d.actividades.filter((a) => a.id !== id) };
}

export function crearEmpresa(d: DatosCrm, empresa: Empresa): DatosCrm {
  return { ...d, empresas: [...d.empresas, empresa] };
}

export function agregarContacto(d: DatosCrm, contacto: Contacto): DatosCrm {
  return {
    ...d,
    contactos: [...d.contactos, contacto],
    empresas: d.empresas.map((e) =>
      e.id === contacto.empresaId && e.estado === "Identificada"
        ? { ...e, estado: "Con contacto" }
        : e,
    ),
  };
}

export function crearOportunidad(d: DatosCrm, opp: Oportunidad): DatosCrm {
  return {
    ...d,
    oportunidades: [...d.oportunidades, opp],
    empresas: d.empresas.map((e) =>
      e.id === opp.empresaId && e.estado !== "Cliente"
        ? { ...e, estado: "En proceso" }
        : e,
    ),
  };
}

export function oportunidadNueva(datos: {
  id: string;
  empresa: Empresa;
  contactoId: string;
  servicio: Oportunidad["servicio"];
  valor: number;
  etapa: EtapaAbierta;
  probabilidad: number;
  hoy: string;
  responsable: string;
}): Oportunidad {
  return {
    id: datos.id,
    empresaId: datos.empresa.id,
    contactoId: datos.contactoId,
    nombre: `${datos.servicio} · ${datos.empresa.nombre}`,
    servicio: datos.servicio,
    valor: datos.valor,
    probabilidad: datos.probabilidad,
    etapa: datos.etapa,
    estado: "Abierta",
    fuente: datos.empresa.fuente,
    historialEtapas: [{ etapa: datos.etapa, desde: datos.hoy }],
    fechaCreacion: datos.hoy,
    fechaCierreEstimada: null,
    fechaCierre: null,
    motivoPerdida: null,
    responsable: datos.responsable,
    propuesta: null,
    ultimaActividad: datos.hoy,
  };
}
