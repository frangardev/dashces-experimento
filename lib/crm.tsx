"use client";

// Estado del CRM en el navegador. Arranca con los archivos de data/ y guarda
// los cambios en localStorage para que sobrevivan a una recarga.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  Actividad,
  Config,
  Contacto,
  Empresa,
  Fuente,
  Oportunidad,
  Prioridad,
  Proyecto,
  Servicio,
  Tarea,
  TipoActividad,
  TipoTarea,
  EtapaAbierta,
  EtapaProyecto,
  EstadoEmpresa,
  MotivoPerdida,
} from "@/lib/tipos";

export interface DatosCrm {
  empresas: Empresa[];
  contactos: Contacto[];
  oportunidades: Oportunidad[];
  proyectos: Proyecto[];
  actividades: Actividad[];
  tareas: Tarea[];
}

type Carga =
  | { estado: "cargando" }
  | { estado: "error"; mensaje: string }
  | { estado: "listo"; datos: DatosCrm };

const CLAVE_ALMACEN = "crm:datos:v1";

async function cargarDatos(): Promise<DatosCrm> {
  const guardado = window.localStorage.getItem(CLAVE_ALMACEN);
  if (guardado) {
    try {
      const datos = JSON.parse(guardado) as DatosCrm;
      if (Array.isArray(datos.tareas) && Array.isArray(datos.empresas)) return datos;
    } catch {
      // Datos guardados ilegibles: se vuelve a los archivos de data/.
    }
    window.localStorage.removeItem(CLAVE_ALMACEN);
  }
  const [empresas, contactos, oportunidades, proyectos, actividades, tareas] = await Promise.all([
    import("@/data/empresas.json"),
    import("@/data/contactos.json"),
    import("@/data/oportunidades.json"),
    import("@/data/proyectos.json"),
    import("@/data/actividades.json"),
    import("@/data/tareas.json"),
  ]);
  return {
    empresas: empresas.default as Empresa[],
    contactos: contactos.default as Contacto[],
    oportunidades: oportunidades.default as Oportunidad[],
    proyectos: proyectos.default as Proyecto[],
    actividades: actividades.default as Actividad[],
    tareas: tareas.default as Tarea[],
  };
}

function nuevoId(prefijo: string): string {
  return `${prefijo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export interface NuevaTarea {
  titulo: string;
  tipo: TipoTarea;
  vencimiento: string;
  hora?: string | null;
  prioridad: Prioridad;
  empresaId: string;
  oportunidadId: string | null;
}

export interface NuevaActividad {
  tipo: TipoActividad;
  resumen: string;
  fecha: string;
  empresaId: string;
  oportunidadId: string | null;
  contactoId?: string | null;
}

export interface NuevaEmpresa {
  nombre: string;
  sitioWeb: string;
  industria: string;
  fuente: Fuente;
  porQueEncaja: string;
  tamano?: string;
  pais?: string;
  senalDeCompra?: string | null;
}

/** Cambio manual de estado de una empresa (lote, descartar o deshacer). */
export interface CambioEstadoEmpresa {
  empresaId: string;
  estado: EstadoEmpresa;
  /** Obligatorio al descartar; se borra al salir de Descartada. */
  motivoDescarte?: string | null;
}

export interface NuevoContacto {
  empresaId: string;
  nombre: string;
  puesto: string;
  correo: string;
  telefono: string;
}

export interface NuevaOportunidad {
  empresaId: string;
  contactoId: string;
  servicio: Servicio;
  valor: number;
  etapa: EtapaAbierta;
  fechaCierreEstimada: string | null;
  /** Por defecto, la fuente de la empresa. */
  fuente?: Fuente;
  /** Toda oportunidad abierta nace con su próximo paso. */
  proximoPaso: Omit<NuevaTarea, "empresaId" | "oportunidadId">;
}

export interface GanarOportunidad {
  oportunidadId: string;
  valorFinal: number;
  /** Si viene, se crea el proyecto en Arranque. */
  proyecto: { nombre: string; fechaEntrega: string } | null;
}

export interface PerderOportunidad {
  oportunidadId: string;
  motivo: MotivoPerdida;
  /** Quita las tareas pendientes de la oportunidad para que no sigan en Hoy. */
  quitarTareas: boolean;
}

/** Campos editables de una oportunidad abierta. */
export type EdicionOportunidad = Partial<
  Pick<
    Oportunidad,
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

/** Estado anterior de una oportunidad y su empresa, para deshacer un cambio. */
export interface Instantanea {
  oportunidad: Oportunidad;
  estadoEmpresa: EstadoEmpresa | undefined;
}

interface CrmContexto {
  carga: Carga;
  config: Config;
  hoy: string;
  reintentar: () => void;
  completarTarea: (id: string) => void;
  reabrirTarea: (id: string) => void;
  posponerTarea: (id: string, fecha: string) => void;
  crearTarea: (tarea: NuevaTarea) => Tarea;
  registrarActividad: (actividad: NuevaActividad) => void;
  crearEmpresa: (empresa: NuevaEmpresa) => Empresa;
  cambiarEstadoEmpresas: (cambios: CambioEstadoEmpresa[]) => void;
  crearContacto: (contacto: NuevoContacto) => Contacto;
  crearOportunidad: (oportunidad: NuevaOportunidad) => Oportunidad;
  /** Cambia de etapa abierta y asigna la probabilidad por defecto de la etapa. */
  moverOportunidad: (id: string, etapa: EtapaAbierta) => Instantanea | null;
  /** Edita los datos de una oportunidad abierta. Devuelve la instantánea previa para deshacer. */
  editarOportunidad: (id: string, cambios: EdicionOportunidad) => Instantanea | null;
  ganarOportunidad: (datos: GanarOportunidad) => Proyecto | null;
  perderOportunidad: (datos: PerderOportunidad) => void;
  /** Deshace un cambio con la instantánea que devolvió. */
  restaurarOportunidad: (instantanea: Instantanea) => void;
  /** Cambia la etapa de un proyecto. Al entregarlo, el avance pasa a 100%. Devuelve el proyecto previo para deshacer. */
  moverProyecto: (id: string, etapa: EtapaProyecto) => Proyecto | null;
  /** Deshace un cambio de proyecto con el proyecto previo. */
  restaurarProyecto: (proyecto: Proyecto) => void;
}

/** Estado de la empresa cuando se queda sin oportunidades abiertas. */
function estadoSinAbiertas(datos: DatosCrm, empresaId: string): EstadoEmpresa {
  if (datos.oportunidades.some((o) => o.empresaId === empresaId && o.estado === "Ganada")) return "Cliente";
  if (datos.contactos.some((c) => c.empresaId === empresaId)) return "Con contacto";
  return "Identificada";
}

const Contexto = createContext<CrmContexto | null>(null);

export function CrmProvider({ config, children }: { config: Config; children: ReactNode }) {
  const [carga, setCarga] = useState<Carga>({ estado: "cargando" });
  const [intento, setIntento] = useState(0);
  const hoy = config.hoy;

  useEffect(() => {
    let vigente = true;
    cargarDatos()
      .then((datos) => vigente && setCarga({ estado: "listo", datos }))
      .catch((error: unknown) =>
        vigente &&
        setCarga({
          estado: "error",
          mensaje: error instanceof Error ? error.message : "Error desconocido",
        }),
      );
    return () => {
      vigente = false;
    };
  }, [intento]);

  useEffect(() => {
    if (carga.estado !== "listo") return;
    try {
      window.localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(carga.datos));
    } catch {
      // Sin espacio o almacenamiento bloqueado: los cambios viven solo en memoria.
    }
  }, [carga]);

  const reintentar = useCallback(() => {
    setCarga({ estado: "cargando" });
    setIntento((n) => n + 1);
  }, []);

  const actualizar = useCallback((cambio: (datos: DatosCrm) => DatosCrm) => {
    setCarga((actual) =>
      actual.estado === "listo" ? { estado: "listo", datos: cambio(actual.datos) } : actual,
    );
  }, []);

  const tocarActividad = useCallback(
    (datos: DatosCrm, empresaId: string, oportunidadId: string | null, fecha: string): DatosCrm => ({
      ...datos,
      empresas: datos.empresas.map((e) =>
        e.id === empresaId && e.ultimaActividad < fecha ? { ...e, ultimaActividad: fecha } : e,
      ),
      oportunidades: datos.oportunidades.map((o) =>
        o.id === oportunidadId && o.ultimaActividad < fecha ? { ...o, ultimaActividad: fecha } : o,
      ),
    }),
    [],
  );

  const completarTarea = useCallback(
    (id: string) =>
      actualizar((d) => ({
        ...d,
        tareas: d.tareas.map((t) => (t.id === id ? { ...t, estado: "Hecha", completadaEl: hoy } : t)),
      })),
    [actualizar, hoy],
  );

  const reabrirTarea = useCallback(
    (id: string) =>
      actualizar((d) => ({
        ...d,
        tareas: d.tareas.map((t) => (t.id === id ? { ...t, estado: "Pendiente", completadaEl: null } : t)),
      })),
    [actualizar],
  );

  const posponerTarea = useCallback(
    (id: string, fecha: string) =>
      actualizar((d) => ({
        ...d,
        tareas: d.tareas.map((t) => (t.id === id ? { ...t, vencimiento: fecha } : t)),
      })),
    [actualizar],
  );

  const crearTarea = useCallback(
    (nueva: NuevaTarea) => {
      const tarea: Tarea = {
        id: nuevoId("tar"),
        titulo: nueva.titulo,
        tipo: nueva.tipo,
        vencimiento: nueva.vencimiento,
        hora: nueva.hora ?? null,
        prioridad: nueva.prioridad,
        estado: "Pendiente",
        completadaEl: null,
        oportunidadId: nueva.oportunidadId,
        empresaId: nueva.empresaId,
      };
      actualizar((d) => ({ ...d, tareas: [...d.tareas, tarea] }));
      return tarea;
    },
    [actualizar],
  );

  const registrarActividad = useCallback(
    (nueva: NuevaActividad) =>
      actualizar((d) => {
        const oportunidad = d.oportunidades.find((o) => o.id === nueva.oportunidadId);
        const contactoId =
          nueva.contactoId ??
          oportunidad?.contactoId ??
          d.contactos.find((c) => c.empresaId === nueva.empresaId)?.id ??
          "";
        const actividad: Actividad = {
          id: nuevoId("act"),
          tipo: nueva.tipo,
          fecha: nueva.fecha,
          resumen: nueva.resumen,
          oportunidadId: nueva.oportunidadId ?? "",
          empresaId: nueva.empresaId,
          contactoId,
        };
        return tocarActividad(
          { ...d, actividades: [actividad, ...d.actividades] },
          nueva.empresaId,
          nueva.oportunidadId,
          nueva.fecha,
        );
      }),
    [actualizar, tocarActividad],
  );

  const crearEmpresa = useCallback(
    (nueva: NuevaEmpresa) => {
      const empresa: Empresa = {
        id: nuevoId("emp"),
        nombre: nueva.nombre,
        sitioWeb: nueva.sitioWeb,
        industria: nueva.industria,
        tamano: nueva.tamano ?? "",
        pais: nueva.pais || "MX",
        fuente: nueva.fuente,
        estado: "Identificada",
        porQueEncaja: nueva.porQueEncaja,
        senalDeCompra: nueva.senalDeCompra || null,
        fechaAlta: hoy,
        responsable: "Fran",
        ultimaActividad: hoy,
      };
      actualizar((d) => ({ ...d, empresas: [...d.empresas, empresa] }));
      return empresa;
    },
    [actualizar, hoy],
  );

  const cambiarEstadoEmpresas = useCallback(
    (cambios: CambioEstadoEmpresa[]) => {
      const porId = new Map(cambios.map((c) => [c.empresaId, c]));
      actualizar((d) => ({
        ...d,
        empresas: d.empresas.map((e) => {
          const cambio = porId.get(e.id);
          if (!cambio) return e;
          return {
            ...e,
            estado: cambio.estado,
            motivoDescarte: cambio.estado === "Descartada" ? (cambio.motivoDescarte ?? null) : null,
          };
        }),
      }));
    },
    [actualizar],
  );

  const crearContacto = useCallback(
    (nuevo: NuevoContacto) => {
      const contacto: Contacto = {
        id: nuevoId("con"),
        empresaId: nuevo.empresaId,
        nombre: nuevo.nombre,
        puesto: nuevo.puesto,
        correo: nuevo.correo,
        telefono: nuevo.telefono,
        linkedin: "",
        notas: "",
      };
      actualizar((d) => ({
        ...d,
        contactos: [...d.contactos, contacto],
        // Identificada → Con contacto. Los demás estados no cambian.
        empresas: d.empresas.map((e) =>
          e.id === nuevo.empresaId && e.estado === "Identificada" ? { ...e, estado: "Con contacto" } : e,
        ),
      }));
      return contacto;
    },
    [actualizar],
  );

  const crearOportunidad = useCallback(
    (nueva: NuevaOportunidad) => {
      const empresa =
        carga.estado === "listo" ? carga.datos.empresas.find((e) => e.id === nueva.empresaId) : undefined;
      const oportunidad: Oportunidad = {
        id: nuevoId("opp"),
        empresaId: nueva.empresaId,
        contactoId: nueva.contactoId,
        nombre: `${nueva.servicio} · ${empresa?.nombre ?? ""}`,
        servicio: nueva.servicio,
        valor: nueva.valor,
        probabilidad: config.probabilidadPorEtapa[nueva.etapa],
        etapa: nueva.etapa,
        estado: "Abierta",
        fuente: nueva.fuente ?? empresa?.fuente ?? "Contacto directo",
        historialEtapas: [{ etapa: nueva.etapa, desde: hoy }],
        fechaCreacion: hoy,
        fechaCierreEstimada: nueva.fechaCierreEstimada,
        fechaCierre: null,
        motivoPerdida: null,
        responsable: "Fran",
        propuesta: null,
        ultimaActividad: hoy,
      };
      const tarea: Tarea = {
        id: nuevoId("tar"),
        ...nueva.proximoPaso,
        hora: nueva.proximoPaso.hora ?? null,
        estado: "Pendiente",
        completadaEl: null,
        oportunidadId: oportunidad.id,
        empresaId: nueva.empresaId,
      };
      actualizar((d) => {
        // La empresa pudo crearse en el mismo paso: el nombre sale de los datos al aplicar el cambio.
        const nombreEmpresa = d.empresas.find((e) => e.id === nueva.empresaId)?.nombre ?? "";
        return {
          ...d,
          oportunidades: [...d.oportunidades, { ...oportunidad, nombre: `${nueva.servicio} · ${nombreEmpresa}` }],
          tareas: [...d.tareas, tarea],
          empresas: d.empresas.map((e) =>
            e.id === nueva.empresaId && (e.estado === "Identificada" || e.estado === "Con contacto")
              ? { ...e, estado: "En proceso" }
              : e,
          ),
        };
      });
      return oportunidad;
    },
    [actualizar, carga, config.probabilidadPorEtapa, hoy],
  );

  const instantanea = useCallback(
    (id: string): Instantanea | null => {
      if (carga.estado !== "listo") return null;
      const oportunidad = carga.datos.oportunidades.find((o) => o.id === id);
      if (!oportunidad) return null;
      const estadoEmpresa = carga.datos.empresas.find((e) => e.id === oportunidad.empresaId)?.estado;
      return { oportunidad, estadoEmpresa };
    },
    [carga],
  );

  const moverOportunidad = useCallback(
    (id: string, etapa: EtapaAbierta) => {
      const previa = instantanea(id);
      if (!previa || previa.oportunidad.estado !== "Abierta" || previa.oportunidad.etapa === etapa) return null;
      actualizar((d) => ({
        ...d,
        oportunidades: d.oportunidades.map((o) =>
          o.id === id && o.estado === "Abierta"
            ? {
                ...o,
                etapa,
                probabilidad: config.probabilidadPorEtapa[etapa],
                historialEtapas: [...o.historialEtapas, { etapa, desde: hoy }],
              }
            : o,
        ),
      }));
      return previa;
    },
    [actualizar, config.probabilidadPorEtapa, hoy, instantanea],
  );

  const editarOportunidad = useCallback(
    (id: string, cambios: EdicionOportunidad) => {
      const previa = instantanea(id);
      if (!previa || previa.oportunidad.estado !== "Abierta") return null;
      actualizar((d) => ({
        ...d,
        oportunidades: d.oportunidades.map((o) => (o.id === id && o.estado === "Abierta" ? { ...o, ...cambios } : o)),
      }));
      return previa;
    },
    [actualizar, instantanea],
  );

  const ganarOportunidad = useCallback(
    ({ oportunidadId, valorFinal, proyecto: datosProyecto }: GanarOportunidad) => {
      const previa = instantanea(oportunidadId);
      if (!previa || previa.oportunidad.estado !== "Abierta") return null;
      const proyecto: Proyecto | null = datosProyecto
        ? {
            id: nuevoId("pro"),
            nombre: datosProyecto.nombre,
            empresaId: previa.oportunidad.empresaId,
            oportunidadId,
            valor: valorFinal,
            etapa: "Arranque",
            fechaInicio: hoy,
            fechaEntrega: datosProyecto.fechaEntrega,
            avance: 0,
            responsable: previa.oportunidad.responsable,
          }
        : null;
      actualizar((d) => ({
        ...d,
        oportunidades: d.oportunidades.map((o) =>
          o.id === oportunidadId
            ? {
                ...o,
                valor: valorFinal,
                etapa: "Ganada",
                estado: "Ganada",
                probabilidad: 100,
                fechaCierre: hoy,
                motivoPerdida: null,
              }
            : o,
        ),
        proyectos: proyecto ? [...d.proyectos, proyecto] : d.proyectos,
        empresas: d.empresas.map((e) => (e.id === previa.oportunidad.empresaId ? { ...e, estado: "Cliente" } : e)),
      }));
      return proyecto;
    },
    [actualizar, hoy, instantanea],
  );

  const perderOportunidad = useCallback(
    ({ oportunidadId, motivo, quitarTareas }: PerderOportunidad) => {
      const previa = instantanea(oportunidadId);
      if (!previa || previa.oportunidad.estado !== "Abierta") return;
      const empresaId = previa.oportunidad.empresaId;
      actualizar((d) => {
        const oportunidades = d.oportunidades.map((o) =>
          o.id === oportunidadId
            ? {
                ...o,
                etapa: "Perdida" as const,
                estado: "Perdida" as const,
                probabilidad: 0,
                fechaCierre: hoy,
                motivoPerdida: motivo,
              }
            : o,
        );
        const sigueEnProceso = oportunidades.some((o) => o.empresaId === empresaId && o.estado === "Abierta");
        const siguiente = { ...d, oportunidades };
        return {
          ...siguiente,
          tareas: quitarTareas
            ? d.tareas.filter((t) => !(t.oportunidadId === oportunidadId && t.estado === "Pendiente"))
            : d.tareas,
          empresas: d.empresas.map((e) =>
            e.id === empresaId && e.estado === "En proceso" && !sigueEnProceso
              ? { ...e, estado: estadoSinAbiertas(siguiente, empresaId) }
              : e,
          ),
        };
      });
    },
    [actualizar, hoy, instantanea],
  );

  const restaurarOportunidad = useCallback(
    ({ oportunidad, estadoEmpresa }: Instantanea) =>
      actualizar((d) => ({
        ...d,
        oportunidades: d.oportunidades.map((o) => (o.id === oportunidad.id ? oportunidad : o)),
        empresas: d.empresas.map((e) =>
          e.id === oportunidad.empresaId && estadoEmpresa ? { ...e, estado: estadoEmpresa } : e,
        ),
      })),
    [actualizar],
  );

  const moverProyecto = useCallback(
    (id: string, etapa: EtapaProyecto) => {
      if (carga.estado !== "listo") return null;
      const previo = carga.datos.proyectos.find((p) => p.id === id);
      if (!previo || previo.etapa === etapa) return null;
      actualizar((d) => ({
        ...d,
        proyectos: d.proyectos.map((p) =>
          p.id === id ? { ...p, etapa, avance: etapa === "Entregado" ? 100 : p.avance } : p,
        ),
      }));
      return previo;
    },
    [actualizar, carga],
  );

  const restaurarProyecto = useCallback(
    (proyecto: Proyecto) =>
      actualizar((d) => ({
        ...d,
        proyectos: d.proyectos.map((p) => (p.id === proyecto.id ? proyecto : p)),
      })),
    [actualizar],
  );

  const valor = useMemo<CrmContexto>(
    () => ({
      carga,
      config,
      hoy,
      reintentar,
      completarTarea,
      reabrirTarea,
      posponerTarea,
      crearTarea,
      registrarActividad,
      crearEmpresa,
      cambiarEstadoEmpresas,
      crearContacto,
      crearOportunidad,
      moverOportunidad,
      editarOportunidad,
      ganarOportunidad,
      perderOportunidad,
      restaurarOportunidad,
      moverProyecto,
      restaurarProyecto,
    }),
    [
      moverProyecto,
      restaurarProyecto,
      moverOportunidad,
      editarOportunidad,
      ganarOportunidad,
      perderOportunidad,
      restaurarOportunidad,
      cambiarEstadoEmpresas,
      carga,
      config,
      hoy,
      reintentar,
      completarTarea,
      reabrirTarea,
      posponerTarea,
      crearTarea,
      registrarActividad,
      crearEmpresa,
      crearContacto,
      crearOportunidad,
    ],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useCrm(): CrmContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useCrm debe usarse dentro de <CrmProvider>.");
  return contexto;
}

/** Datos ya cargados, o `null` mientras cargan o si hubo un error. */
export function useDatos(): DatosCrm | null {
  const { carga } = useCrm();
  return carga.estado === "listo" ? carga.datos : null;
}
