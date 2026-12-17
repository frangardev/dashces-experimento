// Lecturas y cambios para la página Pipeline.

import { HOY, config } from "@/lib/datos";
import { RESPONSABLE, nuevoId } from "@/lib/acciones";
import { ultimaActividadDe } from "@/lib/consultas";
import { estadoSegunDatos } from "@/lib/empresas";
import { diasEntre, normalizar } from "@/lib/formato";
import type { Datos } from "@/lib/store";
import type {
  Contacto,
  Empresa,
  EtapaAbierta,
  Fuente,
  MotivoPerdida,
  Oportunidad,
  Proyecto,
  Servicio,
  Tarea,
} from "@/lib/tipos";

/* ---------- Tarjetas ---------- */

export interface TarjetaOportunidad {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  contacto: Contacto | undefined;
  diasEnEtapa: number;
  diasSinActividad: number;
  estancada: boolean;
  proximoPaso: Tarea | null;
  tareasPendientes: number;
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

/** Fecha en que la oportunidad entró a su etapa actual. */
export function entradaEtapa(o: Oportunidad): string {
  return o.historialEtapas.at(-1)?.desde ?? o.fechaCreacion;
}

/** "Estancada": más de `diasParaEstancada` días sin actividad. */
export function estaEstancada(diasSinActividad: number): boolean {
  return diasSinActividad > config.diasParaEstancada;
}

export function tarjetas(d: Datos): TarjetaOportunidad[] {
  const pendientes = new Map<string, Tarea[]>();
  for (const t of d.tareas) {
    if (t.estado !== "Pendiente" || !t.oportunidadId) continue;
    const lista = pendientes.get(t.oportunidadId) ?? [];
    lista.push(t);
    pendientes.set(t.oportunidadId, lista);
  }
  const empresas = new Map(d.empresas.map((e) => [e.id, e]));
  const contactos = new Map(d.contactos.map((c) => [c.id, c]));

  return d.oportunidades.map((o) => {
    const tareas = (pendientes.get(o.id) ?? []).sort(compararTareas);
    const diasSinActividad = Math.max(0, diasEntre(ultimaActividadDe(d, o), HOY));
    return {
      oportunidad: o,
      empresa: empresas.get(o.empresaId),
      contacto: contactos.get(o.contactoId),
      diasEnEtapa: Math.max(0, diasEntre(entradaEtapa(o), HOY)),
      diasSinActividad,
      estancada: o.estado === "Abierta" && estaEstancada(diasSinActividad),
      proximoPaso: tareas[0] ?? null,
      tareasPendientes: tareas.length,
    };
  });
}

/* ---------- Filtros ---------- */

export const RANGOS_VALOR = [
  { clave: "lt30", etiqueta: "Menos de $30,000", min: 0, max: 30_000 },
  { clave: "30-100", etiqueta: "$30,000 a $100,000", min: 30_000, max: 100_000 },
  { clave: "100-150", etiqueta: "$100,000 a $150,000", min: 100_000, max: 150_000 },
  { clave: "gte150", etiqueta: "$150,000 o más", min: 150_000, max: Infinity },
] as const;

export type ClaveRango = (typeof RANGOS_VALOR)[number]["clave"];

export type Vista = "abiertas" | "ganada" | "perdida";

export function vistaValida(v: string | null): Vista {
  return v === "ganada" || v === "perdida" ? v : "abiertas";
}

export interface FiltrosPipeline {
  texto: string;
  servicio: Servicio | "";
  fuente: Fuente | "";
  responsable: string;
  rango: ClaveRango | "";
  /** Solo aplica a la vista de perdidas. */
  motivo: MotivoPerdida | "";
}

export const FILTROS_VACIOS: FiltrosPipeline = {
  texto: "",
  servicio: "",
  fuente: "",
  responsable: "",
  rango: "",
  motivo: "",
};

export function hayFiltros(f: FiltrosPipeline): boolean {
  return !!(f.texto.trim() || f.servicio || f.fuente || f.responsable || f.rango || f.motivo);
}

function deLista<T extends string>(v: string | null, lista: readonly T[]): T | "" {
  return v && (lista as readonly string[]).includes(v) ? (v as T) : "";
}

/** Filtros iniciales a partir de la URL (?fuente=…&servicio=…&motivo=…). */
export function filtrosDesdeUrl(p: URLSearchParams): FiltrosPipeline {
  return {
    ...FILTROS_VACIOS,
    texto: p.get("q") ?? "",
    servicio: deLista(p.get("servicio"), config.servicios),
    fuente: deLista(p.get("fuente"), config.fuentes),
    motivo: deLista(p.get("motivo"), config.motivosPerdida),
    rango: deLista(p.get("valor"), RANGOS_VALOR.map((r) => r.clave)),
  };
}

export function filtrar(lista: TarjetaOportunidad[], f: FiltrosPipeline, vista: Vista): TarjetaOportunidad[] {
  const q = normalizar(f.texto);
  const rango = RANGOS_VALOR.find((r) => r.clave === f.rango);
  return lista.filter(({ oportunidad: o, empresa, contacto }) => {
    if (q) {
      const campos = [empresa?.nombre ?? "", contacto?.nombre ?? "", o.nombre, o.servicio];
      if (!campos.some((c) => normalizar(c).includes(q))) return false;
    }
    if (f.servicio && o.servicio !== f.servicio) return false;
    if (f.fuente && o.fuente !== f.fuente) return false;
    if (f.responsable && o.responsable !== f.responsable) return false;
    if (rango && (o.valor < rango.min || o.valor >= rango.max)) return false;
    if (vista === "perdida" && f.motivo && o.motivoPerdida !== f.motivo) return false;
    return true;
  });
}

export function responsables(d: Datos): string[] {
  return [...new Set(d.oportunidades.map((o) => o.responsable).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
}

/* ---------- Totales ---------- */

export interface Totales {
  cantidad: number;
  valor: number;
  ponderado: number;
}

export function totales(lista: TarjetaOportunidad[]): Totales {
  return lista.reduce(
    (t, { oportunidad: o }) => ({
      cantidad: t.cantidad + 1,
      valor: t.valor + o.valor,
      ponderado: t.ponderado + (o.valor * o.probabilidad) / 100,
    }),
    { cantidad: 0, valor: 0, ponderado: 0 },
  );
}

/** Orden dentro de una columna: estancadas primero, luego más días en la etapa. */
export function ordenarColumna(lista: TarjetaOportunidad[]): TarjetaOportunidad[] {
  return [...lista].sort(
    (a, b) =>
      Number(b.estancada) - Number(a.estancada) ||
      b.diasEnEtapa - a.diasEnEtapa ||
      b.oportunidad.valor - a.oportunidad.valor,
  );
}

/* ---------- Cambios ---------- */

function conOportunidad(d: Datos, id: string, cambio: (o: Oportunidad) => Oportunidad): Datos {
  return { ...d, oportunidades: d.oportunidades.map((o) => (o.id === id ? cambio(o) : o)) };
}

/** Cambia la etapa y asigna la probabilidad por defecto de la nueva etapa. */
export function moverEtapa(d: Datos, id: string, etapa: EtapaAbierta): Datos {
  return conOportunidad(d, id, (o) =>
    o.estado !== "Abierta" || o.etapa === etapa
      ? o
      : {
          ...o,
          etapa,
          probabilidad: config.probabilidadPorEtapa[etapa],
          historialEtapas: [...o.historialEtapas, { etapa, desde: HOY }],
          ultimaActividad: HOY,
        },
  );
}

/** Quita las tareas pendientes de una oportunidad (al cerrarla). */
function cancelarTareas(d: Datos, oportunidadId: string): Datos {
  return {
    ...d,
    tareas: d.tareas.filter((t) => !(t.estado === "Pendiente" && t.oportunidadId === oportunidadId)),
  };
}

/** Recalcula el estado de la empresa tras cerrar una oportunidad (respeta Descartada). */
function recalcularEmpresa(d: Datos, empresaId: string): Datos {
  return {
    ...d,
    empresas: d.empresas.map((e) =>
      e.id === empresaId && e.estado !== "Descartada"
        ? { ...e, estado: estadoSegunDatos(d, empresaId), ultimaActividad: HOY }
        : e,
    ),
  };
}

export function marcarPerdida(
  d: Datos,
  id: string,
  motivo: MotivoPerdida,
  opciones: { cancelarTareas: boolean },
): Datos {
  const o = d.oportunidades.find((x) => x.id === id);
  if (!o || o.estado !== "Abierta") return d;
  let r = conOportunidad(d, id, (x) => ({
    ...x,
    etapa: "Perdida",
    estado: "Perdida",
    probabilidad: 0,
    motivoPerdida: motivo,
    fechaCierre: HOY,
    ultimaActividad: HOY,
  }));
  if (opciones.cancelarTareas) r = cancelarTareas(r, id);
  return recalcularEmpresa(r, o.empresaId);
}

export interface DatosProyecto {
  fechaInicio: string;
  fechaEntrega: string;
}

export function marcarGanada(
  d: Datos,
  id: string,
  valorFinal: number,
  opciones: { proyecto: DatosProyecto | null; cancelarTareas: boolean },
): { datos: Datos; proyectoId: string | null } {
  const o = d.oportunidades.find((x) => x.id === id);
  if (!o || o.estado !== "Abierta") return { datos: d, proyectoId: null };
  let r = conOportunidad(d, id, (x) => ({
    ...x,
    etapa: "Ganada",
    estado: "Ganada",
    valor: valorFinal,
    probabilidad: 100,
    motivoPerdida: null,
    fechaCierre: HOY,
    ultimaActividad: HOY,
  }));
  let proyectoId: string | null = null;
  if (opciones.proyecto) {
    proyectoId = nuevoId(r.proyectos, "pro");
    const proyecto: Proyecto = {
      id: proyectoId,
      nombre: o.nombre,
      empresaId: o.empresaId,
      oportunidadId: o.id,
      valor: valorFinal,
      etapa: "Arranque",
      fechaInicio: opciones.proyecto.fechaInicio,
      fechaEntrega: opciones.proyecto.fechaEntrega,
      avance: 0,
      responsable: o.responsable || RESPONSABLE,
    };
    r = { ...r, proyectos: [...r.proyectos, proyecto] };
  }
  if (opciones.cancelarTareas) r = cancelarTareas(r, id);
  r = {
    ...r,
    empresas: r.empresas.map((e) =>
      e.id === o.empresaId ? { ...e, estado: "Cliente", motivoDescarte: null, ultimaActividad: HOY } : e,
    ),
  };
  return { datos: r, proyectoId };
}
