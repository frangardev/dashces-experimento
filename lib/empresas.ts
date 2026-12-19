// Consultas y cambios de la página Empresas.
import { config } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { compararTareas } from "@/lib/consultas";
import { diasEntre } from "@/lib/fechas";
import type { Empresa, EstadoEmpresa, Tarea } from "@/lib/tipos";

// ── Filtros rápidos por estado ───────────────────────────────────────────────

export type FiltroEstado =
  | "todas"
  | "sin-contacto"
  | "con-contacto"
  | "en-proceso"
  | "clientes"
  | "descartadas";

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

/** Estado de empresa → estado del componente StatusLabel. */
export const ESTADO_ETIQUETA = {
  Identificada: "no-contact",
  "Con contacto": "contacted",
  "En proceso": "in-progress",
  Cliente: "client",
  Descartada: "discarded",
} as const satisfies Record<EstadoEmpresa, string>;

/** Nombre visible de cada estado, igual que StatusLabel. */
export const NOMBRE_ESTADO: Record<EstadoEmpresa, string> = {
  Identificada: "Sin contacto",
  "Con contacto": "Con contacto",
  "En proceso": "En proceso",
  Cliente: "Cliente",
  Descartada: "Descartada",
};

// ── Barra de filtros ─────────────────────────────────────────────────────────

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

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function aplicarFiltros(empresas: Empresa[], f: Filtros): Empresa[] {
  const q = normalizar(f.texto);
  return empresas.filter(
    (e) =>
      (!q || normalizar(e.nombre).includes(q) || normalizar(e.sitioWeb).includes(q)) &&
      (!f.industria || e.industria === f.industria) &&
      (!f.pais || e.pais === f.pais) &&
      (!f.tamano || e.tamano === f.tamano) &&
      (!f.fuente || e.fuente === f.fuente),
  );
}

export function ordenar(empresas: Empresa[], orden: Orden): Empresa[] {
  const campo = orden === "alta" ? "fechaAlta" : "ultimaActividad";
  return [...empresas].sort((a, b) => {
    if (a[campo] !== b[campo]) return a[campo] < b[campo] ? 1 : -1;
    return a.nombre.localeCompare(b.nombre, config.locale);
  });
}

export const TAMANOS = ["1-10", "11-50", "51-200", "201-500", "Más de 500"];

/** Países con nombre: los de los datos y los más comunes en la región. */
export const PAISES = ["MX", "CO", "CL", "AR", "PE", "ES", "US"];

const nombresPais = new Intl.DisplayNames([config.locale], { type: "region" });

export function nombrePais(codigo: string): string {
  if (!codigo) return "";
  try {
    return nombresPais.of(codigo) ?? codigo;
  } catch {
    return codigo;
  }
}

export function etiquetaTamano(tamano: string): string {
  return tamano ? `${tamano} personas` : "";
}

function unicos(valores: string[]): string[] {
  return [...new Set(valores.filter(Boolean))];
}

export function opcionesFiltro(empresas: Empresa[]) {
  const tamanos = unicos(empresas.map((e) => e.tamano));
  return {
    industrias: unicos(empresas.map((e) => e.industria)).sort((a, b) => a.localeCompare(b, config.locale)),
    paises: unicos(empresas.map((e) => e.pais)).sort((a, b) =>
      nombrePais(a).localeCompare(nombrePais(b), config.locale),
    ),
    tamanos: [
      ...TAMANOS.filter((t) => tamanos.includes(t)),
      ...tamanos.filter((t) => !TAMANOS.includes(t)),
    ],
  };
}

// ── Datos por empresa ────────────────────────────────────────────────────────

export interface Resumen {
  contactos: number;
  proximoPaso: Tarea | undefined;
}

export function resumenPorEmpresa(d: DatosCrm): Map<string, Resumen> {
  const mapa = new Map<string, Resumen>();
  const de = (id: string) => {
    let r = mapa.get(id);
    if (!r) {
      r = { contactos: 0, proximoPaso: undefined };
      mapa.set(id, r);
    }
    return r;
  };
  for (const c of d.contactos) de(c.empresaId).contactos += 1;
  for (const t of d.tareas) {
    if (t.estado !== "Pendiente") continue;
    const r = de(t.empresaId);
    if (!r.proximoPaso || compararTareas(t, r.proximoPaso) < 0) r.proximoPaso = t;
  }
  return mapa;
}

/** El estado que le toca a una empresa por sus datos, sin contar si se descartó. */
export function estadoPorDatos(d: DatosCrm, empresaId: string): EstadoEmpresa {
  const opps = d.oportunidades.filter((o) => o.empresaId === empresaId);
  if (opps.some((o) => o.estado === "Ganada") || d.proyectos.some((p) => p.empresaId === empresaId)) {
    return "Cliente";
  }
  if (opps.some((o) => o.estado === "Abierta")) return "En proceso";
  if (d.contactos.some((c) => c.empresaId === empresaId)) return "Con contacto";
  return "Identificada";
}

// ── Textos ───────────────────────────────────────────────────────────────────

export function recortar(texto: string, max = 56): string {
  const limpio = texto.trim();
  if (limpio.length <= max) return limpio;
  return `${limpio.slice(0, max).replace(/[\s,.;:]+\S*$/, "")}…`;
}

/** "Hoy", "Ayer", "Hace 5 días", "Hace 3 semanas", "Hace 4 meses". */
export function haceCuanto(iso: string, hoy: string): string {
  const d = diasEntre(iso, hoy);
  if (d <= 0) return "Hoy";
  if (d === 1) return "Ayer";
  if (d < 14) return `Hace ${d} días`;
  if (d < 60) return `Hace ${Math.round(d / 7)} semanas`;
  if (d < 365) return `Hace ${Math.round(d / 30)} meses`;
  const anos = Math.round(d / 365);
  return anos === 1 ? "Hace 1 año" : `Hace ${anos} años`;
}

/** Sitio web sin protocolo ni barra final: "https://www.nova.mx/" → "nova.mx". */
export function limpiarSitio(sitio: string): string {
  return sitio
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "")
    .toLowerCase();
}

export function esSitioValido(sitio: string): boolean {
  return /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?$/i.test(sitio);
}

// ── Descartar ────────────────────────────────────────────────────────────────

export const MOTIVOS_DESCARTE = [
  "No encaja",
  "Sin presupuesto",
  "Ya tiene proveedor",
  "Lo hará internamente",
  "No es el momento",
  "No hay forma de contactarla",
  "Cerró o cambió de giro",
];

/** Cambia el estado de varias empresas. Al salir de Descartada se borra el motivo. */
export function cambiarEstado(
  d: DatosCrm,
  ids: string[],
  estado: EstadoEmpresa,
  motivo: string | null = null,
): DatosCrm {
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

/** Vuelve a poner las empresas como estaban (para Deshacer). */
export function restaurarEmpresas(d: DatosCrm, previas: Empresa[]): DatosCrm {
  const porId = new Map(previas.map((e) => [e.id, e]));
  return { ...d, empresas: d.empresas.map((e) => porId.get(e.id) ?? e) };
}
