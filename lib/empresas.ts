// Derivados de la página Empresas: filas de la tabla, filtros y orden.

import type { DatosCRM } from "@/lib/estado";
import type { EstadoEmpresa, Empresa, Oportunidad, Tarea } from "@/lib/tipos";

export type FiltroEstado = "todas" | "sin-contacto" | "con-contacto" | "en-proceso" | "clientes" | "descartadas";

export const FILTROS_ESTADO: { value: FiltroEstado; label: string; estado: EstadoEmpresa | null }[] = [
  { value: "todas", label: "Todas", estado: null },
  { value: "sin-contacto", label: "Sin contacto", estado: "Identificada" },
  { value: "con-contacto", label: "Con contacto", estado: "Con contacto" },
  { value: "en-proceso", label: "En proceso", estado: "En proceso" },
  { value: "clientes", label: "Clientes", estado: "Cliente" },
  { value: "descartadas", label: "Descartadas", estado: "Descartada" },
];

export function esFiltroEstado(valor: string | null): valor is FiltroEstado {
  return FILTROS_ESTADO.some((f) => f.value === valor);
}

/** Cómo se nombra cada estado en la interfaz (igual que StatusLabel). */
export const NOMBRE_ESTADO: Record<EstadoEmpresa, string> = {
  Identificada: "Sin contacto",
  "Con contacto": "Con contacto",
  "En proceso": "En proceso",
  Cliente: "Cliente",
  Descartada: "Descartada",
};

/** Valor de StatusLabel para cada estado de empresa. */
export const ESTADO_ETIQUETA = {
  Identificada: "no-contact",
  "Con contacto": "contacted",
  "En proceso": "in-progress",
  Cliente: "client",
  Descartada: "discarded",
} as const satisfies Record<EstadoEmpresa, string>;

export type Orden = "actividad" | "alta";

export interface Filtros {
  estado: FiltroEstado;
  texto: string;
  industria: string;
  pais: string;
  tamano: string;
  fuente: string;
  orden: Orden;
}

export const FILTROS_INICIALES: Filtros = {
  estado: "todas",
  texto: "",
  industria: "",
  pais: "",
  tamano: "",
  fuente: "",
  orden: "actividad",
};

export interface FilaEmpresa {
  empresa: Empresa;
  contactos: number;
  /** Oportunidades abiertas, de la más avanzada a la menos. */
  abiertas: Oportunidad[];
  /** La tarea pendiente que vence primero. */
  proximoPaso: Tarea | undefined;
}

function sinAcentos(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function porVencimiento(a: Tarea, b: Tarea): number {
  return a.vencimiento.localeCompare(b.vencimiento) || (a.hora ?? "99:99").localeCompare(b.hora ?? "99:99");
}

/** Una fila por empresa con sus conteos y su próximo paso. */
export function filasEmpresas(datos: DatosCRM): FilaEmpresa[] {
  const contactos = new Map<string, number>();
  for (const c of datos.contactos) contactos.set(c.empresaId, (contactos.get(c.empresaId) ?? 0) + 1);

  const abiertas = new Map<string, Oportunidad[]>();
  for (const o of datos.oportunidades) {
    if (o.estado !== "Abierta") continue;
    abiertas.set(o.empresaId, [...(abiertas.get(o.empresaId) ?? []), o]);
  }

  const pasos = new Map<string, Tarea>();
  for (const t of [...datos.tareas].filter((t) => t.estado === "Pendiente").sort(porVencimiento)) {
    if (!pasos.has(t.empresaId)) pasos.set(t.empresaId, t);
  }

  return datos.empresas.map((empresa) => ({
    empresa,
    contactos: contactos.get(empresa.id) ?? 0,
    abiertas: (abiertas.get(empresa.id) ?? []).sort((a, b) => b.probabilidad - a.probabilidad),
    proximoPaso: pasos.get(empresa.id),
  }));
}

/** Aplica todo menos el filtro de estado (para poder contar por estado). */
export function filtrarSinEstado(filas: FilaEmpresa[], filtros: Filtros): FilaEmpresa[] {
  const texto = sinAcentos(filtros.texto.trim());
  return filas.filter(({ empresa: e }) => {
    if (texto && !sinAcentos(`${e.nombre} ${e.sitioWeb}`).includes(texto)) return false;
    if (filtros.industria && e.industria !== filtros.industria) return false;
    if (filtros.pais && e.pais !== filtros.pais) return false;
    if (filtros.tamano && e.tamano !== filtros.tamano) return false;
    if (filtros.fuente && e.fuente !== filtros.fuente) return false;
    return true;
  });
}

export function filtrarPorEstado(filas: FilaEmpresa[], filtro: FiltroEstado): FilaEmpresa[] {
  const estado = FILTROS_ESTADO.find((f) => f.value === filtro)?.estado;
  return estado ? filas.filter((f) => f.empresa.estado === estado) : filas;
}

export function ordenar(filas: FilaEmpresa[], orden: Orden): FilaEmpresa[] {
  const campo = orden === "alta" ? "fechaAlta" : "ultimaActividad";
  return [...filas].sort(
    (a, b) =>
      b.empresa[campo].localeCompare(a.empresa[campo]) || a.empresa.nombre.localeCompare(b.empresa.nombre, "es"),
  );
}

/** Valores distintos de un campo, ordenados, para las listas de filtros. */
export function valoresDe(empresas: Empresa[], campo: "industria" | "pais" | "tamano" | "fuente"): string[] {
  return [...new Set(empresas.map((e) => e[campo]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
}

/** Recorta un texto largo para una celda: "Equipo de 4 developers sin…". */
export function recortar(texto: string, largo = 44): string {
  if (texto.length <= largo) return texto;
  return `${texto.slice(0, largo).replace(/\s+\S*$/, "")}…`;
}
