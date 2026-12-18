// Cálculos de la página Proyectos. Funciones puras sobre los datos del CRM.

import { config } from "@/lib/datos";
import { diferenciaDias } from "@/lib/fechas";
import type { DatosCrm } from "@/lib/store";
import type { Empresa, EtapaProyecto, Proyecto } from "@/lib/tipos";

/** Días antes de la entrega a partir de los cuales se alerta. */
export const DIAS_ALERTA_ENTREGA = 7;

export type AlertaEntrega = "vencida" | "proxima" | null;

export interface FilaProyecto {
  proyecto: Proyecto;
  empresa: Empresa | undefined;
  /** Nombre visible del cliente. */
  nombreCliente: string;
  /** Días de hoy a la entrega (negativo si ya pasó). */
  diasParaEntrega: number;
  alerta: AlertaEntrega;
}

export function esEtapaProyecto(valor: string | null | undefined): valor is EtapaProyecto {
  return !!valor && (config.etapasProyecto as string[]).includes(valor);
}

export function filasProyectos(datos: DatosCrm, hoy: string): FilaProyecto[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e]));
  return datos.proyectos.map((proyecto) => {
    const empresa = empresas.get(proyecto.empresaId);
    const diasParaEntrega = diferenciaDias(hoy, proyecto.fechaEntrega);
    const activo = proyecto.etapa !== "Entregado";
    const alerta: AlertaEntrega = !activo
      ? null
      : diasParaEntrega < 0
        ? "vencida"
        : diasParaEntrega < DIAS_ALERTA_ENTREGA
          ? "proxima"
          : null;
    return {
      proyecto,
      empresa,
      nombreCliente: empresa?.nombre ?? "Cliente sin registro",
      diasParaEntrega,
      alerta,
    };
  });
}

/** "Venció hace 3 días", "Vence hoy", "Vence mañana", "Vence en 4 días". */
export function textoAlerta(f: FilaProyecto): string {
  const d = f.diasParaEntrega;
  if (d < 0) return d === -1 ? "Venció ayer" : `Venció hace ${-d} días`;
  if (d === 0) return "Vence hoy";
  if (d === 1) return "Vence mañana";
  return `Vence en ${d} días`;
}

// ——— Filtros ———

export interface FiltrosProyectos {
  cliente: string;
  responsable: string;
  etapa: string;
}

export const FILTROS_VACIOS: FiltrosProyectos = { cliente: "", responsable: "", etapa: "" };

export function filtrarProyectos(filas: FilaProyecto[], f: FiltrosProyectos): FilaProyecto[] {
  return filas.filter(({ proyecto: p }) => {
    if (f.cliente && p.empresaId !== f.cliente) return false;
    if (f.responsable && p.responsable !== f.responsable) return false;
    if (f.etapa && p.etapa !== f.etapa) return false;
    return true;
  });
}

// ——— Indicadores ———

export interface IndicadoresProyectos {
  activos: number;
  /** Activos con la entrega vencida o a menos de 7 días. */
  conAlerta: number;
  /** Proyectos con fecha de entrega en el mes de hoy. */
  entregasMes: number;
  /** De las entregas del mes, cuántas ya están en Entregado. */
  entregadasMes: number;
  valorEnCurso: number;
}

export function indicadores(filas: FilaProyecto[], hoy: string): IndicadoresProyectos {
  const mes = hoy.slice(0, 7);
  return filas.reduce(
    (t, { proyecto: p, alerta }) => {
      const activo = p.etapa !== "Entregado";
      const delMes = p.fechaEntrega.slice(0, 7) === mes;
      return {
        activos: t.activos + Number(activo),
        conAlerta: t.conAlerta + Number(alerta !== null),
        entregasMes: t.entregasMes + Number(delMes),
        entregadasMes: t.entregadasMes + Number(delMes && !activo),
        valorEnCurso: t.valorEnCurso + (activo ? p.valor : 0),
      };
    },
    { activos: 0, conAlerta: 0, entregasMes: 0, entregadasMes: 0, valorEnCurso: 0 },
  );
}

/** Orden: vencidos, luego próximos a vencer, luego por fecha de entrega. */
export function ordenProyectos(a: FilaProyecto, b: FilaProyecto): number {
  const peso = (f: FilaProyecto) => (f.alerta === "vencida" ? 0 : f.alerta === "proxima" ? 1 : 2);
  return peso(a) - peso(b) || a.proyecto.fechaEntrega.localeCompare(b.proyecto.fechaEntrega);
}
