"use client";

// Estado del CRM en el navegador. Arranca con los datos de data/ y guarda los
// cambios en localStorage. No hay backend.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  actividades as actividadesIniciales,
  config,
  contactos as contactosIniciales,
  empresas as empresasIniciales,
  HOY,
  oportunidades as oportunidadesIniciales,
  proyectos as proyectosIniciales,
  tareas as tareasIniciales,
} from "@/lib/datos";
import type {
  Actividad,
  Contacto,
  Empresa,
  EstadoEmpresa,
  EtapaAbierta,
  EtapaProyecto,
  Fuente,
  MotivoPerdida,
  Oportunidad,
  Prioridad,
  Proyecto,
  Servicio,
  Tarea,
  TipoActividad,
  TipoTarea,
} from "@/lib/tipos";

export interface DatosCRM {
  empresas: Empresa[];
  contactos: Contacto[];
  oportunidades: Oportunidad[];
  proyectos: Proyecto[];
  actividades: Actividad[];
  tareas: Tarea[];
}

export type EstadoCarga = "cargando" | "listo" | "error";

const CLAVE = "crm-estado-v1";

function datosIniciales(): DatosCRM {
  return structuredClone({
    empresas: empresasIniciales,
    contactos: contactosIniciales,
    oportunidades: oportunidadesIniciales,
    proyectos: proyectosIniciales,
    actividades: actividadesIniciales,
    tareas: tareasIniciales,
  });
}

function esDatosCRM(valor: unknown): valor is DatosCRM {
  if (!valor || typeof valor !== "object") return false;
  const v = valor as Record<string, unknown>;
  return ["empresas", "contactos", "oportunidades", "proyectos", "actividades", "tareas"].every((k) =>
    Array.isArray(v[k]),
  );
}

type Lectura = { ok: true; datos: DatosCRM | null } | { ok: false };

/** Lee los cambios guardados en este navegador. `datos: null` si no hay nada guardado. */
async function leerGuardado(): Promise<Lectura> {
  try {
    const guardado = window.localStorage.getItem(CLAVE);
    if (!guardado) return { ok: true, datos: null };
    const leido: unknown = JSON.parse(guardado);
    return esDatosCRM(leido) ? { ok: true, datos: leido } : { ok: false };
  } catch {
    return { ok: false };
  }
}

function nuevoId(prefijo: string): string {
  return `${prefijo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export interface NuevaTareaDatos {
  titulo: string;
  tipo: TipoTarea;
  vencimiento: string;
  hora?: string | null;
  prioridad: Prioridad;
  oportunidadId: string | null;
  empresaId: string;
}

export interface NuevaActividadDatos {
  tipo: TipoActividad;
  fecha: string;
  resumen: string;
  oportunidadId: string;
  empresaId: string;
  contactoId: string;
}

export interface NuevaEmpresaDatos {
  nombre: string;
  sitioWeb: string;
  industria: string;
  fuente: Fuente;
  porQueEncaja: string;
  tamano?: string;
  pais?: string;
  senalDeCompra?: string;
}

export interface NuevaOportunidadDatos {
  empresaId: string;
  contactoId: string;
  servicio: Servicio;
  valor: number;
  etapa: EtapaAbierta;
  fechaCierreEstimada: string | null;
  /** Si falta, se usa la fuente de la empresa. */
  fuente?: Fuente;
  /** Primer próximo paso: se crea como tarea pendiente de la oportunidad. */
  proximoPaso?: { titulo: string; vencimiento: string; tipo: TipoTarea };
}

export interface GanarOportunidadDatos {
  valorFinal: number;
  /** Si viene, se crea el proyecto en Arranque. */
  proyecto?: { nombre: string; fechaEntrega: string };
}

/** Campos editables de una oportunidad abierta. */
export type EdicionOportunidad = Partial<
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

export interface NuevoContactoDatos {
  empresaId: string;
  nombre: string;
  puesto: string;
  correo: string;
  telefono: string;
}

interface ContextoCRM {
  datos: DatosCRM;
  carga: EstadoCarga;
  reintentar: () => void;
  restablecer: () => void;
  /** Reemplaza todo el estado (para "Deshacer"). */
  restaurar: (datos: DatosCRM) => void;
  completarTarea: (id: string) => void;
  reabrirTarea: (id: string) => void;
  posponerTarea: (id: string, fecha: string) => void;
  crearTarea: (datos: NuevaTareaDatos) => string;
  registrarActividad: (datos: NuevaActividadDatos) => string;
  crearEmpresa: (datos: NuevaEmpresaDatos) => string;
  crearOportunidad: (datos: NuevaOportunidadDatos) => string;
  crearContacto: (datos: NuevoContactoDatos) => string;
  /** Mueve una oportunidad abierta a otra etapa y le asigna la probabilidad por defecto de esa etapa. */
  moverOportunidad: (id: string, etapa: EtapaAbierta) => void;
  /** Cambia los datos de una oportunidad abierta (valor, probabilidad, cierre, propuesta, notas…). */
  editarOportunidad: (id: string, cambio: EdicionOportunidad) => void;
  /** Cierra como Ganada con el valor final; la empresa pasa a Cliente. Devuelve el id del proyecto si se creó. */
  ganarOportunidad: (id: string, datos: GanarOportunidadDatos) => string | null;
  /** Cierra como Perdida con su motivo (obligatorio). */
  perderOportunidad: (id: string, motivo: MotivoPerdida) => void;
  /** Descarta empresas con un motivo y marca como Perdidas sus oportunidades abiertas, con el mismo motivo. */
  descartarEmpresas: (ids: string[], motivo: MotivoPerdida) => void;
  /** Cambia el estado de varias empresas (acción en lote). Para descartar usa `descartarEmpresas`. */
  cambiarEstadoEmpresas: (ids: string[], estado: Exclude<EstadoEmpresa, "Descartada">) => void;
  /** Mueve un proyecto a otra etapa. Al pasar a Entregado su avance queda en 100%. */
  moverProyecto: (id: string, etapa: EtapaProyecto) => void;
}

const Contexto = createContext<ContextoCRM | null>(null);

export function ProveedorCRM({ children }: { children: ReactNode }) {
  const [datos, setDatos] = useState<DatosCRM>(datosIniciales);
  const [carga, setCarga] = useState<EstadoCarga>("cargando");
  const listo = useRef(false);

  const aplicar = useCallback((resultado: Lectura) => {
    if (resultado.ok) {
      if (resultado.datos) setDatos(resultado.datos);
      listo.current = true;
      setCarga("listo");
    } else {
      listo.current = false;
      setCarga("error");
    }
  }, []);

  const cargar = useCallback(() => leerGuardado().then(aplicar), [aplicar]);

  useEffect(() => {
    let activo = true;
    leerGuardado().then((r) => {
      if (activo) aplicar(r);
    });
    return () => {
      activo = false;
    };
  }, [aplicar]);

  useEffect(() => {
    if (!listo.current) return;
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(datos));
    } catch {
      // Sin espacio o sin permiso: los cambios siguen en memoria.
    }
  }, [datos]);

  const reintentar = useCallback(() => {
    setCarga("cargando");
    void cargar();
  }, [cargar]);

  const restablecer = useCallback(() => {
    window.localStorage.removeItem(CLAVE);
    setDatos(datosIniciales());
    listo.current = true;
    setCarga("listo");
  }, []);

  const restaurar = useCallback((d: DatosCRM) => setDatos(d), []);

  const actualizarTarea = useCallback(
    (id: string, cambio: Partial<Tarea>) =>
      setDatos((d) => ({ ...d, tareas: d.tareas.map((t) => (t.id === id ? { ...t, ...cambio } : t)) })),
    [],
  );

  const completarTarea = useCallback(
    (id: string) => actualizarTarea(id, { estado: "Hecha", completadaEl: HOY }),
    [actualizarTarea],
  );
  const reabrirTarea = useCallback(
    (id: string) => actualizarTarea(id, { estado: "Pendiente", completadaEl: null }),
    [actualizarTarea],
  );
  const posponerTarea = useCallback(
    (id: string, fecha: string) => actualizarTarea(id, { vencimiento: fecha }),
    [actualizarTarea],
  );

  const crearTarea = useCallback((n: NuevaTareaDatos) => {
    const id = nuevoId("tar");
    const tarea: Tarea = {
      id,
      titulo: n.titulo.trim(),
      tipo: n.tipo,
      vencimiento: n.vencimiento,
      hora: n.hora || null,
      prioridad: n.prioridad,
      estado: "Pendiente",
      completadaEl: null,
      oportunidadId: n.oportunidadId,
      empresaId: n.empresaId,
    };
    setDatos((d) => ({ ...d, tareas: [...d.tareas, tarea] }));
    return id;
  }, []);

  const registrarActividad = useCallback((n: NuevaActividadDatos) => {
    const id = nuevoId("act");
    const actividad: Actividad = { id, ...n, resumen: n.resumen.trim() };
    setDatos((d) => ({
      ...d,
      actividades: [actividad, ...d.actividades],
      oportunidades: d.oportunidades.map((o) =>
        o.id === n.oportunidadId && o.ultimaActividad < n.fecha ? { ...o, ultimaActividad: n.fecha } : o,
      ),
      empresas: d.empresas.map((e) =>
        e.id === n.empresaId && e.ultimaActividad < n.fecha ? { ...e, ultimaActividad: n.fecha } : e,
      ),
    }));
    return id;
  }, []);

  const crearEmpresa = useCallback((n: NuevaEmpresaDatos) => {
    const id = nuevoId("emp");
    const empresa: Empresa = {
      id,
      nombre: n.nombre.trim(),
      sitioWeb: n.sitioWeb.trim(),
      industria: n.industria.trim(),
      tamano: n.tamano?.trim() ?? "",
      pais: n.pais?.trim().toUpperCase() || "MX",
      fuente: n.fuente,
      estado: "Identificada",
      porQueEncaja: n.porQueEncaja.trim(),
      senalDeCompra: n.senalDeCompra?.trim() || null,
      fechaAlta: HOY,
      responsable: "Fran",
      ultimaActividad: HOY,
    };
    setDatos((d) => ({ ...d, empresas: [empresa, ...d.empresas] }));
    return id;
  }, []);

  const crearOportunidad = useCallback((n: NuevaOportunidadDatos) => {
    const id = nuevoId("opp");
    setDatos((d) => {
      const empresa = d.empresas.find((e) => e.id === n.empresaId);
      const oportunidad: Oportunidad = {
        id,
        empresaId: n.empresaId,
        contactoId: n.contactoId,
        nombre: `${n.servicio} · ${empresa?.nombre ?? ""}`,
        servicio: n.servicio,
        valor: n.valor,
        probabilidad: config.probabilidadPorEtapa[n.etapa],
        etapa: n.etapa,
        estado: "Abierta",
        fuente: n.fuente ?? empresa?.fuente ?? "Contacto directo",
        historialEtapas: [{ etapa: n.etapa, desde: HOY }],
        fechaCreacion: HOY,
        fechaCierreEstimada: n.fechaCierreEstimada,
        fechaCierre: null,
        motivoPerdida: null,
        responsable: "Fran",
        propuesta: null,
        ultimaActividad: HOY,
      };
      const tareas: Tarea[] = n.proximoPaso
        ? [
            ...d.tareas,
            {
              id: nuevoId("tar"),
              titulo: n.proximoPaso.titulo.trim(),
              tipo: n.proximoPaso.tipo,
              vencimiento: n.proximoPaso.vencimiento,
              hora: null,
              prioridad: "Media",
              estado: "Pendiente",
              completadaEl: null,
              oportunidadId: id,
              empresaId: n.empresaId,
            },
          ]
        : d.tareas;
      return {
        ...d,
        tareas,
        oportunidades: [oportunidad, ...d.oportunidades],
        empresas: d.empresas.map((e) =>
          e.id === n.empresaId && e.estado !== "Cliente" ? { ...e, estado: "En proceso" } : e,
        ),
      };
    });
    return id;
  }, []);

  const crearContacto = useCallback((n: NuevoContactoDatos) => {
    const id = nuevoId("con");
    const contacto: Contacto = {
      id,
      empresaId: n.empresaId,
      nombre: n.nombre.trim(),
      puesto: n.puesto.trim(),
      correo: n.correo.trim(),
      telefono: n.telefono.trim(),
      linkedin: "",
      notas: "",
    };
    setDatos((d) => ({
      ...d,
      contactos: [...d.contactos, contacto],
      empresas: d.empresas.map((e) =>
        e.id === n.empresaId && e.estado === "Identificada" ? { ...e, estado: "Con contacto" } : e,
      ),
    }));
    return id;
  }, []);

  const moverOportunidad = useCallback((id: string, etapa: EtapaAbierta) => {
    setDatos((d) => ({
      ...d,
      oportunidades: d.oportunidades.map((o) =>
        o.id === id && o.estado === "Abierta" && o.etapa !== etapa
          ? {
              ...o,
              etapa,
              probabilidad: config.probabilidadPorEtapa[etapa],
              historialEtapas: [...o.historialEtapas, { etapa, desde: HOY }],
              ultimaActividad: HOY,
            }
          : o,
      ),
    }));
  }, []);

  const editarOportunidad = useCallback((id: string, cambio: EdicionOportunidad) => {
    setDatos((d) => ({
      ...d,
      oportunidades: d.oportunidades.map((o) => (o.id === id && o.estado === "Abierta" ? { ...o, ...cambio } : o)),
    }));
  }, []);

  const ganarOportunidad = useCallback((id: string, g: GanarOportunidadDatos) => {
    const proyectoId = g.proyecto ? nuevoId("pro") : null;
    setDatos((d) => {
      const opp = d.oportunidades.find((o) => o.id === id);
      if (!opp || opp.estado !== "Abierta") return d;
      const proyectos: Proyecto[] =
        g.proyecto && proyectoId
          ? [
              ...d.proyectos,
              {
                id: proyectoId,
                nombre: g.proyecto.nombre.trim(),
                empresaId: opp.empresaId,
                oportunidadId: opp.id,
                valor: g.valorFinal,
                etapa: "Arranque",
                fechaInicio: HOY,
                fechaEntrega: g.proyecto.fechaEntrega,
                avance: 0,
                responsable: opp.responsable,
              },
            ]
          : d.proyectos;
      return {
        ...d,
        proyectos,
        oportunidades: d.oportunidades.map((o) =>
          o.id === id
            ? {
                ...o,
                estado: "Ganada",
                etapa: "Ganada",
                valor: g.valorFinal,
                probabilidad: 100,
                fechaCierre: HOY,
                motivoPerdida: null,
                ultimaActividad: HOY,
              }
            : o,
        ),
        empresas: d.empresas.map((e) =>
          e.id === opp.empresaId ? { ...e, estado: "Cliente", motivoDescarte: null, ultimaActividad: HOY } : e,
        ),
      };
    });
    return proyectoId;
  }, []);

  const perderOportunidad = useCallback((id: string, motivo: MotivoPerdida) => {
    setDatos((d) => {
      const opp = d.oportunidades.find((o) => o.id === id);
      if (!opp || opp.estado !== "Abierta") return d;
      const otrasAbiertas = d.oportunidades.some(
        (o) => o.id !== id && o.empresaId === opp.empresaId && o.estado === "Abierta",
      );
      return {
        ...d,
        oportunidades: d.oportunidades.map((o) =>
          o.id === id
            ? {
                ...o,
                estado: "Perdida",
                etapa: "Perdida",
                motivoPerdida: motivo,
                probabilidad: 0,
                fechaCierre: HOY,
                ultimaActividad: HOY,
              }
            : o,
        ),
        // Sin otra oportunidad abierta, la empresa deja de estar En proceso.
        empresas: d.empresas.map((e) =>
          e.id === opp.empresaId && e.estado === "En proceso" && !otrasAbiertas
            ? { ...e, estado: "Con contacto", ultimaActividad: HOY }
            : e,
        ),
      };
    });
  }, []);

  const descartarEmpresas = useCallback((ids: string[], motivo: MotivoPerdida) => {
    const set = new Set(ids);
    setDatos((d) => ({
      ...d,
      empresas: d.empresas.map((e) =>
        set.has(e.id) ? { ...e, estado: "Descartada", motivoDescarte: motivo, ultimaActividad: HOY } : e,
      ),
      oportunidades: d.oportunidades.map((o) =>
        set.has(o.empresaId) && o.estado === "Abierta"
          ? {
              ...o,
              estado: "Perdida",
              etapa: "Perdida",
              motivoPerdida: motivo,
              fechaCierre: HOY,
              probabilidad: 0,
              ultimaActividad: HOY,
            }
          : o,
      ),
    }));
  }, []);

  const cambiarEstadoEmpresas = useCallback(
    (ids: string[], estado: Exclude<EstadoEmpresa, "Descartada">) => {
      const set = new Set(ids);
      setDatos((d) => ({
        ...d,
        empresas: d.empresas.map((e) => (set.has(e.id) ? { ...e, estado, motivoDescarte: null } : e)),
      }));
    },
    [],
  );

  const moverProyecto = useCallback((id: string, etapa: EtapaProyecto) => {
    setDatos((d) => ({
      ...d,
      proyectos: d.proyectos.map((p) =>
        p.id === id && p.etapa !== etapa ? { ...p, etapa, avance: etapa === "Entregado" ? 100 : p.avance } : p,
      ),
    }));
  }, []);

  const valor = useMemo<ContextoCRM>(
    () => ({
      datos,
      carga,
      reintentar,
      restablecer,
      restaurar,
      completarTarea,
      reabrirTarea,
      posponerTarea,
      crearTarea,
      registrarActividad,
      crearEmpresa,
      crearOportunidad,
      crearContacto,
      moverOportunidad,
      editarOportunidad,
      ganarOportunidad,
      perderOportunidad,
      descartarEmpresas,
      cambiarEstadoEmpresas,
      moverProyecto,
    }),
    [
      moverProyecto,
      moverOportunidad,
      editarOportunidad,
      ganarOportunidad,
      perderOportunidad,
      descartarEmpresas,
      cambiarEstadoEmpresas,
      datos,
      carga,
      reintentar,
      restablecer,
      restaurar,
      completarTarea,
      reabrirTarea,
      posponerTarea,
      crearTarea,
      registrarActividad,
      crearEmpresa,
      crearOportunidad,
      crearContacto,
    ],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useCRM(): ContextoCRM {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("useCRM debe usarse dentro de ProveedorCRM");
  return ctx;
}
