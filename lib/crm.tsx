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
  EstadoEmpresa,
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
  /** Toda oportunidad abierta nace con su próximo paso. */
  proximoPaso: Omit<NuevaTarea, "empresaId" | "oportunidadId">;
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
        fuente: empresa?.fuente ?? "Contacto directo",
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
        return {
          ...d,
          oportunidades: [...d.oportunidades, oportunidad],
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
    }),
    [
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
