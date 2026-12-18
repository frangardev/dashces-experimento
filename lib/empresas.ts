// Cálculos de la página Empresas. Funciones puras sobre los datos del CRM.

import { diaMes, diferenciaDias } from "@/lib/fechas";
import { tituloTarea } from "@/lib/hoy";
import type { DatosCrm } from "@/lib/store";
import type { Contacto, Empresa, EstadoEmpresa, Oportunidad, Tarea } from "@/lib/tipos";

// ——— Catálogos ———

export const PAISES: Record<string, string> = {
  MX: "México",
  CO: "Colombia",
  CL: "Chile",
  PE: "Perú",
  AR: "Argentina",
  ES: "España",
  US: "Estados Unidos",
};

export const nombrePais = (codigo: string) => PAISES[codigo] ?? codigo;

export const TAMANOS = ["1-10", "11-50", "51-200", "201-500", "501+"];

export const MOTIVOS_DESCARTE = [
  "No encaja",
  "Sin presupuesto",
  "Ya tiene proveedor",
  "Lo hará internamente",
  "Cerró o cambió de giro",
  "Duplicada",
] as const;

export type MotivoDescarte = (typeof MOTIVOS_DESCARTE)[number];

// ——— Filtros por estado ———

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

/** Estado de la empresa en los valores de `StatusLabel`. */
export const STATUS_UI = {
  Identificada: "no-contact",
  "Con contacto": "contacted",
  "En proceso": "in-progress",
  Cliente: "client",
  Descartada: "discarded",
} as const satisfies Record<EstadoEmpresa, string>;

/** Texto visible del estado; "Identificada" se muestra como "Sin contacto". */
export const ETIQUETA_ESTADO: Record<EstadoEmpresa, string> = {
  Identificada: "Sin contacto",
  "Con contacto": "Con contacto",
  "En proceso": "En proceso",
  Cliente: "Cliente",
  Descartada: "Descartada",
};

// ——— Filas ———

export interface FilaEmpresa {
  empresa: Empresa;
  contactos: Contacto[];
  abiertas: Oportunidad[];
  ganadas: number;
  proximoPaso: Tarea | undefined;
  proximoPasoTitulo: string;
  /** Hay una tarea "buscar contacto" pendiente. */
  buscandoContacto: boolean;
}

export function filasEmpresas(datos: DatosCrm): FilaEmpresa[] {
  const contactos = agrupar(datos.contactos, (c) => c.empresaId);
  const oportunidades = agrupar(datos.oportunidades, (o) => o.empresaId);
  const pendientes = agrupar(
    datos.tareas.filter((t) => t.estado === "Pendiente"),
    (t) => t.empresaId,
  );

  return datos.empresas.map((empresa) => {
    const tareas = (pendientes.get(empresa.id) ?? []).sort(
      (a, b) => a.vencimiento.localeCompare(b.vencimiento) || (a.hora ?? "99").localeCompare(b.hora ?? "99"),
    );
    const opps = oportunidades.get(empresa.id) ?? [];
    const proximoPaso = tareas[0];
    return {
      empresa,
      contactos: contactos.get(empresa.id) ?? [],
      abiertas: opps.filter((o) => o.estado === "Abierta"),
      ganadas: opps.filter((o) => o.estado === "Ganada").length,
      proximoPaso,
      proximoPasoTitulo: proximoPaso ? tituloTarea(proximoPaso) : "",
      buscandoContacto: tareas.some((t) => t.tipo === "buscar contacto"),
    };
  });
}

function agrupar<T>(lista: T[], clave: (x: T) => string): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const x of lista) {
    const k = clave(x);
    const grupo = mapa.get(k);
    if (grupo) grupo.push(x);
    else mapa.set(k, [x]);
  }
  return mapa;
}

export function conteosPorEstado(filas: FilaEmpresa[]): Record<FiltroEstado, number> {
  const conteos = Object.fromEntries(FILTROS_ESTADO.map((f) => [f.value, 0])) as Record<FiltroEstado, number>;
  for (const fila of filas) {
    conteos.todas += 1;
    const filtro = FILTROS_ESTADO.find((f) => f.estado === fila.empresa.estado);
    if (filtro) conteos[filtro.value] += 1;
  }
  return conteos;
}

// ——— Filtrado y orden ———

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

export const FILTROS_VACIOS: Omit<Filtros, "estado" | "orden"> = {
  texto: "",
  industria: "",
  pais: "",
  tamano: "",
  fuente: "",
};

export const normalizar = (t: string) =>
  t
    .toLocaleLowerCase("es-MX")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export function filtrarEmpresas(filas: FilaEmpresa[], f: Filtros): FilaEmpresa[] {
  const estado = FILTROS_ESTADO.find((x) => x.value === f.estado)?.estado ?? null;
  const q = normalizar(f.texto.trim());
  return filas
    .filter(({ empresa: e }) => {
      if (estado && e.estado !== estado) return false;
      if (q && !normalizar(`${e.nombre} ${e.sitioWeb}`).includes(q)) return false;
      if (f.industria && e.industria !== f.industria) return false;
      if (f.pais && e.pais !== f.pais) return false;
      if (f.tamano && e.tamano !== f.tamano) return false;
      if (f.fuente && e.fuente !== f.fuente) return false;
      return true;
    })
    .sort((a, b) => {
      const ea = a.empresa;
      const eb = b.empresa;
      const principal =
        f.orden === "alta"
          ? eb.fechaAlta.localeCompare(ea.fechaAlta)
          : eb.ultimaActividad.localeCompare(ea.ultimaActividad);
      return principal || ea.nombre.localeCompare(eb.nombre, "es");
    });
}

/** Valores distintos de un campo, ordenados, para las listas de filtros. */
export function valoresDe(empresas: Empresa[], campo: "industria" | "pais" | "tamano"): string[] {
  const valores = [...new Set(empresas.map((e) => e[campo]).filter(Boolean))];
  if (campo === "tamano") {
    const pos = (t: string) => (TAMANOS.indexOf(t) === -1 ? 99 : TAMANOS.indexOf(t));
    return valores.sort((a, b) => pos(a) - pos(b));
  }
  if (campo === "pais") return valores.sort((a, b) => nombrePais(a).localeCompare(nombrePais(b), "es"));
  return valores.sort((a, b) => a.localeCompare(b, "es"));
}

// ——— Cambio de estado en lote ———

/**
 * Por qué una empresa no puede pasar a `destino`, o `null` si puede.
 * Los estados siguen a los datos: "Sin contacto" no puede tener contactos, "Con contacto" necesita
 * al menos uno y "En proceso" necesita una oportunidad abierta.
 */
export function bloqueoCambioEstado(fila: FilaEmpresa, destino: EstadoEmpresa): string | null {
  if (fila.empresa.estado === destino) return "ya está en ese estado";
  switch (destino) {
    case "Identificada":
      return fila.contactos.length ? "tiene contactos" : null;
    case "Con contacto":
      return fila.contactos.length ? null : "no tiene contactos";
    case "En proceso":
      return fila.abiertas.length ? null : "no tiene oportunidades abiertas";
    default:
      return null;
  }
}

// ——— Formato ———

/** "Hoy", "Ayer", "Hace 4 días", "12 ene", "12 ene 2025". */
export function haceCuanto(iso: string, hoy: string): string {
  const dias = diferenciaDias(iso, hoy);
  if (dias <= 0) return "Hoy";
  if (dias === 1) return "Ayer";
  if (dias < 7) return `Hace ${dias} días`;
  return iso.slice(0, 4) === hoy.slice(0, 4) ? diaMes(iso) : `${diaMes(iso)} ${iso.slice(0, 4)}`;
}

/** Quita protocolo y "/" final: "https://nova.mx/" → "nova.mx". */
export function dominio(sitio: string): string {
  return sitio.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

export function urlSitio(sitio: string): string {
  return /^https?:\/\//i.test(sitio) ? sitio : `https://${sitio}`;
}

/** Un sitio web plausible: algo con punto y sin espacios ("nova.mx", "https://nova.com/es"). */
export function esSitioValido(sitio: string): boolean {
  return /^[^\s.]+(\.[^\s.]+)+(\/\S*)?$/.test(dominio(sitio));
}
