// Proyectos: lecturas y cambios del trabajo después de ganar una venta. Funciones puras.
import { config } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { aFecha, diasEntre } from "@/lib/fechas";
import type { EtapaProyecto, Proyecto } from "@/lib/tipos";

/** Días antes de la entrega en que un proyecto activo se marca como próximo a vencer. */
export const DIAS_ALERTA = 7;

export type VistaProyectos = "tablero" | "tabla";

// ── Filtros ──────────────────────────────────────────────────────────────────

export interface FiltrosProyectos {
  /** Id de la empresa cliente, o "" para todas. */
  cliente: string;
  responsable: string;
  /** Etapa del proyecto, o "" para todas. */
  etapa: string;
}

export const FILTROS_VACIOS: FiltrosProyectos = { cliente: "", responsable: "", etapa: "" };

export function hayFiltros(f: FiltrosProyectos): boolean {
  return Object.values(f).some((v) => v !== "");
}

/** Aplica cliente y responsable; la etapa se aplica aparte para que los indicadores no dependan de ella. */
export function filtrarPorPersona(proyectos: Proyecto[], f: FiltrosProyectos): Proyecto[] {
  return proyectos.filter(
    (p) =>
      (!f.cliente || p.empresaId === f.cliente) && (!f.responsable || p.responsable === f.responsable),
  );
}

export function filtrarPorEtapa(proyectos: Proyecto[], f: FiltrosProyectos): Proyecto[] {
  return f.etapa ? proyectos.filter((p) => p.etapa === f.etapa) : proyectos;
}

export function responsablesDe(proyectos: Proyecto[]): string[] {
  return [...new Set(proyectos.map((p) => p.responsable).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, config.locale),
  );
}

// ── Lecturas ─────────────────────────────────────────────────────────────────

export function esEtapaProyecto(etapa: string): etapa is EtapaProyecto {
  return (config.etapasProyecto as string[]).includes(etapa);
}

export function estaActivo(p: Proyecto): boolean {
  return p.etapa !== "Entregado";
}

export type Alerta =
  | { tipo: "vencida"; dias: number }
  | { tipo: "proxima"; dias: number }
  | null;

/** Alerta de entrega: vencida, o que vence en menos de DIAS_ALERTA días. Solo en proyectos activos. */
export function alertaDe(p: Proyecto, hoy: string): Alerta {
  if (!estaActivo(p)) return null;
  const dias = diasEntre(hoy, p.fechaEntrega);
  if (dias < 0) return { tipo: "vencida", dias: -dias };
  if (dias < DIAS_ALERTA) return { tipo: "proxima", dias };
  return null;
}

export function textoAlerta(a: NonNullable<Alerta>): string {
  if (a.tipo === "vencida") return a.dias === 1 ? "Venció ayer" : `Venció hace ${a.dias} días`;
  if (a.dias === 0) return "Vence hoy";
  if (a.dias === 1) return "Vence mañana";
  return `Vence en ${a.dias} días`;
}

/** "23 feb", o "23 feb 2028" si no es del año de hoy. */
export function fechaEntrega(iso: string, hoy: string): string {
  const mismoAno = iso.slice(0, 4) === hoy.slice(0, 4);
  return new Intl.DateTimeFormat(config.locale, {
    day: "numeric",
    month: "short",
    ...(mismoAno ? {} : { year: "numeric" }),
  })
    .format(aFecha(iso))
    .replace(".", "");
}

export interface Indicadores {
  activos: number;
  valorEnCurso: number;
  entregasMes: number;
  entregadosMes: number;
  vencidos: number;
  proximos: number;
}

export function indicadores(proyectos: Proyecto[], hoy: string): Indicadores {
  const mes = hoy.slice(0, 7);
  const r: Indicadores = { activos: 0, valorEnCurso: 0, entregasMes: 0, entregadosMes: 0, vencidos: 0, proximos: 0 };
  for (const p of proyectos) {
    if (estaActivo(p)) {
      r.activos += 1;
      r.valorEnCurso += p.valor;
    }
    if (p.fechaEntrega.slice(0, 7) === mes) {
      r.entregasMes += 1;
      if (!estaActivo(p)) r.entregadosMes += 1;
    }
    const alerta = alertaDe(p, hoy);
    if (alerta?.tipo === "vencida") r.vencidos += 1;
    if (alerta?.tipo === "proxima") r.proximos += 1;
  }
  return r;
}

/** Activos primero, por fecha de entrega; los entregados al final, del más reciente al más antiguo. */
export function ordenar(proyectos: Proyecto[]): Proyecto[] {
  return [...proyectos].sort((a, b) => {
    const activoA = estaActivo(a);
    if (activoA !== estaActivo(b)) return activoA ? -1 : 1;
    return activoA
      ? a.fechaEntrega.localeCompare(b.fechaEntrega)
      : b.fechaEntrega.localeCompare(a.fechaEntrega);
  });
}

// ── Cambios ──────────────────────────────────────────────────────────────────

/** Pasa el proyecto a otra etapa. Al entregarlo, el avance queda en 100%. */
export function moverProyecto(d: DatosCrm, id: string, etapa: EtapaProyecto): DatosCrm {
  return {
    ...d,
    proyectos: d.proyectos.map((p) =>
      p.id === id && p.etapa !== etapa
        ? { ...p, etapa, avance: etapa === "Entregado" ? 100 : p.avance }
        : p,
    ),
  };
}

/** Devuelve un proyecto a como estaba (para deshacer). */
export function restaurarProyecto(d: DatosCrm, previo: Proyecto): DatosCrm {
  return { ...d, proyectos: d.proyectos.map((p) => (p.id === previo.id ? previo : p)) };
}
