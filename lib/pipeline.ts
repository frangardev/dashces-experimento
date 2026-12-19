// Pipeline: lecturas y cambios de las oportunidades por etapa. Funciones puras.
import { config } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { compararTareas } from "@/lib/consultas";
import { estadoPorDatos } from "@/lib/empresas";
import { diasEntre } from "@/lib/fechas";
import type {
  Actividad,
  Contacto,
  Empresa,
  EtapaAbierta,
  MotivoPerdida,
  Oportunidad,
  Proyecto,
  Tarea,
} from "@/lib/tipos";

// ── Filtros ──────────────────────────────────────────────────────────────────

export type Vista = "abiertas" | "ganadas" | "perdidas";

export interface FiltrosPipeline {
  texto: string;
  servicio: string;
  fuente: string;
  responsable: string;
  /** Id de un rango de RANGOS_VALOR, o "" para todos. */
  rango: string;
}

export const FILTROS_VACIOS: FiltrosPipeline = {
  texto: "",
  servicio: "",
  fuente: "",
  responsable: "",
  rango: "",
};

export const RANGOS_VALOR: { id: string; label: string; min: number; max: number }[] = [
  { id: "hasta-50", label: "Hasta $50,000", min: 0, max: 50_000 },
  { id: "50-100", label: "$50,000 a $100,000", min: 50_000, max: 100_000 },
  { id: "100-200", label: "$100,000 a $200,000", min: 100_000, max: 200_000 },
  { id: "mas-200", label: "Más de $200,000", min: 200_000, max: Number.POSITIVE_INFINITY },
];

export function hayFiltros(f: FiltrosPipeline): boolean {
  return Object.values(f).some((v) => v.trim() !== "");
}

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function filtrarOportunidades(
  d: DatosCrm,
  oportunidades: Oportunidad[],
  f: FiltrosPipeline,
): Oportunidad[] {
  const q = normalizar(f.texto);
  const rango = RANGOS_VALOR.find((r) => r.id === f.rango);
  const empresas = new Map(d.empresas.map((e) => [e.id, e]));
  const contactos = new Map(d.contactos.map((c) => [c.id, c]));
  return oportunidades.filter((o) => {
    if (f.servicio && o.servicio !== f.servicio) return false;
    if (f.fuente && o.fuente !== f.fuente) return false;
    if (f.responsable && o.responsable !== f.responsable) return false;
    // El límite inferior es exclusivo salvo en el primer rango, para que cada monto caiga en uno solo.
    if (rango && !(o.valor <= rango.max && (rango.min === 0 ? o.valor >= 0 : o.valor > rango.min))) {
      return false;
    }
    if (q) {
      const texto = normalizar(
        [o.nombre, o.servicio, empresas.get(o.empresaId)?.nombre, contactos.get(o.contactoId)?.nombre]
          .filter(Boolean)
          .join(" "),
      );
      if (!texto.includes(q)) return false;
    }
    return true;
  });
}

export function responsables(oportunidades: Oportunidad[]): string[] {
  return [...new Set(oportunidades.map((o) => o.responsable).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, config.locale),
  );
}

// ── Lecturas ─────────────────────────────────────────────────────────────────

export function esEtapaAbierta(etapa: string): etapa is EtapaAbierta {
  return (config.etapas as string[]).includes(etapa);
}

export interface Totales {
  abierto: number;
  ponderado: number;
  cantidad: number;
}

export function totales(oportunidades: Oportunidad[]): Totales {
  return oportunidades.reduce(
    (t, o) => ({
      abierto: t.abierto + o.valor,
      ponderado: t.ponderado + (o.valor * o.probabilidad) / 100,
      cantidad: t.cantidad + 1,
    }),
    { abierto: 0, ponderado: 0, cantidad: 0 },
  );
}

/** Desde cuándo está la oportunidad en su etapa actual. */
export function desdeEtapa(o: Oportunidad): string {
  for (let i = o.historialEtapas.length - 1; i >= 0; i -= 1) {
    if (o.historialEtapas[i].etapa === o.etapa) return o.historialEtapas[i].desde;
  }
  return o.fechaCreacion;
}

export function diasEnEtapa(o: Oportunidad, hoy: string): number {
  return Math.max(0, diasEntre(desdeEtapa(o), hoy));
}

export function diasSinActividad(o: Oportunidad, hoy: string): number {
  return Math.max(0, diasEntre(o.ultimaActividad, hoy));
}

export function estaEstancada(o: Oportunidad, hoy: string): boolean {
  return diasSinActividad(o, hoy) > config.diasParaEstancada;
}

/** Próximo paso de cada oportunidad: su tarea pendiente más cercana. */
export function proximosPasos(tareas: Tarea[]): Map<string, Tarea> {
  const mapa = new Map<string, Tarea>();
  for (const t of [...tareas].filter((t) => t.estado === "Pendiente").sort(compararTareas)) {
    if (t.oportunidadId && !mapa.has(t.oportunidadId)) mapa.set(t.oportunidadId, t);
  }
  return mapa;
}

// ── Cambios ──────────────────────────────────────────────────────────────────

function conOportunidad(d: DatosCrm, id: string, cambio: (o: Oportunidad) => Oportunidad): DatosCrm {
  return { ...d, oportunidades: d.oportunidades.map((o) => (o.id === id ? cambio(o) : o)) };
}

/** Pasa la oportunidad a otra etapa abierta con la probabilidad por defecto de esa etapa. */
export function moverEtapa(d: DatosCrm, id: string, etapa: EtapaAbierta, hoy: string): DatosCrm {
  return conOportunidad(d, id, (o) =>
    o.etapa === etapa
      ? o
      : {
          ...o,
          etapa,
          probabilidad: config.probabilidadPorEtapa[etapa],
          historialEtapas: [...o.historialEtapas, { etapa, desde: hoy }],
        },
  );
}

function notaDeCierre(o: Oportunidad, id: string, hoy: string, resumen: string): Actividad {
  return {
    id,
    tipo: "nota",
    fecha: hoy,
    resumen,
    oportunidadId: o.id,
    empresaId: o.empresaId,
    contactoId: o.contactoId,
  };
}

function conEstadoEmpresa(d: DatosCrm, empresaId: string): DatosCrm {
  return {
    ...d,
    empresas: d.empresas.map((e) =>
      e.id === empresaId && e.estado !== "Descartada" ? { ...e, estado: estadoPorDatos(d, e.id) } : e,
    ),
  };
}

export interface DatosGanada {
  valorFinal: number;
  hoy: string;
  actividadId: string;
  resumen: string;
  /** Si viene, se crea el proyecto. */
  proyecto: Proyecto | null;
}

export function ganarOportunidad(d: DatosCrm, o: Oportunidad, g: DatosGanada): DatosCrm {
  let x = conOportunidad(d, o.id, (actual) => ({
    ...actual,
    etapa: "Ganada",
    estado: "Ganada",
    valor: g.valorFinal,
    probabilidad: 100,
    fechaCierre: g.hoy,
    motivoPerdida: null,
    ultimaActividad: g.hoy,
  }));
  x = { ...x, actividades: [...x.actividades, notaDeCierre(o, g.actividadId, g.hoy, g.resumen)] };
  if (g.proyecto) x = { ...x, proyectos: [...x.proyectos, g.proyecto] };
  x = {
    ...x,
    empresas: x.empresas.map((e) =>
      e.id === o.empresaId ? { ...e, estado: "Cliente", ultimaActividad: g.hoy } : e,
    ),
  };
  return x;
}

export interface DatosPerdida {
  motivo: MotivoPerdida;
  hoy: string;
  actividadId: string;
  resumen: string;
}

export function perderOportunidad(d: DatosCrm, o: Oportunidad, p: DatosPerdida): DatosCrm {
  let x = conOportunidad(d, o.id, (actual) => ({
    ...actual,
    etapa: "Perdida",
    estado: "Perdida",
    probabilidad: 0,
    fechaCierre: p.hoy,
    motivoPerdida: p.motivo,
    ultimaActividad: p.hoy,
  }));
  x = { ...x, actividades: [...x.actividades, notaDeCierre(o, p.actividadId, p.hoy, p.resumen)] };
  return conEstadoEmpresa(x, o.empresaId);
}

/** Lo que hace falta para deshacer un cambio sin pisar lo que pasó después. */
export interface Respaldo {
  oportunidades?: Oportunidad[];
  empresas?: Empresa[];
  quitarOportunidades?: string[];
  quitarEmpresas?: string[];
  quitarContactos?: string[];
  quitarTareas?: string[];
  quitarActividades?: string[];
  quitarProyectos?: string[];
}

function reemplazar<T extends { id: string }>(lista: T[], previos: T[] = [], quitar: string[] = []): T[] {
  const porId = new Map(previos.map((p) => [p.id, p]));
  const fuera = new Set(quitar);
  return lista.filter((x) => !fuera.has(x.id)).map((x) => porId.get(x.id) ?? x);
}

export function restaurar(d: DatosCrm, r: Respaldo): DatosCrm {
  return {
    ...d,
    oportunidades: reemplazar(d.oportunidades, r.oportunidades, r.quitarOportunidades),
    empresas: reemplazar(d.empresas, r.empresas, r.quitarEmpresas),
    contactos: reemplazar<Contacto>(d.contactos, [], r.quitarContactos),
    tareas: reemplazar<Tarea>(d.tareas, [], r.quitarTareas),
    actividades: reemplazar<Actividad>(d.actividades, [], r.quitarActividades),
    proyectos: reemplazar<Proyecto>(d.proyectos, [], r.quitarProyectos),
  };
}
