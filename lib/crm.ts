// Reglas y cambios del CRM como funciones puras sobre DatosCrm.

import { HOY, config } from "@/lib/datos";
import { nuevoId, type DatosCrm } from "@/lib/estado";
import { diasEntre } from "@/lib/fechas";
import { moneda } from "@/lib/formato";
import type {
  Actividad,
  Contacto,
  Empresa,
  EstadoEmpresa,
  EtapaAbierta,
  MotivoPerdida,
  Oportunidad,
  Prioridad,
  Proyecto,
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
  return agregarContactoConId(datos, nuevo).datos;
}

/** Igual que agregarContacto, pero también devuelve el id del contacto creado. */
export function agregarContactoConId(datos: DatosCrm, nuevo: ContactoNuevo): { datos: DatosCrm; id: string } {
  const contacto: Contacto = { id: nuevoId("con"), notas: "", ...nuevo };
  return { id: contacto.id, datos: agregarContactoInterno(datos, contacto, nuevo) };
}

function agregarContactoInterno(datos: DatosCrm, contacto: Contacto, nuevo: ContactoNuevo): DatosCrm {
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
  fechaCierreEstimada?: string | null;
}

export function crearOportunidad(datos: DatosCrm, nueva: OportunidadNueva): { datos: DatosCrm; id: string } {
  const { fechaCierreEstimada = null, ...resto } = nueva;
  const oportunidad: Oportunidad = {
    id: nuevoId("opp"),
    ...resto,
    probabilidad: config.probabilidadPorEtapa[nueva.etapa],
    estado: "Abierta",
    historialEtapas: [{ etapa: nueva.etapa, desde: HOY }],
    fechaCreacion: HOY,
    fechaCierreEstimada: fechaCierreEstimada || null,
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

// ---------- pipeline ----------

/** Días que lleva la oportunidad en su etapa actual. */
export function diasEnEtapa(o: Oportunidad, hoy: string = HOY): number {
  const entrada = [...o.historialEtapas].reverse().find((h) => h.etapa === o.etapa);
  return Math.max(0, diasEntre(entrada?.desde ?? o.fechaCreacion, hoy));
}

/** Días sin actividad registrada. */
export function diasSinActividad(o: Oportunidad, hoy: string = HOY): number {
  return Math.max(0, diasEntre(o.ultimaActividad, hoy));
}

/** Estancada: más de `config.diasParaEstancada` días sin actividad. */
export function estaEstancada(o: Oportunidad, hoy: string = HOY): boolean {
  return o.estado === "Abierta" && diasSinActividad(o, hoy) > config.diasParaEstancada;
}

/** Tareas pendientes de una oportunidad (se quitan al cerrarla). */
export function tareasPendientesDe(datos: DatosCrm, oportunidadId: string): Tarea[] {
  return datos.tareas.filter((t) => t.estado === "Pendiente" && t.oportunidadId === oportunidadId);
}

/** Cambia la etapa de una oportunidad abierta y le asigna la probabilidad por defecto de esa etapa. */
export function moverOportunidad(datos: DatosCrm, id: string, etapa: EtapaAbierta): DatosCrm {
  return {
    ...datos,
    oportunidades: datos.oportunidades.map((o) =>
      o.id === id && o.estado === "Abierta" && o.etapa !== etapa
        ? {
            ...o,
            etapa,
            probabilidad: config.probabilidadPorEtapa[etapa],
            historialEtapas: [...o.historialEtapas, { etapa, desde: HOY }],
          }
        : o,
    ),
  };
}

/**
 * Días que la oportunidad pasó en cada etapa abierta, según su historial. La última etapa
 * cuenta hasta la fecha de cierre (si está cerrada) o hasta hoy. Si volvió a una etapa, se suman.
 * Las etapas por las que no pasó no aparecen en el mapa.
 */
export function diasPorEtapa(o: Oportunidad, hoy: string = HOY): Map<EtapaAbierta, number> {
  const dias = new Map<EtapaAbierta, number>();
  const fin = o.fechaCierre ?? hoy;
  o.historialEtapas.forEach((h, i) => {
    const hasta = o.historialEtapas[i + 1]?.desde ?? fin;
    dias.set(h.etapa, (dias.get(h.etapa) ?? 0) + Math.max(0, diasEntre(h.desde, hasta)));
  });
  return dias;
}

export interface CambiosOportunidad {
  nombre: string;
  contactoId: string;
  servicio: Oportunidad["servicio"];
  fuente: Oportunidad["fuente"];
  valor: number;
  probabilidad: number;
  fechaCierreEstimada: string | null;
  responsable: string;
  propuesta: Oportunidad["propuesta"];
  notas: string;
}

/** Edita los datos de una oportunidad abierta (no cambia etapa ni estado). */
export function editarOportunidad(datos: DatosCrm, id: string, cambios: CambiosOportunidad): DatosCrm {
  return {
    ...datos,
    oportunidades: datos.oportunidades.map((o) => (o.id === id && o.estado === "Abierta" ? { ...o, ...cambios } : o)),
  };
}

function notaDeCierre(o: Oportunidad, resumen: string): Actividad {
  return {
    id: nuevoId("act"),
    tipo: "nota",
    fecha: HOY,
    resumen,
    empresaId: o.empresaId,
    oportunidadId: o.id,
    contactoId: o.contactoId,
  };
}

/**
 * Marca una oportunidad abierta como Perdida con su motivo: quita sus tareas pendientes, deja una nota
 * y, si la empresa ya no tiene otras oportunidades abiertas, la regresa de "En proceso" a "Con contacto".
 */
export function perderOportunidad(datos: DatosCrm, id: string, motivo: MotivoPerdida, detalle = ""): DatosCrm {
  const o = oportunidadPorId(datos, id);
  if (!o || o.estado !== "Abierta") return datos;
  const otrasAbiertas = datos.oportunidades.some((x) => x.empresaId === o.empresaId && x.estado === "Abierta" && x.id !== id);
  const resumen = detalle.trim() ? `Oportunidad perdida · ${motivo}: ${detalle.trim()}` : `Oportunidad perdida · ${motivo}`;
  return {
    ...datos,
    oportunidades: datos.oportunidades.map((x) =>
      x.id === id
        ? { ...x, estado: "Perdida", etapa: "Perdida", probabilidad: 0, fechaCierre: HOY, motivoPerdida: motivo, ultimaActividad: HOY }
        : x,
    ),
    empresas: datos.empresas.map((e) =>
      e.id === o.empresaId
        ? { ...e, ultimaActividad: HOY, estado: !otrasAbiertas && e.estado === "En proceso" ? "Con contacto" : e.estado }
        : e,
    ),
    tareas: datos.tareas.filter((t) => !(t.estado === "Pendiente" && t.oportunidadId === id)),
    actividades: [...datos.actividades, notaDeCierre(o, resumen)],
  };
}

// ---------- proyectos ----------

/** Días que faltan para la entrega (negativo si ya venció). */
export function diasParaEntrega(p: Proyecto, hoy: string = HOY): number {
  return diasEntre(hoy, p.fechaEntrega);
}

/**
 * Alerta de entrega de un proyecto sin entregar: "vencida" si la fecha ya pasó,
 * "proxima" si vence en menos de 7 días, o null.
 */
export function alertaEntrega(p: Proyecto, hoy: string = HOY): "vencida" | "proxima" | null {
  if (p.etapa === "Entregado") return null;
  const dias = diasParaEntrega(p, hoy);
  if (dias < 0) return "vencida";
  return dias < 7 ? "proxima" : null;
}

/** Cambia la etapa de un proyecto. Al pasar a Entregado, su avance queda en 100%. */
export function moverProyecto(datos: DatosCrm, id: string, etapa: Proyecto["etapa"]): DatosCrm {
  return {
    ...datos,
    proyectos: datos.proyectos.map((p) =>
      p.id === id && p.etapa !== etapa ? { ...p, etapa, avance: etapa === "Entregado" ? 100 : p.avance } : p,
    ),
  };
}

export interface ProyectoNuevo {
  nombre: string;
  fechaEntrega: string;
}

/**
 * Marca una oportunidad abierta como Ganada con su valor final: la empresa pasa a Cliente,
 * se quitan sus tareas pendientes, queda una nota y, si se pide, nace el proyecto en Arranque.
 */
export function ganarOportunidad(datos: DatosCrm, id: string, valorFinal: number, proyecto: ProyectoNuevo | null): DatosCrm {
  const o = oportunidadPorId(datos, id);
  if (!o || o.estado !== "Abierta") return datos;
  const nuevo: Proyecto | null = proyecto
    ? {
        id: nuevoId("pro"),
        nombre: proyecto.nombre,
        empresaId: o.empresaId,
        oportunidadId: o.id,
        valor: valorFinal,
        etapa: "Arranque",
        fechaInicio: HOY,
        fechaEntrega: proyecto.fechaEntrega,
        avance: 0,
        responsable: o.responsable,
      }
    : null;
  return {
    ...datos,
    oportunidades: datos.oportunidades.map((x) =>
      x.id === id
        ? { ...x, estado: "Ganada", etapa: "Ganada", probabilidad: 100, valor: valorFinal, fechaCierre: HOY, ultimaActividad: HOY }
        : x,
    ),
    empresas: datos.empresas.map((e) => (e.id === o.empresaId ? { ...e, estado: "Cliente", ultimaActividad: HOY } : e)),
    tareas: datos.tareas.filter((t) => !(t.estado === "Pendiente" && t.oportunidadId === id)),
    actividades: [...datos.actividades, notaDeCierre(o, `Oportunidad ganada · ${moneda(valorFinal)}`)],
    proyectos: nuevo ? [...datos.proyectos, nuevo] : datos.proyectos,
  };
}
