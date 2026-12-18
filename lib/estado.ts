"use client";

// Estado del CRM en el navegador. Arranca con los JSON de data/ y guarda los
// cambios en localStorage. Se lee con useCRM(); se modifica con actualizarCRM().

import { useSyncExternalStore } from "react";
import {
  actividades,
  contactos,
  empresas,
  oportunidades,
  proyectos,
  tareas,
} from "@/lib/datos";
import type { Actividad, Contacto, Empresa, Oportunidad, Proyecto, Tarea } from "@/lib/tipos";

export interface DatosCRM {
  empresas: Empresa[];
  contactos: Contacto[];
  oportunidades: Oportunidad[];
  actividades: Actividad[];
  tareas: Tarea[];
  proyectos: Proyecto[];
}

export type EstadoCRM =
  | { estado: "cargando" }
  | { estado: "error"; mensaje: string }
  | { estado: "listo"; datos: DatosCRM };

const CLAVE = "crm:datos:v1";
const COLECCIONES = ["empresas", "contactos", "oportunidades", "actividades", "tareas"] as const;

function datosIniciales(): DatosCRM {
  return structuredClone({ empresas, contactos, oportunidades, actividades, tareas, proyectos });
}

function validar(valor: unknown): DatosCRM {
  if (typeof valor !== "object" || valor === null) {
    throw new Error("Los datos guardados no tienen el formato esperado.");
  }
  for (const clave of COLECCIONES) {
    if (!Array.isArray((valor as Record<string, unknown>)[clave])) {
      throw new Error(`Faltan las ${clave} en los datos guardados.`);
    }
  }
  // Los proyectos se agregaron después: los datos guardados antes no los traen.
  const datos = valor as DatosCRM;
  if (!Array.isArray(datos.proyectos)) datos.proyectos = structuredClone(proyectos);
  return datos;
}

function cargar(): EstadoCRM {
  try {
    const guardado = window.localStorage.getItem(CLAVE);
    const datos = guardado ? validar(JSON.parse(guardado)) : datosIniciales();
    return { estado: "listo", datos };
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : "No se pudieron leer los datos.";
    return { estado: "error", mensaje };
  }
}

const SERVIDOR: EstadoCRM = { estado: "cargando" };
let actual: EstadoCRM | null = null;
const oyentes = new Set<() => void>();

function emitir() {
  oyentes.forEach((oyente) => oyente());
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  const alCambiarOtraPestana = (evento: StorageEvent) => {
    if (evento.key === CLAVE) {
      actual = cargar();
      emitir();
    }
  };
  window.addEventListener("storage", alCambiarOtraPestana);
  return () => {
    oyentes.delete(oyente);
    window.removeEventListener("storage", alCambiarOtraPestana);
  };
}

function leer(): EstadoCRM {
  if (actual === null) actual = cargar();
  return actual;
}

export function useCRM(): EstadoCRM {
  return useSyncExternalStore(suscribir, leer, () => SERVIDOR);
}

/** Aplica un cambio a los datos y lo guarda en el navegador. */
export function actualizarCRM(cambio: (datos: DatosCRM) => DatosCRM) {
  const estado = leer();
  if (estado.estado !== "listo") return;
  const datos = cambio(estado.datos);
  actual = { estado: "listo", datos };
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // Sin espacio o sin permiso: el cambio queda en memoria durante la sesión.
  }
  emitir();
}

/** Vuelve a leer los datos guardados (tras un error). */
export function reintentarCarga() {
  actual = cargar();
  emitir();
}

/** Descarta los cambios guardados y vuelve a los datos de data/. */
export function restablecerDatos() {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    // Ignorado: se restablece en memoria.
  }
  actual = { estado: "listo", datos: datosIniciales() };
  emitir();
}

export function nuevoId(prefijo: string): string {
  return `${prefijo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
