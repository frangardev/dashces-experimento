// Lecturas y cambios para la página Empresas.

import { HOY } from "@/lib/datos";
import { crearTarea, tituloSugerido } from "@/lib/acciones";
import { normalizar, sumarDias } from "@/lib/formato";
import type { Datos } from "@/lib/store";
import type { Empresa, EstadoEmpresa, Tarea } from "@/lib/tipos";

/* ---------- Catálogos ---------- */

export const TAMANOS = ["1-10", "11-50", "51-200", "201-500", "500+"];

export const PAISES: Record<string, string> = {
  MX: "México",
  CO: "Colombia",
  CL: "Chile",
  PE: "Perú",
  AR: "Argentina",
  ES: "España",
  US: "Estados Unidos",
};

export function nombrePais(codigo: string): string {
  return PAISES[codigo] ?? codigo;
}

export const MOTIVOS_DESCARTE = [
  "No encaja",
  "Sin presupuesto",
  "Ya tiene proveedor",
  "Lo hacen internamente",
  "No es el momento",
  "Cerró o cambió de giro",
];

/** Filtros rápidos por estado. "sin-contacto" lo usa también la página Hoy. */
export const FILTROS_ESTADO = [
  { clave: "todas", etiqueta: "Todas", estado: null },
  { clave: "sin-contacto", etiqueta: "Sin contacto", estado: "Identificada" },
  { clave: "con-contacto", etiqueta: "Con contacto", estado: "Con contacto" },
  { clave: "en-proceso", etiqueta: "En proceso", estado: "En proceso" },
  { clave: "clientes", etiqueta: "Clientes", estado: "Cliente" },
  { clave: "descartadas", etiqueta: "Descartadas", estado: "Descartada" },
] as const satisfies readonly { clave: string; etiqueta: string; estado: EstadoEmpresa | null }[];

export type ClaveFiltroEstado = (typeof FILTROS_ESTADO)[number]["clave"];

export function claveFiltroValida(v: string | null): ClaveFiltroEstado {
  return FILTROS_ESTADO.find((f) => f.clave === v)?.clave ?? "todas";
}

/* ---------- Fila de la tabla ---------- */

export interface FilaEmpresa {
  empresa: Empresa;
  contactos: number;
  ultimaActividad: string;
  proximoPaso: Tarea | null;
  oportunidadesAbiertas: number;
  tieneTareaBuscar: boolean;
}

function compararTareas(a: Tarea, b: Tarea): number {
  if (a.vencimiento !== b.vencimiento) return a.vencimiento < b.vencimiento ? -1 : 1;
  if (a.hora !== b.hora) {
    if (a.hora === null) return 1;
    if (b.hora === null) return -1;
    return a.hora < b.hora ? -1 : 1;
  }
  return 0;
}

export function filasEmpresas(d: Datos): FilaEmpresa[] {
  const contactos = new Map<string, number>();
  for (const c of d.contactos) contactos.set(c.empresaId, (contactos.get(c.empresaId) ?? 0) + 1);

  const ultima = new Map<string, string>();
  const marcar = (id: string, f: string) => {
    const actual = ultima.get(id);
    if (!actual || f > actual) ultima.set(id, f);
  };
  for (const a of d.actividades) marcar(a.empresaId, a.fecha);
  for (const o of d.oportunidades) marcar(o.empresaId, o.ultimaActividad);

  const proximo = new Map<string, Tarea>();
  const buscar = new Set<string>();
  for (const t of d.tareas) {
    if (t.estado !== "Pendiente") continue;
    if (t.tipo === "buscar contacto") buscar.add(t.empresaId);
    const actual = proximo.get(t.empresaId);
    if (!actual || compararTareas(t, actual) < 0) proximo.set(t.empresaId, t);
  }

  const abiertas = new Map<string, number>();
  for (const o of d.oportunidades) {
    if (o.estado === "Abierta") abiertas.set(o.empresaId, (abiertas.get(o.empresaId) ?? 0) + 1);
  }

  return d.empresas.map((e) => {
    const otra = ultima.get(e.id);
    return {
      empresa: e,
      contactos: contactos.get(e.id) ?? 0,
      ultimaActividad: otra && otra > e.ultimaActividad ? otra : e.ultimaActividad,
      proximoPaso: proximo.get(e.id) ?? null,
      oportunidadesAbiertas: abiertas.get(e.id) ?? 0,
      tieneTareaBuscar: buscar.has(e.id),
    };
  });
}

/* ---------- Filtros ---------- */

export interface Filtros {
  texto: string;
  industria: string;
  pais: string;
  tamano: string;
  fuente: string;
  orden: "alta" | "actividad";
}

export const FILTROS_VACIOS: Filtros = {
  texto: "",
  industria: "",
  pais: "",
  tamano: "",
  fuente: "",
  orden: "alta",
};

export function hayFiltros(f: Filtros): boolean {
  return !!(f.texto.trim() || f.industria || f.pais || f.tamano || f.fuente);
}

/** Aplica la barra de filtros (no el estado). */
export function filtrarFilas(filas: FilaEmpresa[], f: Filtros): FilaEmpresa[] {
  const q = normalizar(f.texto);
  return filas.filter(({ empresa: e }) => {
    if (q && !normalizar(e.nombre).includes(q) && !normalizar(e.sitioWeb).includes(q)) return false;
    if (f.industria && e.industria !== f.industria) return false;
    if (f.pais && e.pais !== f.pais) return false;
    if (f.tamano && e.tamano !== f.tamano) return false;
    if (f.fuente && e.fuente !== f.fuente) return false;
    return true;
  });
}

export function ordenarFilas(filas: FilaEmpresa[], orden: Filtros["orden"]): FilaEmpresa[] {
  const clave = (x: FilaEmpresa) => (orden === "alta" ? x.empresa.fechaAlta : x.ultimaActividad);
  return [...filas].sort((a, b) => {
    const ka = clave(a);
    const kb = clave(b);
    if (ka !== kb) return ka < kb ? 1 : -1;
    return b.empresa.id.localeCompare(a.empresa.id);
  });
}

/** Valores únicos ordenados de un campo, para los selects de filtro. */
export function valoresUnicos(empresas: Empresa[], campo: "industria" | "pais" | "tamano"): string[] {
  const set = new Set(empresas.map((e) => e[campo]).filter(Boolean));
  const lista = [...set];
  if (campo === "tamano") {
    return lista.sort((a, b) => {
      const ia = TAMANOS.indexOf(a);
      const ib = TAMANOS.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }
  if (campo === "pais") return lista.sort((a, b) => nombrePais(a).localeCompare(nombrePais(b), "es"));
  return lista.sort((a, b) => a.localeCompare(b, "es"));
}

/* ---------- Reglas de estado ---------- */

/** Estado que corresponde según contactos y oportunidades (sin considerar descarte). */
export function estadoSegunDatos(d: Datos, empresaId: string): EstadoEmpresa {
  const opps = d.oportunidades.filter((o) => o.empresaId === empresaId);
  if (opps.some((o) => o.estado === "Ganada") || d.proyectos.some((p) => p.empresaId === empresaId)) {
    return "Cliente";
  }
  if (opps.some((o) => o.estado === "Abierta")) return "En proceso";
  if (d.contactos.some((c) => c.empresaId === empresaId)) return "Con contacto";
  return "Identificada";
}

/** Motivo por el que una empresa no puede pasar a `estado`, o null si puede. */
export function bloqueoCambioEstado(d: Datos, e: Empresa, estado: EstadoEmpresa): string | null {
  if (e.estado === estado) return "ya está en ese estado";
  const contactos = d.contactos.some((c) => c.empresaId === e.id);
  switch (estado) {
    case "Identificada":
      return contactos ? "ya tiene contactos" : null;
    case "Con contacto":
      return contactos ? null : "no tiene contactos";
    case "En proceso":
      return d.oportunidades.some((o) => o.empresaId === e.id && o.estado === "Abierta")
        ? null
        : "no tiene una oportunidad abierta";
    default:
      return null;
  }
}

/** Cambia el estado de varias empresas. Para "Descartada" se requiere motivo. */
export function cambiarEstadoEmpresas(
  d: Datos,
  ids: string[],
  estado: EstadoEmpresa,
  motivo: string | null = null,
): Datos {
  const set = new Set(ids);
  return {
    ...d,
    empresas: d.empresas.map((e) =>
      set.has(e.id)
        ? { ...e, estado, motivoDescarte: estado === "Descartada" ? motivo : null }
        : e,
    ),
  };
}

/** Saca una empresa de Descartada y le asigna el estado que dictan sus datos. */
export function restaurarEmpresa(d: Datos, id: string): Datos {
  return cambiarEstadoEmpresas(d, [id], estadoSegunDatos(d, id));
}

/** Crea tareas "Buscar contacto" (vencen mañana) para las empresas que aún no tienen una pendiente. */
export function crearTareasBuscarContacto(d: Datos, ids: string[]): { datos: Datos; creadas: number } {
  const conTarea = new Set(
    d.tareas
      .filter((t) => t.estado === "Pendiente" && t.tipo === "buscar contacto")
      .map((t) => t.empresaId),
  );
  let datos = d;
  let creadas = 0;
  for (const id of ids) {
    const e = d.empresas.find((x) => x.id === id);
    if (!e || conTarea.has(id)) continue;
    datos = crearTarea(datos, {
      titulo: tituloSugerido("buscar contacto", e.nombre),
      tipo: "buscar contacto",
      vencimiento: sumarDias(HOY, 1),
      hora: null,
      prioridad: "Media",
      oportunidadId: null,
      empresaId: id,
    });
    creadas++;
  }
  return { datos, creadas };
}

/* ---------- Utilidades ---------- */

/** "https://empresa.mx/" → "empresa.mx" */
export function limpiarSitio(s: string): string {
  return s
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

export function urlSitio(s: string): string {
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}
