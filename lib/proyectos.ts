// Lecturas y cambios para la página Proyectos.

import { HOY, config } from "@/lib/datos";
import { diasEntre } from "@/lib/formato";
import type { Datos } from "@/lib/store";
import type { Empresa, EtapaProyecto, Oportunidad, Proyecto } from "@/lib/tipos";

/** Días antes de la entrega a partir de los cuales se muestra la alerta. */
export const DIAS_ALERTA_ENTREGA = 7;

export type Alerta =
  | { tipo: "vencida"; dias: number }
  | { tipo: "proxima"; dias: number }
  | null;

export interface FilaProyecto {
  proyecto: Proyecto;
  empresa: Empresa | undefined;
  oportunidad: Oportunidad | undefined;
  alerta: Alerta;
}

/** Alerta si la entrega vence en menos de 7 días o ya venció (no aplica a Entregado). */
export function alertaEntrega(p: Proyecto, hoy: string = HOY): Alerta {
  if (p.etapa === "Entregado") return null;
  const dias = diasEntre(hoy, p.fechaEntrega);
  if (dias < 0) return { tipo: "vencida", dias: -dias };
  if (dias < DIAS_ALERTA_ENTREGA) return { tipo: "proxima", dias };
  return null;
}

export function filas(d: Datos): FilaProyecto[] {
  const empresas = new Map(d.empresas.map((e) => [e.id, e]));
  const oportunidades = new Map(d.oportunidades.map((o) => [o.id, o]));
  return d.proyectos.map((p) => ({
    proyecto: p,
    empresa: empresas.get(p.empresaId),
    oportunidad: p.oportunidadId ? oportunidades.get(p.oportunidadId) : undefined,
    alerta: alertaEntrega(p),
  }));
}

/* ---------- Filtros ---------- */

export interface FiltrosProyectos {
  cliente: string;
  responsable: string;
  etapa: EtapaProyecto | "";
}

export const FILTROS_VACIOS: FiltrosProyectos = { cliente: "", responsable: "", etapa: "" };

export function hayFiltros(f: FiltrosProyectos): boolean {
  return !!(f.cliente || f.responsable || f.etapa);
}

export function etapaValida(v: string | null): EtapaProyecto | "" {
  return config.etapasProyecto.find((e) => e === v) ?? "";
}

export function filtrar(lista: FilaProyecto[], f: FiltrosProyectos): FilaProyecto[] {
  return lista.filter(({ proyecto: p }) => {
    if (f.cliente && p.empresaId !== f.cliente) return false;
    if (f.responsable && p.responsable !== f.responsable) return false;
    if (f.etapa && p.etapa !== f.etapa) return false;
    return true;
  });
}

/** Empresas que tienen al menos un proyecto, ordenadas por nombre. */
export function clientes(lista: FilaProyecto[]): { id: string; nombre: string }[] {
  const m = new Map<string, string>();
  for (const { proyecto, empresa } of lista) {
    m.set(proyecto.empresaId, empresa?.nombre ?? "Empresa sin nombre");
  }
  return [...m].map(([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export function responsables(lista: FilaProyecto[]): string[] {
  return [...new Set(lista.map((x) => x.proyecto.responsable).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
}

/* ---------- Indicadores ---------- */

export interface Indicadores {
  activos: number;
  conAlerta: number;
  entregasMes: number;
  entregadosMes: number;
  valorEnCurso: number;
}

export function indicadores(lista: FilaProyecto[], hoy: string = HOY): Indicadores {
  const mes = hoy.slice(0, 7);
  let activos = 0;
  let conAlerta = 0;
  let entregasMes = 0;
  let entregadosMes = 0;
  let valorEnCurso = 0;
  for (const { proyecto: p, alerta } of lista) {
    const activo = p.etapa !== "Entregado";
    if (activo) {
      activos++;
      valorEnCurso += p.valor;
      if (alerta) conAlerta++;
    }
    if (p.fechaEntrega.slice(0, 7) === mes) {
      entregasMes++;
      if (!activo) entregadosMes++;
    }
  }
  return { activos, conAlerta, entregasMes, entregadosMes, valorEnCurso };
}

/** Orden: con alerta primero (más vencidas arriba), luego por fecha de entrega. */
export function ordenar(lista: FilaProyecto[]): FilaProyecto[] {
  const peso = (a: Alerta) => (a?.tipo === "vencida" ? 0 : a?.tipo === "proxima" ? 1 : 2);
  return [...lista].sort(
    (a, b) =>
      peso(a.alerta) - peso(b.alerta) ||
      a.proyecto.fechaEntrega.localeCompare(b.proyecto.fechaEntrega) ||
      a.proyecto.nombre.localeCompare(b.proyecto.nombre, "es"),
  );
}

/* ---------- Cambios ---------- */

/** Cambia la etapa; al entregar, el avance pasa a 100%. */
export function moverEtapaProyecto(d: Datos, id: string, etapa: EtapaProyecto): Datos {
  return {
    ...d,
    proyectos: d.proyectos.map((p) =>
      p.id !== id || p.etapa === etapa
        ? p
        : { ...p, etapa, avance: etapa === "Entregado" ? 100 : p.avance },
    ),
  };
}
