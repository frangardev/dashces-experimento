"use client";

// Estado del CRM en el navegador. Arranca con los JSON de data/ y guarda los cambios
// en localStorage. No hay backend: todo cambio vive aquí.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as semilla from "@/lib/datos";
import type {
  Actividad,
  Contacto,
  Empresa,
  EstadoEmpresa,
  EtapaAbierta,
  EtapaProyecto,
  MotivoPerdida,
  Oportunidad,
  Proyecto,
  Tarea,
} from "@/lib/tipos";

export interface DatosCrm {
  empresas: Empresa[];
  contactos: Contacto[];
  oportunidades: Oportunidad[];
  actividades: Actividad[];
  tareas: Tarea[];
  proyectos: Proyecto[];
}

export type EstadoCarga = "cargando" | "listo" | "error";

const CLAVE = "crm:datos:v1";

function datosIniciales(): DatosCrm {
  // Copia profunda para no mutar los módulos importados.
  return structuredClone({
    empresas: semilla.empresas,
    contactos: semilla.contactos,
    oportunidades: semilla.oportunidades,
    actividades: semilla.actividades,
    tareas: semilla.tareas,
    proyectos: semilla.proyectos,
  });
}

function esDatosValidos(valor: unknown): valor is DatosCrm {
  if (!valor || typeof valor !== "object") return false;
  const v = valor as Record<string, unknown>;
  return ["empresas", "contactos", "oportunidades", "actividades", "tareas"].every((k) => Array.isArray(v[k]));
}

function leerGuardado(): DatosCrm {
  const crudo = window.localStorage.getItem(CLAVE);
  if (crudo === null) return datosIniciales();
  const parsed: unknown = JSON.parse(crudo);
  if (!esDatosValidos(parsed)) throw new Error("Los datos guardados en este navegador están dañados.");
  // Datos guardados antes de que el estado incluyera proyectos.
  if (!Array.isArray((parsed as Partial<DatosCrm>).proyectos)) {
    return { ...parsed, proyectos: structuredClone(semilla.proyectos) };
  }
  return parsed;
}

let contador = 0;
function nuevoId(prefijo: string): string {
  contador += 1;
  return `${prefijo}-${Date.now().toString(36)}${contador}`;
}

const masReciente = (a: string, b: string) => (a > b ? a : b);

export type NuevaTarea = Omit<Tarea, "id" | "estado" | "completadaEl">;
export type NuevaActividad = Omit<Actividad, "id">;
export type NuevaEmpresa = Omit<Empresa, "id" | "estado" | "fechaAlta" | "ultimaActividad">;
export type NuevoContacto = Omit<Contacto, "id">;
export type NuevaOportunidad = Pick<
  Oportunidad,
  "empresaId" | "contactoId" | "nombre" | "servicio" | "valor" | "fuente" | "fechaCierreEstimada" | "responsable"
> & { etapa: Exclude<Oportunidad["etapa"], "Ganada" | "Perdida"> };

interface ValorCrm {
  carga: EstadoCarga;
  error: string | null;
  datos: DatosCrm;
  hoy: string;
  reintentar: () => void;
  restablecer: () => void;
  completarTarea: (id: string) => void;
  reabrirTarea: (id: string) => void;
  posponerTarea: (id: string, fecha: string) => void;
  crearTarea: (tarea: NuevaTarea) => Tarea;
  eliminarTarea: (id: string) => void;
  registrarActividad: (actividad: NuevaActividad) => Actividad;
  /** Quita una actividad y devuelve la "última actividad" de su oportunidad y empresa a los valores previos. */
  eliminarActividad: (id: string, previo: { oportunidad: string; empresa: string }) => void;
  crearEmpresa: (empresa: NuevaEmpresa) => Empresa;
  /** Crea el contacto, pasa la empresa a "Con contacto" y cierra sus tareas "buscar contacto". */
  crearContacto: (contacto: NuevoContacto) => { contacto: Contacto; tareasCerradas: number };
  crearOportunidad: (oportunidad: NuevaOportunidad) => Oportunidad;
  /** Cambia estado (y motivo de descarte) de varias empresas. Sirve también para deshacer. */
  fijarEstadoEmpresas: (cambios: CambioEstadoEmpresa[]) => void;
  /** Pasa una oportunidad abierta a otra etapa abierta con la probabilidad por defecto de esa etapa. */
  moverEtapa: (id: string, etapa: EtapaAbierta) => void;
  /** Cierra como Ganada con el valor final; la empresa pasa a Cliente. Opcionalmente crea el proyecto. */
  ganarOportunidad: (id: string, cierre: { valor: number; proyecto: NuevoProyecto | null }) => Proyecto | null;
  /** Cierra como Perdida con su motivo. Si la empresa ya no tiene oportunidades abiertas, vuelve a Con contacto. */
  perderOportunidad: (id: string, motivo: MotivoPerdida) => void;
  /** Devuelve una oportunidad (y su empresa) a una copia previa y quita el proyecto creado. Sirve para deshacer. */
  restaurarOportunidad: (previo: CopiaOportunidad) => void;
  /** Edita los datos de una oportunidad abierta (no cambia etapa ni estado). */
  editarOportunidad: (id: string, cambios: CambiosOportunidad) => void;
  /** Pasa un proyecto a otra etapa. Al llegar a Entregado, el avance queda en 100%. */
  moverEtapaProyecto: (id: string, etapa: EtapaProyecto) => void;
  /** Devuelve un proyecto a una copia previa. Sirve para deshacer. */
  restaurarProyecto: (previo: Proyecto) => void;
}

export type CambiosOportunidad = Partial<
  Pick<
    Oportunidad,
    | "nombre"
    | "contactoId"
    | "servicio"
    | "valor"
    | "probabilidad"
    | "fuente"
    | "fechaCierreEstimada"
    | "responsable"
    | "propuesta"
    | "notas"
  >
>;

export type NuevoProyecto = Pick<Proyecto, "fechaEntrega">;

export interface CopiaOportunidad {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  proyectoId?: string;
}

export interface CambioEstadoEmpresa {
  id: string;
  estado: EstadoEmpresa;
  motivoDescarte: string | null;
}

const CrmContext = createContext<ValorCrm | null>(null);

const VACIO: DatosCrm = { empresas: [], contactos: [], oportunidades: [], actividades: [], tareas: [], proyectos: [] };

/** Estado de la empresa cuando se cierra una de sus oportunidades (`oportunidades` ya incluye el cierre). */
function estadoTrasCierre(empresa: Empresa, oportunidades: Oportunidad[], ganada: boolean): EstadoEmpresa {
  if (ganada) return "Cliente";
  if (empresa.estado !== "En proceso") return empresa.estado;
  const otraAbierta = oportunidades.some((o) => o.empresaId === empresa.id && o.estado === "Abierta");
  return otraAbierta ? "En proceso" : "Con contacto";
}

export function CrmProvider({ children }: { children: ReactNode }) {
  const hoy = semilla.HOY;
  const [carga, setCarga] = useState<EstadoCarga>("cargando");
  const [error, setError] = useState<string | null>(null);
  const [datos, setDatos] = useState<DatosCrm>(VACIO);

  const cargar = useCallback(() => {
    setCarga("cargando");
    // Lectura asíncrona: el primer render (servidor y cliente) siempre es "cargando".
    Promise.resolve()
      .then(leerGuardado)
      .then((leidos) => {
        setDatos(leidos);
        setError(null);
        setCarga("listo");
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : "No se pudieron leer los datos.");
        setCarga("error");
      });
  }, []);

  useEffect(() => {
    let activo = true;
    Promise.resolve().then(() => {
      if (activo) cargar();
    });
    return () => {
      activo = false;
    };
  }, [cargar]);

  useEffect(() => {
    if (carga !== "listo") return;
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(datos));
    } catch {
      // Sin espacio o almacenamiento bloqueado: los cambios siguen en memoria.
    }
  }, [datos, carga]);

  const restablecer = useCallback(() => {
    try {
      window.localStorage.removeItem(CLAVE);
    } catch {
      // ignorar
    }
    cargar();
  }, [cargar]);

  const actualizarTarea = useCallback((id: string, cambio: (t: Tarea) => Tarea) => {
    setDatos((d) => ({ ...d, tareas: d.tareas.map((t) => (t.id === id ? cambio(t) : t)) }));
  }, []);

  const valor = useMemo<ValorCrm>(
    () => ({
      carga,
      error,
      datos,
      hoy,
      reintentar: cargar,
      restablecer,
      completarTarea: (id) => actualizarTarea(id, (t) => ({ ...t, estado: "Hecha", completadaEl: hoy })),
      reabrirTarea: (id) => actualizarTarea(id, (t) => ({ ...t, estado: "Pendiente", completadaEl: null })),
      posponerTarea: (id, fecha) => actualizarTarea(id, (t) => ({ ...t, vencimiento: fecha })),
      crearTarea: (nueva) => {
        const tarea: Tarea = { ...nueva, id: nuevoId("tar"), estado: "Pendiente", completadaEl: null };
        setDatos((d) => ({ ...d, tareas: [...d.tareas, tarea] }));
        return tarea;
      },
      eliminarTarea: (id) => setDatos((d) => ({ ...d, tareas: d.tareas.filter((t) => t.id !== id) })),
      eliminarActividad: (id, previo) =>
        setDatos((d) => {
          const actividad = d.actividades.find((a) => a.id === id);
          if (!actividad) return d;
          return {
            ...d,
            actividades: d.actividades.filter((a) => a.id !== id),
            oportunidades: d.oportunidades.map((o) =>
              o.id === actividad.oportunidadId ? { ...o, ultimaActividad: previo.oportunidad } : o,
            ),
            empresas: d.empresas.map((e) =>
              e.id === actividad.empresaId ? { ...e, ultimaActividad: previo.empresa } : e,
            ),
          };
        }),
      registrarActividad: (nueva) => {
        const actividad: Actividad = { ...nueva, id: nuevoId("act") };
        setDatos((d) => ({
          ...d,
          actividades: [actividad, ...d.actividades],
          oportunidades: d.oportunidades.map((o) =>
            o.id === actividad.oportunidadId
              ? { ...o, ultimaActividad: masReciente(o.ultimaActividad, actividad.fecha) }
              : o,
          ),
          empresas: d.empresas.map((e) =>
            e.id === actividad.empresaId ? { ...e, ultimaActividad: masReciente(e.ultimaActividad, actividad.fecha) } : e,
          ),
        }));
        return actividad;
      },
      crearEmpresa: (nueva) => {
        const empresa: Empresa = {
          ...nueva,
          id: nuevoId("emp"),
          estado: "Identificada",
          fechaAlta: hoy,
          ultimaActividad: hoy,
        };
        setDatos((d) => ({ ...d, empresas: [empresa, ...d.empresas] }));
        return empresa;
      },
      crearContacto: (nuevo) => {
        const contacto: Contacto = { ...nuevo, id: nuevoId("con") };
        const tareasCerradas = datos.tareas.filter(
          (t) => t.empresaId === nuevo.empresaId && t.estado === "Pendiente" && t.tipo === "buscar contacto",
        ).length;
        setDatos((d) => ({
          ...d,
          contactos: [...d.contactos, contacto],
          empresas: d.empresas.map((e): Empresa =>
            e.id === nuevo.empresaId && e.estado === "Identificada"
              ? { ...e, estado: "Con contacto", ultimaActividad: masReciente(e.ultimaActividad, hoy) }
              : e,
          ),
          tareas: d.tareas.map((t): Tarea =>
            t.empresaId === nuevo.empresaId && t.estado === "Pendiente" && t.tipo === "buscar contacto"
              ? { ...t, estado: "Hecha", completadaEl: hoy }
              : t,
          ),
        }));
        return { contacto, tareasCerradas };
      },
      crearOportunidad: (nueva) => {
        const oportunidad: Oportunidad = {
          ...nueva,
          id: nuevoId("opp"),
          probabilidad: semilla.config.probabilidadPorEtapa[nueva.etapa],
          estado: "Abierta",
          historialEtapas: [{ etapa: nueva.etapa, desde: hoy }],
          fechaCreacion: hoy,
          fechaCierre: null,
          motivoPerdida: null,
          propuesta: null,
          ultimaActividad: hoy,
        };
        setDatos((d) => ({
          ...d,
          oportunidades: [oportunidad, ...d.oportunidades],
          empresas: d.empresas.map((e): Empresa =>
            e.id === nueva.empresaId && e.estado !== "Cliente" ? { ...e, estado: "En proceso" } : e,
          ),
        }));
        return oportunidad;
      },
      fijarEstadoEmpresas: (cambios) => {
        const porId = new Map(cambios.map((c) => [c.id, c]));
        setDatos((d) => ({
          ...d,
          empresas: d.empresas.map((e): Empresa => {
            const cambio = porId.get(e.id);
            return cambio ? { ...e, estado: cambio.estado, motivoDescarte: cambio.motivoDescarte } : e;
          }),
        }));
      },
      moverEtapa: (id, etapa) =>
        setDatos((d) => ({
          ...d,
          oportunidades: d.oportunidades.map((o): Oportunidad =>
            o.id === id && o.estado === "Abierta" && o.etapa !== etapa
              ? {
                  ...o,
                  etapa,
                  probabilidad: semilla.config.probabilidadPorEtapa[etapa],
                  historialEtapas: [...o.historialEtapas, { etapa, desde: hoy }],
                }
              : o,
          ),
        })),
      ganarOportunidad: (id, cierre) => {
        const actual = datos.oportunidades.find((o) => o.id === id);
        const proyecto: Proyecto | null =
          actual && cierre.proyecto
            ? {
                id: nuevoId("pro"),
                nombre: actual.nombre,
                empresaId: actual.empresaId,
                oportunidadId: actual.id,
                valor: cierre.valor,
                etapa: "Arranque",
                fechaInicio: hoy,
                fechaEntrega: cierre.proyecto.fechaEntrega,
                avance: 0,
                responsable: actual.responsable,
              }
            : null;
        setDatos((d) => {
          const oportunidades = d.oportunidades.map((o): Oportunidad =>
            o.id === id && o.estado === "Abierta"
              ? {
                  ...o,
                  valor: cierre.valor,
                  etapa: "Ganada",
                  estado: "Ganada",
                  probabilidad: 100,
                  fechaCierre: hoy,
                  motivoPerdida: null,
                  ultimaActividad: masReciente(o.ultimaActividad, hoy),
                }
              : o,
          );
          const empresaId = oportunidades.find((o) => o.id === id)?.empresaId;
          return {
            ...d,
            oportunidades,
            empresas: d.empresas.map((e): Empresa =>
              e.id === empresaId
                ? { ...e, estado: estadoTrasCierre(e, oportunidades, true), ultimaActividad: masReciente(e.ultimaActividad, hoy) }
                : e,
            ),
            proyectos: proyecto ? [proyecto, ...d.proyectos] : d.proyectos,
          };
        });
        return proyecto;
      },
      perderOportunidad: (id, motivo) =>
        setDatos((d) => {
          const oportunidades = d.oportunidades.map((o): Oportunidad =>
            o.id === id && o.estado === "Abierta"
              ? {
                  ...o,
                  etapa: "Perdida",
                  estado: "Perdida",
                  probabilidad: 0,
                  fechaCierre: hoy,
                  motivoPerdida: motivo,
                }
              : o,
          );
          const empresaId = oportunidades.find((o) => o.id === id)?.empresaId;
          return {
            ...d,
            oportunidades,
            empresas: d.empresas.map((e): Empresa =>
              e.id === empresaId ? { ...e, estado: estadoTrasCierre(e, oportunidades, false) } : e,
            ),
          };
        }),
      restaurarOportunidad: (previo) =>
        setDatos((d) => {
          const empresa = previo.empresa;
          return {
            ...d,
            oportunidades: d.oportunidades.map((o) => (o.id === previo.oportunidad.id ? previo.oportunidad : o)),
            empresas: empresa ? d.empresas.map((e) => (e.id === empresa.id ? empresa : e)) : d.empresas,
            proyectos: previo.proyectoId ? d.proyectos.filter((p) => p.id !== previo.proyectoId) : d.proyectos,
          };
        }),
      editarOportunidad: (id, cambios) =>
        setDatos((d) => ({
          ...d,
          oportunidades: d.oportunidades.map((o): Oportunidad =>
            o.id === id && o.estado === "Abierta" ? { ...o, ...cambios } : o,
          ),
        })),
      moverEtapaProyecto: (id, etapa) =>
        setDatos((d) => ({
          ...d,
          proyectos: d.proyectos.map((p): Proyecto =>
            p.id === id && p.etapa !== etapa
              ? { ...p, etapa, avance: etapa === "Entregado" ? 100 : p.avance }
              : p,
          ),
        })),
      restaurarProyecto: (previo) =>
        setDatos((d) => ({
          ...d,
          proyectos: d.proyectos.map((p) => (p.id === previo.id ? previo : p)),
        })),
    }),
    [carga, error, datos, hoy, cargar, restablecer, actualizarTarea],
  );

  return <CrmContext.Provider value={valor}>{children}</CrmContext.Provider>;
}

export function useCrm(): ValorCrm {
  const valor = useContext(CrmContext);
  if (!valor) throw new Error("useCrm debe usarse dentro de CrmProvider");
  return valor;
}
