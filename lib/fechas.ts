// Utilidades de fecha para cadenas "AAAA-MM-DD". Todo se calcula en UTC para que
// el servidor y el navegador produzcan exactamente el mismo texto.

import { HOY, config } from "@/lib/datos";

const DIA_MS = 86_400_000;

function aDate(fecha: string): Date {
  return new Date(`${fecha}T00:00:00Z`);
}

function aCadena(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function sumarDias(fecha: string, dias: number): string {
  return aCadena(new Date(aDate(fecha).getTime() + dias * DIA_MS));
}

/** Días de `desde` a `hasta` (positivo si `hasta` es posterior). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aDate(hasta).getTime() - aDate(desde).getTime()) / DIA_MS);
}

/** Lunes de la semana siguiente a `fecha`. */
export function lunesSiguiente(fecha: string): string {
  const dia = aDate(fecha).getUTCDay(); // 0 = domingo
  const hastaLunes = ((8 - dia) % 7) || 7;
  return sumarDias(fecha, hastaLunes);
}

const fmtLarga = new Intl.DateTimeFormat(config.locale, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const fmtCorta = new Intl.DateTimeFormat(config.locale, {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "Viernes, 15 de enero de 2027" */
export function fechaLarga(fecha: string): string {
  return capitalizar(fmtLarga.format(aDate(fecha)));
}

/** "lun, 18 ene" */
export function fechaCorta(fecha: string): string {
  return fmtCorta.format(aDate(fecha)).replace(/\./g, "");
}

/** Texto relativo a HOY: "Hoy", "Mañana", "Ayer", "Hace 3 días", "lun, 18 ene". */
export function fechaRelativa(fecha: string, hoy: string = HOY): string {
  const d = diasEntre(hoy, fecha);
  if (d === 0) return "Hoy";
  if (d === 1) return "Mañana";
  if (d === -1) return "Ayer";
  if (d < 0) return `Hace ${-d} días`;
  return capitalizar(fechaCorta(fecha));
}
