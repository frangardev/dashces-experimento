"use client";

// Estado del CRM en el navegador. Arranca con los JSON de data/ y guarda los
// cambios en localStorage para que sobrevivan a la navegación y a recargar.

import { useSyncExternalStore } from "react";
import * as semilla from "@/lib/datos";
import type {
  Actividad,
  Contacto,
  Empresa,
  Oportunidad,
  Proyecto,
  Tarea,
} from "@/lib/tipos";

export interface Datos {
  empresas: Empresa[];
  contactos: Contacto[];
  oportunidades: Oportunidad[];
  proyectos: Proyecto[];
  actividades: Actividad[];
  tareas: Tarea[];
}

export type EstadoDatos =
  | { estado: "cargando" }
  | { estado: "error"; mensaje: string }
  | { estado: "listo"; datos: Datos };

const CLAVE = "crm:datos:v1";
const COLECCIONES: (keyof Datos)[] = [
  "empresas",
  "contactos",
  "oportunidades",
  "proyectos",
  "actividades",
  "tareas",
];
const CARGANDO: EstadoDatos = { estado: "cargando" };

let actual: EstadoDatos | null = null;
const oyentes = new Set<() => void>();
let escuchandoOtrasPestanas = false;

function datosSemilla(): Datos {
  return structuredClone({
    empresas: semilla.empresas,
    contactos: semilla.contactos,
    oportunidades: semilla.oportunidades,
    proyectos: semilla.proyectos,
    actividades: semilla.actividades,
    tareas: semilla.tareas,
  });
}

function validar(valor: unknown): Datos {
  if (!valor || typeof valor !== "object") {
    throw new Error("Los datos guardados no tienen el formato esperado.");
  }
  for (const c of COLECCIONES) {
    if (!Array.isArray((valor as Record<string, unknown>)[c])) {
      throw new Error(`Faltan los datos de ${c} o están dañados.`);
    }
  }
  return valor as Datos;
}

function cargar(): EstadoDatos {
  try {
    const guardado = window.localStorage.getItem(CLAVE);
    return {
      estado: "listo",
      datos: guardado ? validar(JSON.parse(guardado)) : datosSemilla(),
    };
  } catch (e) {
    return {
      estado: "error",
      mensaje: e instanceof Error ? e.message : "No se pudieron leer los datos.",
    };
  }
}

function emitir() {
  oyentes.forEach((f) => f());
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  if (!escuchandoOtrasPestanas) {
    escuchandoOtrasPestanas = true;
    window.addEventListener("storage", (e) => {
      if (e.key === CLAVE) {
        actual = cargar();
        emitir();
      }
    });
  }
  return () => {
    oyentes.delete(oyente);
  };
}

function leer(): EstadoDatos {
  actual ??= cargar();
  return actual;
}

export function useEstadoDatos(): EstadoDatos {
  return useSyncExternalStore(suscribir, leer, () => CARGANDO);
}

/** Datos actuales, o null si aún no están listos. */
export function obtenerDatos(): Datos | null {
  const e = leer();
  return e.estado === "listo" ? e.datos : null;
}

/** Aplica un cambio inmutable a los datos y lo guarda. */
export function actualizar(cambio: (d: Datos) => Datos) {
  const e = leer();
  if (e.estado !== "listo") return;
  reemplazar(cambio(e.datos));
}

/** Sustituye los datos completos (útil para deshacer). */
export function reemplazar(datos: Datos) {
  actual = { estado: "listo", datos };
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // Sin espacio o sin acceso a localStorage: los cambios siguen en memoria.
  }
  emitir();
}

export function reintentarCarga() {
  actual = cargar();
  emitir();
}

/** Descarta los cambios guardados y vuelve a los datos de data/. */
export function restablecerDatos() {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    // ignorar
  }
  actual = { estado: "listo", datos: datosSemilla() };
  emitir();
}
