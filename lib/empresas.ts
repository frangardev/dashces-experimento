// Cálculos de la página Empresas. Funciones puras sobre los datos del CRM.

import type { DatosCrm } from "@/lib/crm";
import type { Empresa, EstadoEmpresa, Tarea } from "@/lib/tipos";

/** Filtros rápidos por estado. `sin-contacto` también se usa en la URL (`?filtro=sin-contacto`). */
export type FiltroEstado = "todas" | "sin-contacto" | "con-contacto" | "en-proceso" | "clientes" | "descartadas";

export const ESTADO_POR_FILTRO: Record<Exclude<FiltroEstado, "todas">, EstadoEmpresa> = {
  "sin-contacto": "Identificada",
  "con-contacto": "Con contacto",
  "en-proceso": "En proceso",
  clientes: "Cliente",
  descartadas: "Descartada",
};

export const FILTROS_ESTADO: { value: FiltroEstado; label: string }[] = [
  { value: "todas", label: "Todas" },
  { value: "sin-contacto", label: "Sin contacto" },
  { value: "con-contacto", label: "Con contacto" },
  { value: "en-proceso", label: "En proceso" },
  { value: "clientes", label: "Clientes" },
  { value: "descartadas", label: "Descartadas" },
];

export function esFiltroEstado(valor: string | null): valor is FiltroEstado {
  return FILTROS_ESTADO.some((f) => f.value === valor);
}

export type Orden = "alta" | "actividad";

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
  oportunidadesAbiertas: number;
  /** Tarea pendiente más próxima de la empresa (de la empresa o de sus oportunidades). */
  proximoPaso: Tarea | undefined;
  /** Hay una tarea "buscar contacto" pendiente. */
  buscandoContacto: boolean;
}

function compararPaso(a: Tarea, b: Tarea): number {
  if (a.vencimiento !== b.vencimiento) return a.vencimiento < b.vencimiento ? -1 : 1;
  return (a.hora ?? "99") < (b.hora ?? "99") ? -1 : 1;
}

export function filasEmpresas(datos: DatosCrm): FilaEmpresa[] {
  const contactos = new Map<string, number>();
  for (const c of datos.contactos) contactos.set(c.empresaId, (contactos.get(c.empresaId) ?? 0) + 1);
  const abiertas = new Map<string, number>();
  for (const o of datos.oportunidades) {
    if (o.estado === "Abierta") abiertas.set(o.empresaId, (abiertas.get(o.empresaId) ?? 0) + 1);
  }
  const pasos = new Map<string, Tarea>();
  const buscando = new Set<string>();
  for (const t of datos.tareas) {
    if (t.estado !== "Pendiente") continue;
    if (t.tipo === "buscar contacto") buscando.add(t.empresaId);
    const actual = pasos.get(t.empresaId);
    if (!actual || compararPaso(t, actual) < 0) pasos.set(t.empresaId, t);
  }
  return datos.empresas.map((empresa) => ({
    empresa,
    contactos: contactos.get(empresa.id) ?? 0,
    oportunidadesAbiertas: abiertas.get(empresa.id) ?? 0,
    proximoPaso: pasos.get(empresa.id),
    buscandoContacto: buscando.has(empresa.id),
  }));
}

export function conteoPorFiltro(filas: FilaEmpresa[]): Record<FiltroEstado, number> {
  const conteo: Record<FiltroEstado, number> = {
    todas: filas.length,
    "sin-contacto": 0,
    "con-contacto": 0,
    "en-proceso": 0,
    clientes: 0,
    descartadas: 0,
  };
  for (const [filtro, estado] of Object.entries(ESTADO_POR_FILTRO) as [FiltroEstado, EstadoEmpresa][]) {
    conteo[filtro] = filas.filter((f) => f.empresa.estado === estado).length;
  }
  return conteo;
}

/** Minúsculas y sin acentos, para buscar "clinica" y encontrar "Clínica". */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

/** Aplica todo menos el filtro de estado (los conteos de las pestañas usan este resultado). */
export function filtrarSinEstado(filas: FilaEmpresa[], filtros: Filtros): FilaEmpresa[] {
  const texto = normalizar(filtros.texto);
  return filas.filter(({ empresa: e }) => {
    if (texto && !normalizar(`${e.nombre} ${e.sitioWeb}`).includes(texto)) return false;
    if (filtros.industria && e.industria !== filtros.industria) return false;
    if (filtros.pais && e.pais !== filtros.pais) return false;
    if (filtros.tamano && e.tamano !== filtros.tamano) return false;
    if (filtros.fuente && e.fuente !== filtros.fuente) return false;
    return true;
  });
}

export function filtrarPorEstado(filas: FilaEmpresa[], estado: FiltroEstado): FilaEmpresa[] {
  if (estado === "todas") return filas;
  return filas.filter((f) => f.empresa.estado === ESTADO_POR_FILTRO[estado]);
}

export function ordenar(filas: FilaEmpresa[], orden: Orden): FilaEmpresa[] {
  const clave = (f: FilaEmpresa) => (orden === "alta" ? f.empresa.fechaAlta : f.empresa.ultimaActividad);
  return [...filas].sort((a, b) => {
    const ca = clave(a);
    const cb = clave(b);
    if (ca !== cb) return ca < cb ? 1 : -1;
    return a.empresa.nombre.localeCompare(b.empresa.nombre, "es-MX");
  });
}

export function hayFiltrosActivos(filtros: Filtros): boolean {
  return Boolean(filtros.texto.trim() || filtros.industria || filtros.pais || filtros.tamano || filtros.fuente);
}

/** Valores distintos de un campo, ordenados, para los selects de filtro. */
export function valoresDistintos(empresas: Empresa[], campo: "industria" | "pais" | "tamano"): string[] {
  const valores = new Set(empresas.map((e) => e[campo]).filter(Boolean));
  if (campo === "tamano") return [...valores].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  return [...valores].sort((a, b) => a.localeCompare(b, "es-MX"));
}

export const TAMANOS = ["1-10", "11-50", "51-200", "201-500", "500+"];

/** Países más comunes primero; el resto se escribe con el código ISO. */
export const PAISES = ["MX", "CO", "CL", "AR", "PE", "ES", "US"];

const nombresPais = new Intl.DisplayNames(["es-MX"], { type: "region" });

/** "MX" → "México". Si el código no es válido, lo devuelve tal cual. */
export function nombrePais(codigo: string): string {
  if (!codigo) return "";
  try {
    return nombresPais.of(codigo.toUpperCase()) ?? codigo;
  } catch {
    return codigo;
  }
}

/**
 * Por qué una empresa no puede pasar a `estado` con un cambio manual, o `null` si sí puede.
 * Las reglas automáticas (primer contacto, primera oportunidad, oportunidad ganada) siguen aplicando.
 */
export function motivoNoAplica(fila: FilaEmpresa, estado: EstadoEmpresa): string | null {
  if (fila.empresa.estado === estado) return `Ya está en ${estado}.`;
  switch (estado) {
    case "Identificada":
      return fila.contactos > 0 ? "Tiene contactos." : null;
    case "Con contacto":
      return fila.contactos === 0 ? "No tiene contactos." : null;
    case "En proceso":
      return fila.oportunidadesAbiertas === 0 ? "No tiene oportunidades abiertas." : null;
    default:
      return null;
  }
}

/** Estado que le corresponde a una empresa según sus datos, para reactivar una descartada. */
export function estadoSegunDatos(fila: FilaEmpresa, datos: DatosCrm): EstadoEmpresa {
  if (datos.oportunidades.some((o) => o.empresaId === fila.empresa.id && o.estado === "Ganada")) return "Cliente";
  if (fila.oportunidadesAbiertas > 0) return "En proceso";
  if (fila.contactos > 0) return "Con contacto";
  return "Identificada";
}

/** Normaliza un sitio web a "dominio.com/ruta", sin protocolo ni "www.". */
export function limpiarSitio(sitio: string): string {
  return sitio
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "");
}

export function pareceSitio(sitio: string): boolean {
  return /^[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/.test(limpiarSitio(sitio));
}
