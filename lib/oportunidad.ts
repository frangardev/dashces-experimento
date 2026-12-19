// Detalle de oportunidad: lecturas y cambios. Funciones puras.
import { config } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { aFecha, diasEntre, fechaRelativa } from "@/lib/fechas";
import type { Actividad, Contacto, EtapaAbierta, Oportunidad, TipoActividad } from "@/lib/tipos";

/**
 * Días que la oportunidad pasó en cada etapa abierta, según su historial.
 * Si volvió a una etapa, se suman las visitas. Las etapas que no visitó no aparecen.
 */
export function diasPorEtapa(o: Oportunidad, hoy: string): Map<EtapaAbierta, number> {
  const fin = o.fechaCierre ?? hoy;
  const mapa = new Map<EtapaAbierta, number>();
  o.historialEtapas.forEach((cambio, i) => {
    const hasta = o.historialEtapas[i + 1]?.desde ?? fin;
    const dias = Math.max(0, diasEntre(cambio.desde, hasta));
    mapa.set(cambio.etapa, (mapa.get(cambio.etapa) ?? 0) + dias);
  });
  return mapa;
}

/** Etapa abierta que se marca en el indicador: la actual o, si ya cerró, la última en la que estuvo. */
export function etapaDeReferencia(o: Oportunidad): EtapaAbierta | null {
  if ((config.etapas as string[]).includes(o.etapa)) return o.etapa as EtapaAbierta;
  return o.historialEtapas.at(-1)?.etapa ?? null;
}

const MES_CORTO = new Intl.DateTimeFormat(config.locale, { day: "numeric", month: "short" });
const MES_CORTO_ANIO = new Intl.DateTimeFormat(config.locale, {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const FECHA_MEDIA = new Intl.DateTimeFormat(config.locale, {
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** "Hoy", "Ayer", "Hace 3 días" en la última semana; "8 dic" o "8 dic 2026" para lo anterior. */
export function fechaHistorial(iso: string, hoy: string): string {
  const d = diasEntre(hoy, iso);
  if (d <= 0 && d >= -6) return fechaRelativa(iso, hoy);
  const f = aFecha(iso);
  const formato = f.getFullYear() === aFecha(hoy).getFullYear() ? MES_CORTO : MES_CORTO_ANIO;
  return formato.format(f).replace(".", "");
}

/** "2 mar 2027" */
export function fechaConAnio(iso: string): string {
  return MES_CORTO_ANIO.format(aFecha(iso)).replace(".", "");
}

/** "2 de marzo de 2027" */
export function fechaMedia(iso: string): string {
  return FECHA_MEDIA.format(aFecha(iso));
}

const TITULO_ACTIVIDAD: Record<TipoActividad, [string, string]> = {
  llamada: ["Llamada", "con"],
  correo: ["Correo", "a"],
  whatsapp: ["WhatsApp", "con"],
  "mensaje de linkedin": ["Mensaje de LinkedIn", "a"],
  "reunión": ["Reunión", "con"],
  nota: ["Nota", "sobre"],
};

export function nombreTipoActividad(tipo: TipoActividad): string {
  return TITULO_ACTIVIDAD[tipo]?.[0] ?? tipo;
}

/** "Llamada con Valeria Mendoza", "Correo a Valeria Mendoza", "Nota". */
export function tituloActividad(a: Actividad, contacto: Contacto | undefined): string {
  const [nombre, prep] = TITULO_ACTIVIDAD[a.tipo] ?? [a.tipo, "con"];
  if (!contacto || a.tipo === "nota") return nombre;
  return `${nombre} ${prep} ${contacto.nombre}`;
}

/** Actividades de la oportunidad, de la más reciente a la más antigua. */
export function actividadesDe(d: DatosCrm, oportunidadId: string): Actividad[] {
  return d.actividades
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => a.oportunidadId === oportunidadId)
    // Mismo día: la registrada después va primero.
    .sort((x, y) => (x.a.fecha === y.a.fecha ? y.i - x.i : x.a.fecha < y.a.fecha ? 1 : -1))
    .map(({ a }) => a);
}

export type CambiosOportunidad = Pick<
  Oportunidad,
  | "nombre"
  | "valor"
  | "probabilidad"
  | "fechaCierreEstimada"
  | "servicio"
  | "fuente"
  | "contactoId"
  | "responsable"
  | "propuesta"
>;

export function editarOportunidad(d: DatosCrm, id: string, cambios: CambiosOportunidad): DatosCrm {
  return {
    ...d,
    oportunidades: d.oportunidades.map((o) => (o.id === id ? { ...o, ...cambios } : o)),
  };
}

export function guardarNotas(d: DatosCrm, id: string, notas: string): DatosCrm {
  return {
    ...d,
    oportunidades: d.oportunidades.map((o) => (o.id === id ? { ...o, notas } : o)),
  };
}
