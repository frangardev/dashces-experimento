// Cálculos de la página Empresas. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import type { Datos } from "@/lib/store";
import type { Empresa, EstadoEmpresa, Oportunidad, Tarea } from "@/lib/tipos";

export const PAISES: Record<string, string> = {
  MX: "México",
  CO: "Colombia",
  CL: "Chile",
  ES: "España",
  AR: "Argentina",
  PE: "Perú",
  US: "Estados Unidos",
};

export function nombrePais(codigo: string): string {
  return PAISES[codigo] ?? codigo;
}

export const TAMANOS = ["1-10", "11-50", "51-200", "201-500", "500+"];

export const MOTIVOS_DESCARTE = [
  "No encaja con nuestros servicios",
  "Sin presupuesto",
  "Ya tiene proveedor",
  "Lo hace internamente",
  "No es el momento",
  "Cerró o cambió de giro",
] as const;

// ─── Filtros rápidos por estado ───────────────────────────────────────────

export type FiltroEstado = "todas" | EstadoEmpresa;

export const FILTROS_ESTADO: { valor: FiltroEstado; etiqueta: string }[] = [
  { valor: "todas", etiqueta: "Todas" },
  { valor: "Identificada", etiqueta: "Sin contacto" },
  { valor: "Con contacto", etiqueta: "Con contacto" },
  { valor: "En proceso", etiqueta: "En proceso" },
  { valor: "Cliente", etiqueta: "Clientes" },
  { valor: "Descartada", etiqueta: "Descartadas" },
];

/** Lee el filtro de la URL: ?estado=Identificada o ?filtro=sin-contacto. */
export function filtroDesdeURL(estado: string | null, filtro: string | null): FiltroEstado {
  if (filtro === "sin-contacto") return "Identificada";
  if (estado && (config.estadosEmpresa as string[]).includes(estado)) return estado as EstadoEmpresa;
  return "todas";
}

// ─── Filas de la tabla ────────────────────────────────────────────────────

export interface FilaEmpresa {
  empresa: Empresa;
  contactos: number;
  /** Fecha más reciente entre el campo de la empresa y sus actividades. */
  ultimaActividad: string;
  /** Tarea pendiente que vence primero. */
  proximoPaso: Tarea | undefined;
  tareaBuscarPendiente: boolean;
  oportunidadesAbiertas: Oportunidad[];
}

export function filasEmpresas(datos: Datos): FilaEmpresa[] {
  const contactos = new Map<string, number>();
  for (const c of datos.contactos) contactos.set(c.empresaId, (contactos.get(c.empresaId) ?? 0) + 1);

  const ultima = new Map<string, string>();
  for (const a of datos.actividades) {
    if (a.fecha > (ultima.get(a.empresaId) ?? "")) ultima.set(a.empresaId, a.fecha);
  }

  const proximo = new Map<string, Tarea>();
  const conBuscar = new Set<string>();
  for (const t of datos.tareas) {
    if (t.estado !== "Pendiente") continue;
    if (t.tipo === "buscar contacto") conBuscar.add(t.empresaId);
    const actual = proximo.get(t.empresaId);
    if (
      !actual ||
      t.vencimiento < actual.vencimiento ||
      (t.vencimiento === actual.vencimiento && (t.hora ?? "99") < (actual.hora ?? "99"))
    ) {
      proximo.set(t.empresaId, t);
    }
  }

  const abiertas = new Map<string, Oportunidad[]>();
  for (const o of datos.oportunidades) {
    if (o.estado !== "Abierta") continue;
    abiertas.set(o.empresaId, [...(abiertas.get(o.empresaId) ?? []), o]);
  }

  return datos.empresas.map((empresa) => {
    const deActividades = ultima.get(empresa.id) ?? "";
    return {
      empresa,
      contactos: contactos.get(empresa.id) ?? 0,
      ultimaActividad: deActividades > empresa.ultimaActividad ? deActividades : empresa.ultimaActividad,
      proximoPaso: proximo.get(empresa.id),
      tareaBuscarPendiente: conBuscar.has(empresa.id),
      oportunidadesAbiertas: abiertas.get(empresa.id) ?? [],
    };
  });
}

// ─── Barra de filtros ─────────────────────────────────────────────────────

export type Orden = "alta" | "actividad";

export interface Filtros {
  texto: string;
  industria: string;
  pais: string;
  tamano: string;
  fuente: string;
}

export const FILTROS_VACIOS: Filtros = { texto: "", industria: "", pais: "", tamano: "", fuente: "" };

export function hayFiltros(f: Filtros): boolean {
  return Object.values(f).some((v) => v.trim() !== "");
}

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

export function aplicarFiltros(filas: FilaEmpresa[], f: Filtros): FilaEmpresa[] {
  const q = normalizar(f.texto.trim());
  return filas.filter(({ empresa: e }) => {
    if (q && !normalizar(`${e.nombre} ${e.sitioWeb}`).includes(q)) return false;
    if (f.industria && e.industria !== f.industria) return false;
    if (f.pais && e.pais !== f.pais) return false;
    if (f.tamano && e.tamano !== f.tamano) return false;
    if (f.fuente && e.fuente !== f.fuente) return false;
    return true;
  });
}

export function ordenar(filas: FilaEmpresa[], orden: Orden): FilaEmpresa[] {
  const clave = (f: FilaEmpresa) => (orden === "alta" ? f.empresa.fechaAlta : f.ultimaActividad);
  return [...filas].sort(
    (a, b) => clave(b).localeCompare(clave(a)) || a.empresa.nombre.localeCompare(b.empresa.nombre, config.locale),
  );
}

export function contarPorEstado(filas: FilaEmpresa[]): Record<FiltroEstado, number> {
  const r = { todas: filas.length } as Record<FiltroEstado, number>;
  for (const e of config.estadosEmpresa) r[e] = 0;
  for (const f of filas) r[f.empresa.estado] += 1;
  return r;
}

/** Valores distintos de un campo, ordenados, para llenar un filtro. */
export function opciones(empresas: Empresa[], campo: "industria" | "pais" | "tamano"): string[] {
  const valores = [...new Set(empresas.map((e) => e[campo]).filter(Boolean))];
  if (campo === "tamano") return valores.sort((a, b) => indiceTamano(a) - indiceTamano(b));
  return valores.sort((a, b) => a.localeCompare(b, config.locale));
}

function indiceTamano(t: string) {
  const i = TAMANOS.indexOf(t);
  return i === -1 ? TAMANOS.length : i;
}

/** "https://www.Empresa.mx/" → "empresa.mx", para comparar y mostrar sitios. */
export function dominio(sitio: string): string {
  return sitio
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}
