"use client";

// Estado del CRM en el navegador: parte de los JSON de data/ y guarda los cambios en localStorage.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import * as datos from "@/lib/datos";
import type {
  Actividad,
  Contacto,
  Empresa,
  Oportunidad,
  Proyecto,
  Tarea,
} from "@/lib/tipos";

export interface DatosCrm {
  empresas: Empresa[];
  contactos: Contacto[];
  oportunidades: Oportunidad[];
  proyectos: Proyecto[];
  actividades: Actividad[];
  tareas: Tarea[];
}

export type EstadoCarga = "cargando" | "listo" | "error";

const CLAVE = "crm-datos-v1";

function datosIniciales(): DatosCrm {
  return {
    empresas: datos.empresas,
    contactos: datos.contactos,
    oportunidades: datos.oportunidades,
    proyectos: datos.proyectos,
    actividades: datos.actividades,
    tareas: datos.tareas,
  };
}

function esValido(valor: unknown): valor is DatosCrm {
  if (!valor || typeof valor !== "object") return false;
  const v = valor as Record<string, unknown>;
  return [
    "empresas",
    "contactos",
    "oportunidades",
    "proyectos",
    "actividades",
    "tareas",
  ].every((k) => Array.isArray(v[k]));
}

function leerGuardado(): DatosCrm {
  const crudo = window.localStorage.getItem(CLAVE);
  if (!crudo) return datosIniciales();
  const valor: unknown = JSON.parse(crudo);
  if (!esValido(valor)) throw new Error("Los datos guardados no tienen el formato esperado.");
  return valor;
}

let contador = 0;
export function nuevoId(prefijo: string): string {
  contador += 1;
  return `${prefijo}-${Date.now().toString(36)}${contador}`;
}

interface ContextoCrm {
  estado: EstadoCarga;
  datos: DatosCrm;
  /** Aplica un cambio sobre todos los datos y lo guarda. */
  actualizar: (cambio: (d: DatosCrm) => DatosCrm) => void;
  reintentar: () => void;
  restablecer: () => void;
}

const Contexto = createContext<ContextoCrm | null>(null);

export function CrmProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoCarga>("cargando");
  const [datosCrm, setDatosCrm] = useState<DatosCrm>(datosIniciales);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let cancelado = false;
    // Se lee en una tarea aparte para no bloquear el primer pintado.
    const id = window.setTimeout(() => {
      if (cancelado) return;
      try {
        setDatosCrm(leerGuardado());
        setEstado("listo");
      } catch {
        setEstado("error");
      }
    }, 0);
    return () => {
      cancelado = true;
      window.clearTimeout(id);
    };
  }, [intento]);

  const actualizar = useCallback((cambio: (d: DatosCrm) => DatosCrm) => {
    setDatosCrm((previo) => {
      const siguiente = cambio(previo);
      try {
        window.localStorage.setItem(CLAVE, JSON.stringify(siguiente));
      } catch {
        // Sin espacio o sin permiso: el cambio vive solo en memoria.
      }
      return siguiente;
    });
  }, []);

  const reintentar = useCallback(() => {
    setEstado("cargando");
    setIntento((n) => n + 1);
  }, []);

  const restablecer = useCallback(() => {
    window.localStorage.removeItem(CLAVE);
    setEstado("cargando");
    setIntento((n) => n + 1);
  }, []);

  const valor = useMemo(
    () => ({ estado, datos: datosCrm, actualizar, reintentar, restablecer }),
    [estado, datosCrm, actualizar, reintentar, restablecer],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useCrm(): ContextoCrm {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("useCrm se usa dentro de CrmProvider.");
  return ctx;
}
