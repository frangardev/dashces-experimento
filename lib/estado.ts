"use client";

// Estado del CRM en el navegador. Arranca con los datos de data/ y guarda los
// cambios en localStorage para que sobrevivan al cambiar de página o recargar.

import { useCallback, useSyncExternalStore } from "react";
import { actividades, contactos, empresas, oportunidades, proyectos, tareas } from "@/lib/datos";
import type { Actividad, Contacto, Empresa, Oportunidad, Proyecto, Tarea } from "@/lib/tipos";

export interface DatosCrm {
  empresas: Empresa[];
  contactos: Contacto[];
  oportunidades: Oportunidad[];
  proyectos: Proyecto[];
  actividades: Actividad[];
  tareas: Tarea[];
}

export type EstadoCrm =
  | { estado: "cargando" }
  | { estado: "error" }
  | { estado: "listo"; datos: DatosCrm };

const CLAVE = "crm-datos-v1";
const COLECCIONES = ["empresas", "contactos", "oportunidades", "proyectos", "actividades", "tareas"] as const;

function datosIniciales(): DatosCrm {
  return structuredClone({ empresas, contactos, oportunidades, proyectos, actividades, tareas });
}

function esDatosCrm(valor: unknown): valor is DatosCrm {
  if (typeof valor !== "object" || valor === null) return false;
  return COLECCIONES.every((c) => Array.isArray((valor as Record<string, unknown>)[c]));
}

const CARGANDO: EstadoCrm = { estado: "cargando" };
let actual: EstadoCrm | null = null;
const suscriptores = new Set<() => void>();

function avisar() {
  suscriptores.forEach((fn) => fn());
}

function cargar(): EstadoCrm {
  try {
    const guardado = window.localStorage.getItem(CLAVE);
    if (guardado === null) return { estado: "listo", datos: datosIniciales() };
    const datos: unknown = JSON.parse(guardado);
    if (!esDatosCrm(datos)) return { estado: "error" };
    return { estado: "listo", datos };
  } catch {
    return { estado: "error" };
  }
}

function leer(): EstadoCrm {
  if (actual === null) actual = cargar();
  return actual;
}

function suscribir(fn: () => void) {
  suscriptores.add(fn);
  return () => {
    suscriptores.delete(fn);
  };
}

function guardar(datos: DatosCrm) {
  actual = { estado: "listo", datos };
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // Sin espacio o sin permiso: los cambios siguen vivos en memoria.
  }
  avisar();
}

/** Vuelve a leer los datos guardados (tras un error). */
export function reintentarCarga() {
  actual = null;
  avisar();
}

/** Borra los cambios guardados y vuelve a los datos de data/. */
export function restablecerDatos() {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    // Ignorar: se reemplaza igual en memoria.
  }
  guardar(datosIniciales());
}

export function useCrm() {
  const estado = useSyncExternalStore(suscribir, leer, () => CARGANDO);
  const actualizar = useCallback((cambio: (datos: DatosCrm) => DatosCrm) => {
    const previo = leer();
    if (previo.estado !== "listo") return;
    guardar(cambio(previo.datos));
  }, []);
  /** Restaura una copia anterior completa (para "Deshacer"). */
  const restaurar = useCallback((datos: DatosCrm) => guardar(datos), []);
  return { estado, actualizar, restaurar };
}

/** Datos ya cargados. Solo dentro de componentes que se muestran con estado "listo". */
export function useDatosCrm(): DatosCrm {
  const { estado } = useCrm();
  if (estado.estado !== "listo") throw new Error("Los datos del CRM no están listos.");
  return estado.datos;
}

let contador = 0;
export function nuevoId(prefijo: string): string {
  contador += 1;
  return `${prefijo}-${Date.now().toString(36)}${contador}`;
}
