// Pipeline: tarjetas del tablero, filtros y cambios de etapa, ganar y perder oportunidades.

import { config } from "@/lib/datos";
import { actualizarCRM, nuevoId, type DatosCRM } from "@/lib/estado";
import { HOY } from "@/lib/crm";
import { diasEntre } from "@/lib/formato";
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

// ── Filas ──────────────────────────────────────────────────────────────────

export interface FilaPipeline {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  contacto: Contacto | undefined;
  /** Tarea pendiente más próxima de la oportunidad. */
  proximoPaso: Tarea | undefined;
  diasEnEtapa: number;
  diasSinActividad: number;
  estancada: boolean;
}

function ordenarTareas(a: Tarea, b: Tarea): number {
  return a.vencimiento.localeCompare(b.vencimiento) || (a.hora ?? "99:99").localeCompare(b.hora ?? "99:99");
}

export function filasPipeline(datos: DatosCRM, hoy: string = HOY): FilaPipeline[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));
  const contactos = new Map(datos.contactos.map((c) => [c.id, c]));
  const pasos = new Map<string, Tarea>();
  for (const tarea of [...datos.tareas].sort(ordenarTareas)) {
    if (tarea.estado === "Pendiente" && tarea.oportunidadId && !pasos.has(tarea.oportunidadId)) {
      pasos.set(tarea.oportunidadId, tarea);
    }
  }
  return datos.oportunidades.map((oportunidad) => {
    const entrada = oportunidad.historialEtapas.at(-1)?.desde ?? oportunidad.fechaCreacion;
    const diasSinActividad = Math.max(0, diasEntre(oportunidad.ultimaActividad, hoy));
    return {
      oportunidad,
      empresa: empresas.get(oportunidad.empresaId),
      contacto: contactos.get(oportunidad.contactoId),
      proximoPaso: pasos.get(oportunidad.id),
      diasEnEtapa: Math.max(0, diasEntre(entrada, hoy)),
      diasSinActividad,
      estancada: oportunidad.estado === "Abierta" && diasSinActividad > config.diasParaEstancada,
    };
  });
}

// ── Filtros ────────────────────────────────────────────────────────────────

export type Vista = "abiertas" | "Ganada" | "Perdida";

export const RANGOS_VALOR = [
  { value: "0-50000", label: "Menos de $50,000", min: 0, max: 50000 },
  { value: "50000-100000", label: "$50,000 a $100,000", min: 50000, max: 100000 },
  { value: "100000-200000", label: "$100,000 a $200,000", min: 100000, max: 200000 },
  { value: "200000-", label: "Más de $200,000", min: 200000, max: Infinity },
] as const;

export interface FiltrosPipeline {
  vista: Vista;
  texto: string;
  servicio: Servicio | "";
  fuente: Fuente | "";
  responsable: string;
  valor: string;
}

export const FILTROS_INICIALES: FiltrosPipeline = {
  vista: "abiertas",
  texto: "",
  servicio: "",
  fuente: "",
  responsable: "",
  valor: "",
};

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

/** Aplica todos los filtros menos la vista (abiertas, ganadas, perdidas). */
export function filtrarSinVista(filas: FilaPipeline[], f: FiltrosPipeline): FilaPipeline[] {
  const texto = normalizar(f.texto);
  const rango = RANGOS_VALOR.find((r) => r.value === f.valor);
  return filas.filter(({ oportunidad: o, empresa, contacto }) => {
    if (f.servicio && o.servicio !== f.servicio) return false;
    if (f.fuente && o.fuente !== f.fuente) return false;
    if (f.responsable && o.responsable !== f.responsable) return false;
    if (rango && (o.valor < rango.min || o.valor >= rango.max)) return false;
    if (texto) {
      const donde = normalizar([o.nombre, empresa?.nombre ?? "", contacto?.nombre ?? ""].join(" "));
      if (!donde.includes(texto)) return false;
    }
    return true;
  });
}

export function filtrarPorVista(filas: FilaPipeline[], vista: Vista): FilaPipeline[] {
  return filas.filter((f) => (vista === "abiertas" ? f.oportunidad.estado === "Abierta" : f.oportunidad.estado === vista));
}

export function hayFiltros(f: FiltrosPipeline): boolean {
  return (Object.keys(FILTROS_INICIALES) as (keyof FiltrosPipeline)[]).some(
    (campo) => campo !== "vista" && f[campo] !== FILTROS_INICIALES[campo],
  );
}

export function totales(filas: FilaPipeline[]) {
  return filas.reduce(
    (t, { oportunidad: o, estancada }) => ({
      abierto: t.abierto + o.valor,
      ponderado: t.ponderado + (o.valor * o.probabilidad) / 100,
      estancadas: t.estancadas + (estancada ? 1 : 0),
    }),
    { abierto: 0, ponderado: 0, estancadas: 0 },
  );
}

// ── Cambios ────────────────────────────────────────────────────────────────

/** Copia de lo que toca un cambio del pipeline, para poder deshacerlo. */
export interface RespaldoPipeline {
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  proyectoId: string | null;
}

function respaldar(d: DatosCRM, id: string): RespaldoPipeline | null {
  const oportunidad = d.oportunidades.find((o) => o.id === id);
  if (!oportunidad) return null;
  return { oportunidad, empresa: d.empresas.find((e) => e.id === oportunidad.empresaId), proyectoId: null };
}

/** Mueve una oportunidad abierta a otra etapa y le asigna la probabilidad por defecto de esa etapa. */
export function moverEtapa(id: string, etapa: EtapaAbierta): RespaldoPipeline | null {
  let respaldo: RespaldoPipeline | null = null;
  actualizarCRM((d) => {
    respaldo = respaldar(d, id);
    return {
      ...d,
      oportunidades: d.oportunidades.map((o) =>
        o.id === id && o.estado === "Abierta" && o.etapa !== etapa
          ? {
              ...o,
              etapa,
              probabilidad: config.probabilidadPorEtapa[etapa],
              historialEtapas: [...o.historialEtapas, { etapa, desde: HOY }],
            }
          : o,
      ),
    };
  });
  return respaldo;
}

/**
 * Marca una oportunidad como perdida con su motivo. Si la empresa se queda sin oportunidades
 * abiertas y no es cliente, vuelve a Con contacto.
 */
export function marcarPerdida(id: string, motivo: MotivoPerdida): RespaldoPipeline | null {
  let respaldo: RespaldoPipeline | null = null;
  actualizarCRM((d) => {
    respaldo = respaldar(d, id);
    if (!respaldo) return d;
    const empresaId = respaldo.oportunidad.empresaId;
    const otrasAbiertas = d.oportunidades.some(
      (o) => o.id !== id && o.empresaId === empresaId && o.estado === "Abierta",
    );
    return {
      ...d,
      oportunidades: d.oportunidades.map((o) =>
        o.id === id
          ? { ...o, estado: "Perdida", etapa: "Perdida", probabilidad: 0, motivoPerdida: motivo, fechaCierre: HOY }
          : o,
      ),
      empresas: d.empresas.map((e) =>
        e.id === empresaId && e.estado === "En proceso" && !otrasAbiertas ? { ...e, estado: "Con contacto" } : e,
      ),
    };
  });
  return respaldo;
}

export interface Ganancia {
  valorFinal: number;
  /** Si se crea el proyecto: su fecha de entrega. */
  proyecto: { fechaEntrega: string } | null;
}

/** Marca una oportunidad como ganada con su valor final. La empresa pasa a Cliente. */
export function marcarGanada(id: string, { valorFinal, proyecto }: Ganancia): RespaldoPipeline | null {
  let respaldo: RespaldoPipeline | null = null;
  actualizarCRM((d) => {
    respaldo = respaldar(d, id);
    if (!respaldo) return d;
    const { oportunidad } = respaldo;
    const nuevo: Proyecto | null = proyecto
      ? {
          id: nuevoId("pro"),
          nombre: oportunidad.nombre,
          empresaId: oportunidad.empresaId,
          oportunidadId: oportunidad.id,
          valor: valorFinal,
          etapa: "Arranque",
          fechaInicio: HOY,
          fechaEntrega: proyecto.fechaEntrega,
          avance: 0,
          responsable: oportunidad.responsable,
        }
      : null;
    respaldo.proyectoId = nuevo?.id ?? null;
    return {
      ...d,
      oportunidades: d.oportunidades.map((o) =>
        o.id === id
          ? { ...o, estado: "Ganada", etapa: "Ganada", probabilidad: 100, valor: valorFinal, fechaCierre: HOY }
          : o,
      ),
      empresas: d.empresas.map((e) => (e.id === oportunidad.empresaId ? { ...e, estado: "Cliente" } : e)),
      proyectos: nuevo ? [...d.proyectos, nuevo] : d.proyectos,
    };
  });
  return respaldo;
}

/** Deshace un cambio del pipeline. */
export function deshacer(respaldo: RespaldoPipeline) {
  actualizarCRM((d) => ({
    ...d,
    oportunidades: d.oportunidades.map((o) => (o.id === respaldo.oportunidad.id ? respaldo.oportunidad : o)),
    empresas: respaldo.empresa
      ? d.empresas.map((e) => (e.id === respaldo.empresa?.id ? respaldo.empresa : e))
      : d.empresas,
    proyectos: respaldo.proyectoId ? d.proyectos.filter((p) => p.id !== respaldo.proyectoId) : d.proyectos,
  }));
}
