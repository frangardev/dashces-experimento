// Proyectos: filas con su cliente, alertas de entrega, filtros, indicadores y cambio de etapa.

import { actualizarCRM, type DatosCRM } from "@/lib/estado";
import { HOY } from "@/lib/crm";
import { diasEntre } from "@/lib/formato";
import type { Empresa, EtapaProyecto, Proyecto } from "@/lib/tipos";

/** Días antes de la entrega a partir de los cuales se avisa. */
export const DIAS_ALERTA_ENTREGA = 7;

export type AlertaEntrega = "vencida" | "proxima" | null;

export interface FilaProyecto {
  proyecto: Proyecto;
  cliente: Empresa | undefined;
  /** Días que faltan para la entrega (negativo si ya pasó). */
  diasParaEntrega: number;
  alerta: AlertaEntrega;
}

export function filasProyectos(datos: DatosCRM, hoy: string = HOY): FilaProyecto[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));
  return datos.proyectos
    .map((proyecto) => {
      const diasParaEntrega = diasEntre(hoy, proyecto.fechaEntrega);
      const activo = proyecto.etapa !== "Entregado";
      const alerta: AlertaEntrega = !activo
        ? null
        : diasParaEntrega < 0
          ? "vencida"
          : diasParaEntrega < DIAS_ALERTA_ENTREGA
            ? "proxima"
            : null;
      return { proyecto, cliente: empresas.get(proyecto.empresaId), diasParaEntrega, alerta };
    })
    .sort((a, b) => a.proyecto.fechaEntrega.localeCompare(b.proyecto.fechaEntrega));
}

export function nombreCliente(fila: FilaProyecto): string {
  return fila.cliente?.nombre ?? "Cliente sin nombre";
}

// ── Filtros ────────────────────────────────────────────────────────────────

export interface FiltrosProyectos {
  cliente: string;
  responsable: string;
  etapa: EtapaProyecto | "";
}

export const FILTROS_INICIALES: FiltrosProyectos = { cliente: "", responsable: "", etapa: "" };

export function filtrar(filas: FilaProyecto[], f: FiltrosProyectos): FilaProyecto[] {
  return filas.filter(({ proyecto: p }) => {
    if (f.cliente && p.empresaId !== f.cliente) return false;
    if (f.responsable && p.responsable !== f.responsable) return false;
    if (f.etapa && p.etapa !== f.etapa) return false;
    return true;
  });
}

export function hayFiltros(f: FiltrosProyectos): boolean {
  return Boolean(f.cliente || f.responsable || f.etapa);
}

// ── Indicadores ────────────────────────────────────────────────────────────

export function indicadores(filas: FilaProyecto[], hoy: string = HOY) {
  const mes = hoy.slice(0, 7);
  const activos = filas.filter((f) => f.proyecto.etapa !== "Entregado");
  const delMes = filas.filter((f) => f.proyecto.fechaEntrega.slice(0, 7) === mes);
  return {
    activos: activos.length,
    alertas: activos.filter((f) => f.alerta !== null).length,
    vencidos: activos.filter((f) => f.alerta === "vencida").length,
    entregasMes: delMes.length,
    entregadosMes: delMes.filter((f) => f.proyecto.etapa === "Entregado").length,
    valorEnCurso: activos.reduce((suma, f) => suma + f.proyecto.valor, 0),
  };
}

// ── Cambios ────────────────────────────────────────────────────────────────

/**
 * Mueve un proyecto a otra etapa. Al pasar a Entregado el avance queda en 100%.
 * Devuelve el proyecto como estaba, para deshacer.
 */
export function moverEtapaProyecto(id: string, etapa: EtapaProyecto): Proyecto | null {
  let respaldo: Proyecto | null = null;
  actualizarCRM((d) => {
    const actual = d.proyectos.find((p) => p.id === id);
    if (!actual || actual.etapa === etapa) return d;
    respaldo = actual;
    return {
      ...d,
      proyectos: d.proyectos.map((p) =>
        p.id === id ? { ...p, etapa, avance: etapa === "Entregado" ? 100 : p.avance } : p,
      ),
    };
  });
  return respaldo;
}

/** Restaura un proyecto como estaba antes de un cambio. */
export function restaurarProyecto(respaldo: Proyecto) {
  actualizarCRM((d) => ({
    ...d,
    proyectos: d.proyectos.map((p) => (p.id === respaldo.id ? respaldo : p)),
  }));
}
