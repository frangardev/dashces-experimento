// Cálculos de la página Proyectos. Funciones puras sobre los datos del CRM.

import type { DatosCrm } from "@/lib/crm";
import { diasEntre } from "@/lib/fechas";
import type { Empresa, EtapaProyecto, Oportunidad, Proyecto } from "@/lib/tipos";

/** Días antes de la entrega a partir de los cuales se avisa. */
export const DIAS_ALERTA = 7;

export type VistaProyectos = "tablero" | "tabla";

export const VISTAS_PROYECTOS: { value: VistaProyectos; label: string }[] = [
  { value: "tablero", label: "Tablero" },
  { value: "tabla", label: "Tabla" },
];

export interface FiltrosProyectos {
  cliente: string;
  responsable: string;
  etapa: EtapaProyecto | "";
}

export const FILTROS_PROYECTOS_INICIALES: FiltrosProyectos = { cliente: "", responsable: "", etapa: "" };

export function hayFiltrosProyectos(f: FiltrosProyectos): boolean {
  return Boolean(f.cliente || f.responsable || f.etapa);
}

/** Alerta de entrega: vence en menos de 7 días o ya venció. Solo en proyectos no entregados. */
export type AlertaEntrega =
  | { tipo: "vencida"; dias: number }
  | { tipo: "proxima"; dias: number };

export interface FilaProyecto {
  proyecto: Proyecto;
  cliente: Empresa | undefined;
  oportunidad: Oportunidad | undefined;
  /** Días de hoy a la entrega (negativo si ya pasó). */
  diasParaEntrega: number;
  alerta: AlertaEntrega | null;
}

export function alertaEntrega(p: Proyecto, hoy: string): AlertaEntrega | null {
  if (p.etapa === "Entregado") return null;
  const dias = diasEntre(hoy, p.fechaEntrega);
  if (dias < 0) return { tipo: "vencida", dias: -dias };
  if (dias < DIAS_ALERTA) return { tipo: "proxima", dias };
  return null;
}

/** "Venció hace 3 días", "Vence hoy", "Vence mañana", "Vence en 4 días". */
export function textoAlerta(a: AlertaEntrega): string {
  if (a.tipo === "vencida") return a.dias === 1 ? "Venció ayer" : `Venció hace ${a.dias} días`;
  if (a.dias === 0) return "Vence hoy";
  if (a.dias === 1) return "Vence mañana";
  return `Vence en ${a.dias} días`;
}

export function filasProyectos(datos: DatosCrm, hoy: string): FilaProyecto[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));
  const oportunidades = new Map(datos.oportunidades.map((o) => [o.id, o]));
  return datos.proyectos.map((proyecto) => ({
    proyecto,
    cliente: empresas.get(proyecto.empresaId),
    oportunidad: proyecto.oportunidadId ? oportunidades.get(proyecto.oportunidadId) : undefined,
    diasParaEntrega: diasEntre(hoy, proyecto.fechaEntrega),
    alerta: alertaEntrega(proyecto, hoy),
  }));
}

export function filtrarProyectos(lista: FilaProyecto[], f: FiltrosProyectos): FilaProyecto[] {
  return lista.filter(({ proyecto: p }) => {
    if (f.cliente && p.empresaId !== f.cliente) return false;
    if (f.responsable && p.responsable !== f.responsable) return false;
    if (f.etapa && p.etapa !== f.etapa) return false;
    return true;
  });
}

/** Con alerta primero (las vencidas antes), luego por fecha de entrega. Entregados: el más reciente arriba. */
export function ordenarProyectos(lista: FilaProyecto[]): FilaProyecto[] {
  const peso = (f: FilaProyecto) => (f.alerta?.tipo === "vencida" ? 0 : f.alerta ? 1 : 2);
  return [...lista].sort((a, b) => {
    const entregadoA = a.proyecto.etapa === "Entregado";
    const entregadoB = b.proyecto.etapa === "Entregado";
    if (entregadoA !== entregadoB) return entregadoA ? 1 : -1;
    if (entregadoA) return b.proyecto.fechaEntrega.localeCompare(a.proyecto.fechaEntrega);
    return peso(a) - peso(b) || a.proyecto.fechaEntrega.localeCompare(b.proyecto.fechaEntrega);
  });
}

export function porEtapaProyecto(
  lista: FilaProyecto[],
  etapas: EtapaProyecto[],
): Map<EtapaProyecto, FilaProyecto[]> {
  const mapa = new Map<EtapaProyecto, FilaProyecto[]>(etapas.map((e) => [e, []]));
  for (const f of ordenarProyectos(lista)) mapa.get(f.proyecto.etapa)?.push(f);
  return mapa;
}

export interface IndicadoresProyectos {
  activos: number;
  conAlerta: number;
  /** Proyectos con fecha de entrega en el mes de hoy (cualquier etapa). */
  entregasMes: number;
  /** De las entregas del mes, cuántas ya están entregadas. */
  entregadasMes: number;
  /** Suma del valor de los proyectos no entregados. */
  valorEnCurso: number;
}

export function indicadores(lista: FilaProyecto[], hoy: string): IndicadoresProyectos {
  const mes = hoy.slice(0, 7);
  const activos = lista.filter((f) => f.proyecto.etapa !== "Entregado");
  const delMes = lista.filter((f) => f.proyecto.fechaEntrega.slice(0, 7) === mes);
  return {
    activos: activos.length,
    conAlerta: activos.filter((f) => f.alerta).length,
    entregasMes: delMes.length,
    entregadasMes: delMes.filter((f) => f.proyecto.etapa === "Entregado").length,
    valorEnCurso: activos.reduce((s, f) => s + f.proyecto.valor, 0),
  };
}
