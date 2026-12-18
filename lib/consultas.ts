// Cálculos sobre el estado del CRM que comparten las vistas.

import type { DatosCRM } from "@/lib/estado";
import type { Empresa, Oportunidad, Prioridad, Tarea, TipoTarea } from "@/lib/tipos";

const moneda = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

export function formatoMoneda(valor: number): string {
  return moneda.format(valor);
}

export const ETIQUETA_TIPO_TAREA: Record<TipoTarea, string> = {
  "enviar propuesta": "Propuesta",
  seguimiento: "Seguimiento",
  llamada: "Llamada",
  "buscar contacto": "Investigación",
  "preparar diagnóstico": "Diagnóstico",
};

export const ORDEN_PRIORIDAD: Record<Prioridad, number> = { Alta: 0, Media: 1, Baja: 2 };

const PREPOSICION: [RegExp, string][] = [
  [/^(enviar|dar seguimiento|escribir|responder)/i, "a"],
  [/^(agendar|llamada|reunión|hacer)/i, "con"],
  [/^(preparar)/i, "para"],
];

/**
 * Título de tarea que empieza con verbo y nombra el objeto:
 * "Dar seguimiento · Kinetia" → "Dar seguimiento a Kinetia",
 * "Llamada de diagnóstico con Pago Claro" → "Hacer llamada de diagnóstico con Pago Claro".
 */
export function tituloConVerbo(titulo: string): string {
  let t = titulo.trim();
  const partes = t.split(" · ");
  if (partes.length === 2) {
    const [accion, objeto] = partes;
    const prep = PREPOSICION.find(([re]) => re.test(accion))?.[1] ?? "con";
    t = `${accion} ${prep} ${objeto}`;
  }
  if (/^(llamada|reunión)\b/i.test(t)) t = `Hacer ${t.charAt(0).toLowerCase()}${t.slice(1)}`;
  return t;
}

export function tareasPendientes(datos: DatosCRM): Tarea[] {
  return datos.tareas.filter((t) => t.estado === "Pendiente");
}

/** Orden dentro de un grupo: fecha, hora (las que tienen hora primero) y prioridad. */
export function compararTareas(a: Tarea, b: Tarea): number {
  if (a.vencimiento !== b.vencimiento) return a.vencimiento < b.vencimiento ? -1 : 1;
  if (a.hora !== b.hora) {
    if (!a.hora) return 1;
    if (!b.hora) return -1;
    return a.hora < b.hora ? -1 : 1;
  }
  return ORDEN_PRIORIDAD[a.prioridad] - ORDEN_PRIORIDAD[b.prioridad];
}

/** Oportunidades abiertas sin ninguna tarea pendiente (rompen la regla del próximo paso). */
export function oportunidadesSinProximoPaso(datos: DatosCRM): Oportunidad[] {
  const conTarea = new Set(tareasPendientes(datos).map((t) => t.oportunidadId).filter(Boolean));
  return datos.oportunidades
    .filter((o) => o.estado === "Abierta" && !conTarea.has(o.id))
    .sort((a, b) => (a.ultimaActividad < b.ultimaActividad ? -1 : a.ultimaActividad > b.ultimaActividad ? 1 : 0));
}

/** Empresas en estado Identificada, de la más reciente a la más antigua. */
export function empresasPorInvestigar(datos: DatosCRM): Empresa[] {
  return datos.empresas
    .filter((e) => e.estado === "Identificada")
    .sort((a, b) => (a.fechaAlta < b.fechaAlta ? 1 : a.fechaAlta > b.fechaAlta ? -1 : 0));
}

export const TAMANOS = ["1-10", "11-50", "51-200", "201-500", "500+"] as const;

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

/** "https://www.Empresa.mx/" → "empresa.mx" */
export function normalizarSitio(sitio: string): string {
  return sitio
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

export function rutaOportunidad(id: string): string {
  return `/oportunidades/${id}`;
}

export function rutaEmpresa(id: string): string {
  return `/empresas?empresa=${id}`;
}
