// Reglas y cambios del CRM como funciones puras sobre DatosCrm.

import { HOY, config } from "@/lib/datos";
import { nuevoId, type DatosCrm } from "@/lib/estado";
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

// ---------- consultas ----------

export function empresaPorId(datos: DatosCrm, id: string): Empresa | undefined {
  return datos.empresas.find((e) => e.id === id);
}

export function oportunidadPorId(datos: DatosCrm, id: string | null): Oportunidad | undefined {
  return id ? datos.oportunidades.find((o) => o.id === id) : undefined;
}

export function tareasPendientes(datos: DatosCrm): Tarea[] {
  return datos.tareas.filter((t) => t.estado === "Pendiente");
}

export function tienePasoPendiente(datos: DatosCrm, oportunidadId: string, salvoTareaId?: string): boolean {
  return datos.tareas.some(
    (t) => t.estado === "Pendiente" && t.oportunidadId === oportunidadId && t.id !== salvoTareaId,
  );
}

/** Oportunidades abiertas sin ninguna tarea pendiente. */
export function oportunidadesSinPaso(datos: DatosCrm): Oportunidad[] {
  return datos.oportunidades
    .filter((o) => o.estado === "Abierta" && !tienePasoPendiente(datos, o.id))
    .sort((a, b) => b.valor * b.probabilidad - a.valor * a.probabilidad);
}

/** Empresas en estado Identificada, de la más reciente a la más antigua. */
export function empresasSinContacto(datos: DatosCrm): Empresa[] {
  return datos.empresas
    .filter((e) => e.estado === "Identificada")
    .sort((a, b) => b.fechaAlta.localeCompare(a.fechaAlta));
}

const PESO_PRIORIDAD: Record<Prioridad, number> = { Alta: 0, Media: 1, Baja: 2 };

export function ordenarTareas(a: Tarea, b: Tarea): number {
  return (
    a.vencimiento.localeCompare(b.vencimiento) ||
    PESO_PRIORIDAD[a.prioridad] - PESO_PRIORIDAD[b.prioridad] ||
    (a.hora ?? "99").localeCompare(b.hora ?? "99")
  );
}

/** Muchos títulos vienen como "Dar seguimiento · Kinetia": se vuelven "Dar seguimiento a Kinetia". */
export function tituloConVerbo(titulo: string): string {
  let t = titulo.trim();
  if (/^llamada\b/i.test(t)) t = `Hacer l${t.slice(1)}`;
  if (!t.includes(" · ")) return t;
  const [accion, objeto] = t.split(" · ");
  const prep = /^buscar/i.test(accion)
    ? "en"
    : /^preparar/i.test(accion)
      ? "para"
      : /^(agendar|hacer)/i.test(accion)
        ? "con"
        : "a";
  return `${accion} ${prep} ${objeto}`;
}

/** Próximo paso sugerido según la etapa de la oportunidad. */
export function pasoSugerido(etapa: EtapaAbierta, empresa: string): { titulo: string; tipo: TipoTarea } {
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
      return { titulo: `Cerrar acuerdo con ${empresa}`, tipo: "llamada" };
  }
}

/** Siguiente tarea sugerida al completar una. */
export function siguienteSugerida(tarea: Tarea, empresa: string): { titulo: string; tipo: TipoTarea } {
  switch (tarea.tipo) {
    case "enviar propuesta":
      return { titulo: `Dar seguimiento a la propuesta de ${empresa}`, tipo: "seguimiento" };
    case "llamada":
      return { titulo: `Enviar resumen de la llamada a ${empresa}`, tipo: "seguimiento" };
    case "buscar contacto":
      return { titulo: `Enviar primer mensaje a ${empresa}`, tipo: "seguimiento" };
    case "preparar diagnóstico":
      return { titulo: `Presentar diagnóstico a ${empresa}`, tipo: "llamada" };
    case "seguimiento":
      return { titulo: `Dar seguimiento a ${empresa}`, tipo: "seguimiento" };
  }
}

export function actividadSugerida(tipo: TipoTarea): TipoActividad {
  if (tipo === "llamada") return "llamada";
  if (tipo === "enviar propuesta" || tipo === "seguimiento") return "correo";
  return "nota";
}

export function contactoPrincipal(datos: DatosCrm, empresaId: string, oportunidadId: string | null): Contacto | undefined {
  const opp = oportunidadPorId(datos, oportunidadId);
  return (
    (opp && datos.contactos.find((c) => c.id === opp.contactoId)) ??
    datos.contactos.find((c) => c.empresaId === empresaId)
  );
}

// ---------- cambios ----------

export function completarTarea(datos: DatosCrm, tareaId: string): DatosCrm {
  return {
    ...datos,
    tareas: datos.tareas.map((t) => (t.id === tareaId ? { ...t, estado: "Hecha", completadaEl: HOY } : t)),
  };
}

export function reabrirTarea(datos: DatosCrm, tareaId: string): DatosCrm {
  return {
    ...datos,
    tareas: datos.tareas.map((t) => (t.id === tareaId ? { ...t, estado: "Pendiente", completadaEl: null } : t)),
  };
}

export function posponerTarea(datos: DatosCrm, tareaId: string, fecha: string): DatosCrm {
  return {
    ...datos,
    tareas: datos.tareas.map((t) => (t.id === tareaId ? { ...t, vencimiento: fecha } : t)),
  };
}

export interface TareaNueva {
  titulo: string;
  tipo: TipoTarea;
  vencimiento: string;
  hora: string | null;
  prioridad: Prioridad;
  empresaId: string;
  oportunidadId: string | null;
}

export function crearTarea(datos: DatosCrm, nueva: TareaNueva): DatosCrm {
  const tarea: Tarea = { id: nuevoId("tar"), estado: "Pendiente", completadaEl: null, ...nueva };
  return { ...datos, tareas: [...datos.tareas, tarea] };
}

export interface ActividadNueva {
  tipo: TipoActividad;
  fecha: string;
  resumen: string;
  empresaId: string;
  oportunidadId: string | null;
  contactoId: string | null;
}

export function registrarActividad(datos: DatosCrm, nueva: ActividadNueva): DatosCrm {
  const actividad: Actividad = {
    id: nuevoId("act"),
    tipo: nueva.tipo,
    fecha: nueva.fecha,
    resumen: nueva.resumen,
    empresaId: nueva.empresaId,
    oportunidadId: nueva.oportunidadId ?? "",
    contactoId: nueva.contactoId ?? "",
  };
  const masReciente = (actual: string) => (nueva.fecha > actual ? nueva.fecha : actual);
  return {
    ...datos,
    actividades: [...datos.actividades, actividad],
    empresas: datos.empresas.map((e) =>
      e.id === nueva.empresaId ? { ...e, ultimaActividad: masReciente(e.ultimaActividad) } : e,
    ),
    oportunidades: datos.oportunidades.map((o) =>
      o.id === nueva.oportunidadId ? { ...o, ultimaActividad: masReciente(o.ultimaActividad) } : o,
    ),
  };
}

export interface EmpresaNueva {
  nombre: string;
  sitioWeb: string;
  industria: string;
  pais: string;
  fuente: Empresa["fuente"];
  porQueEncaja: string;
  tamano?: string;
  senalDeCompra?: string | null;
}

export function crearEmpresa(datos: DatosCrm, nueva: EmpresaNueva): { datos: DatosCrm; id: string } {
  const empresa: Empresa = {
    id: nuevoId("emp"),
    ...nueva,
    tamano: nueva.tamano ?? "",
    estado: "Identificada",
    senalDeCompra: nueva.senalDeCompra || null,
    fechaAlta: HOY,
    responsable: "Fran",
    ultimaActividad: HOY,
  };
  return { datos: { ...datos, empresas: [...datos.empresas, empresa] }, id: empresa.id };
}

// ---------- empresas: estado y acciones ----------

export function contactosDeEmpresa(datos: DatosCrm, empresaId: string): Contacto[] {
  return datos.contactos.filter((c) => c.empresaId === empresaId);
}

export function oportunidadesAbiertasDeEmpresa(datos: DatosCrm, empresaId: string): Oportunidad[] {
  return datos.oportunidades.filter((o) => o.empresaId === empresaId && o.estado === "Abierta");
}

export function tieneTareaBuscarContacto(datos: DatosCrm, empresaId: string): boolean {
  return datos.tareas.some((t) => t.empresaId === empresaId && t.tipo === "buscar contacto" && t.estado === "Pendiente");
}

/**
 * Si una empresa puede pasar a `estado` sin contradecir las reglas:
 * Identificada = sin contactos; Con contacto = con contactos y sin oportunidad abierta;
 * En proceso = con oportunidad abierta. Cliente y Descartada se pueden marcar siempre.
 * Devuelve el motivo si no puede, o null si puede.
 */
export function impedimentoCambioEstado(datos: DatosCrm, empresa: Empresa, estado: EstadoEmpresa): string | null {
  if (empresa.estado === estado) return "ya está en ese estado";
  const contactos = contactosDeEmpresa(datos, empresa.id).length;
  const abiertas = oportunidadesAbiertasDeEmpresa(datos, empresa.id).length;
  switch (estado) {
    case "Identificada":
      if (contactos > 0) return "ya tiene contactos";
      return abiertas > 0 ? "tiene oportunidades abiertas" : null;
    case "Con contacto":
      if (contactos === 0) return "no tiene contactos";
      return abiertas > 0 ? "tiene oportunidades abiertas" : null;
    case "En proceso":
      return abiertas > 0 ? null : "no tiene oportunidades abiertas";
    case "Cliente":
    case "Descartada":
      return null;
  }
}

/**
 * Descarta empresas: las marca como Descartada, cierra como Perdida sus oportunidades
 * abiertas con el mismo motivo, quita sus tareas pendientes y deja una nota con el motivo.
 */
export function descartarEmpresas(datos: DatosCrm, empresaIds: string[], motivo: MotivoPerdida, detalle = ""): DatosCrm {
  const ids = new Set(empresaIds);
  const nota = detalle.trim() ? `Empresa descartada · ${motivo}: ${detalle.trim()}` : `Empresa descartada · ${motivo}`;
  const notas: Actividad[] = empresaIds.map((empresaId) => ({
    id: nuevoId("act"),
    tipo: "nota",
    fecha: HOY,
    resumen: nota,
    empresaId,
    oportunidadId: "",
    contactoId: "",
  }));
  return {
    ...datos,
    empresas: datos.empresas.map((e) => (ids.has(e.id) ? { ...e, estado: "Descartada", ultimaActividad: HOY } : e)),
    oportunidades: datos.oportunidades.map((o) =>
      ids.has(o.empresaId) && o.estado === "Abierta"
        ? { ...o, estado: "Perdida", etapa: "Perdida", probabilidad: 0, fechaCierre: HOY, motivoPerdida: motivo, ultimaActividad: HOY }
        : o,
    ),
    tareas: datos.tareas.filter((t) => !(ids.has(t.empresaId) && t.estado === "Pendiente")),
    actividades: [...datos.actividades, ...notas],
  };
}

/** Cambia el estado de las empresas que pueden pasar a `estado` (ver impedimentoCambioEstado). Descartada va por descartarEmpresas. */
export function cambiarEstadoEmpresas(datos: DatosCrm, empresaIds: string[], estado: Exclude<EstadoEmpresa, "Descartada">): DatosCrm {
  const ids = new Set(
    empresaIds.filter((id) => {
      const e = empresaPorId(datos, id);
      return e && impedimentoCambioEstado(datos, e, estado) === null;
    }),
  );
  return {
    ...datos,
    empresas: datos.empresas.map((e) => (ids.has(e.id) ? { ...e, estado } : e)),
  };
}

/** Crea una tarea "Buscar contacto" para cada empresa que no tenga una pendiente ni esté descartada. */
export function crearTareasBuscarContacto(datos: DatosCrm, empresaIds: string[], vencimiento: string): { datos: DatosCrm; creadas: number } {
  let resultado = datos;
  let creadas = 0;
  for (const id of empresaIds) {
    const empresa = empresaPorId(resultado, id);
    if (!empresa || empresa.estado === "Descartada" || tieneTareaBuscarContacto(resultado, id)) continue;
    resultado = crearTarea(resultado, {
      titulo: `Buscar contacto en ${empresa.nombre}`,
      tipo: "buscar contacto",
      vencimiento,
      hora: null,
      prioridad: "Media",
      empresaId: id,
      oportunidadId: null,
    });
    creadas += 1;
  }
  return { datos: resultado, creadas };
}

export interface ContactoNuevo {
  empresaId: string;
  nombre: string;
  puesto: string;
  correo: string;
  telefono: string;
  linkedin: string;
}

/** Agrega el contacto, pasa la empresa a "Con contacto" y cierra sus tareas de "buscar contacto". */
export function agregarContacto(datos: DatosCrm, nuevo: ContactoNuevo): DatosCrm {
  const contacto: Contacto = { id: nuevoId("con"), notas: "", ...nuevo };
  return {
    ...datos,
    contactos: [...datos.contactos, contacto],
    empresas: datos.empresas.map((e) =>
      e.id === nuevo.empresaId && e.estado === "Identificada" ? { ...e, estado: "Con contacto", ultimaActividad: HOY } : e,
    ),
    tareas: datos.tareas.map((t) =>
      t.empresaId === nuevo.empresaId && t.tipo === "buscar contacto" && t.estado === "Pendiente"
        ? { ...t, estado: "Hecha", completadaEl: HOY }
        : t,
    ),
  };
}

export interface OportunidadNueva {
  empresaId: string;
  contactoId: string;
  nombre: string;
  servicio: Oportunidad["servicio"];
  valor: number;
  etapa: EtapaAbierta;
  fuente: Oportunidad["fuente"];
}

export function crearOportunidad(datos: DatosCrm, nueva: OportunidadNueva): { datos: DatosCrm; id: string } {
  const oportunidad: Oportunidad = {
    id: nuevoId("opp"),
    ...nueva,
    probabilidad: config.probabilidadPorEtapa[nueva.etapa],
    estado: "Abierta",
    historialEtapas: [{ etapa: nueva.etapa, desde: HOY }],
    fechaCreacion: HOY,
    fechaCierreEstimada: null,
    fechaCierre: null,
    motivoPerdida: null,
    responsable: "Fran",
    propuesta: null,
    ultimaActividad: HOY,
  };
  return {
    id: oportunidad.id,
    datos: {
      ...datos,
      oportunidades: [...datos.oportunidades, oportunidad],
      empresas: datos.empresas.map((e) =>
        e.id === nueva.empresaId && e.estado !== "Cliente" ? { ...e, estado: "En proceso" } : e,
      ),
    },
  };
}
