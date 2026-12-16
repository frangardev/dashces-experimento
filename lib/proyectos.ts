// Cálculos de la página Proyectos. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import { diasEntre } from "@/lib/fechas";
import type { Datos } from "@/lib/store";
import type { Empresa, EtapaProyecto, Proyecto } from "@/lib/tipos";

/** Días antes de la entrega a partir de los cuales un proyecto activo se marca con alerta. */
export const DIAS_ALERTA_ENTREGA = 7;

export type VistaProyectos = "tablero" | "tabla";

export interface FiltrosProyectos {
  cliente: string;
  responsable: string;
  etapa: EtapaProyecto | "";
}

export function filtrosDesdeURL(p: URLSearchParams): FiltrosProyectos {
  const etapa = p.get("etapa");
  return {
    cliente: p.get("cliente") ?? "",
    responsable: p.get("responsable") ?? "",
    etapa: etapa && (config.etapasProyecto as string[]).includes(etapa) ? (etapa as EtapaProyecto) : "",
  };
}

export function vistaDesdeURL(valor: string | null): VistaProyectos {
  return valor === "tabla" ? "tabla" : "tablero";
}

export function hayFiltros(f: FiltrosProyectos) {
  return Boolean(f.cliente || f.responsable || f.etapa);
}

export type Alerta = { tipo: "vencida"; dias: number } | { tipo: "proxima"; dias: number } | null;

export interface FilaProyecto {
  proyecto: Proyecto;
  cliente: Empresa | undefined;
  /** Días de hoy a la fecha de entrega (negativo si ya pasó). */
  diasParaEntrega: number;
  alerta: Alerta;
}

export function activo(p: Proyecto) {
  return p.etapa !== "Entregado";
}

export function alertaDe(p: Proyecto, dias: number): Alerta {
  if (!activo(p)) return null;
  if (dias < 0) return { tipo: "vencida", dias: -dias };
  if (dias < DIAS_ALERTA_ENTREGA) return { tipo: "proxima", dias };
  return null;
}

export function filas(datos: Datos, hoy: string): FilaProyecto[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));
  return datos.proyectos.map((p) => {
    const diasParaEntrega = diasEntre(hoy, p.fechaEntrega);
    return { proyecto: p, cliente: empresas.get(p.empresaId), diasParaEntrega, alerta: alertaDe(p, diasParaEntrega) };
  });
}

export function filtrar(lista: FilaProyecto[], f: FiltrosProyectos): FilaProyecto[] {
  return lista.filter(({ proyecto: p }) => {
    if (f.cliente && p.empresaId !== f.cliente) return false;
    if (f.responsable && p.responsable !== f.responsable) return false;
    if (f.etapa && p.etapa !== f.etapa) return false;
    return true;
  });
}

/** Activos primero, y dentro de cada grupo por fecha de entrega (la más cercana arriba). */
export function ordenar(lista: FilaProyecto[]): FilaProyecto[] {
  return [...lista].sort(
    (a, b) =>
      Number(!activo(a.proyecto)) - Number(!activo(b.proyecto)) ||
      a.proyecto.fechaEntrega.localeCompare(b.proyecto.fechaEntrega),
  );
}

export function porEtapa(lista: FilaProyecto[]): Record<EtapaProyecto, FilaProyecto[]> {
  const columnas = Object.fromEntries(config.etapasProyecto.map((e) => [e, [] as FilaProyecto[]])) as Record<
    EtapaProyecto,
    FilaProyecto[]
  >;
  for (const f of ordenar(lista)) columnas[f.proyecto.etapa]?.push(f);
  return columnas;
}

export interface Indicadores {
  activos: number;
  conAlerta: number;
  /** Proyectos con fecha de entrega en el mes de `hoy`. */
  entregasMes: number;
  entregadosMes: number;
  valorEnCurso: number;
}

export function indicadores(lista: FilaProyecto[], hoy: string): Indicadores {
  const mes = hoy.slice(0, 7);
  const r: Indicadores = { activos: 0, conAlerta: 0, entregasMes: 0, entregadosMes: 0, valorEnCurso: 0 };
  for (const { proyecto: p, alerta } of lista) {
    if (activo(p)) {
      r.activos += 1;
      r.valorEnCurso += p.valor;
      if (alerta) r.conAlerta += 1;
    }
    if (p.fechaEntrega.startsWith(mes)) {
      r.entregasMes += 1;
      if (!activo(p)) r.entregadosMes += 1;
    }
  }
  return r;
}

/** Empresas que tienen al menos un proyecto, para el filtro de cliente. */
export function clientes(lista: FilaProyecto[]): { id: string; nombre: string }[] {
  const m = new Map<string, string>();
  for (const { proyecto: p, cliente } of lista) m.set(p.empresaId, cliente?.nombre ?? "Empresa sin nombre");
  return [...m].map(([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export function responsables(lista: FilaProyecto[]): string[] {
  return [...new Set(lista.map((f) => f.proyecto.responsable).filter(Boolean))].sort();
}
