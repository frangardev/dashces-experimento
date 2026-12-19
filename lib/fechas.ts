// Fechas del CRM en formato "AAAA-MM-DD", interpretadas en hora local.
import { config } from "@/lib/datos";

const LOCALE = config.locale;

export function aFecha(iso: string): Date {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function aIso(fecha: Date): string {
  const a = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${a}-${m}-${d}`;
}

export function sumarDias(iso: string, dias: number): string {
  const f = aFecha(iso);
  f.setDate(f.getDate() + dias);
  return aIso(f);
}

/** Días de `desde` a `hasta` (positivo si `hasta` es posterior). */
export function diasEntre(desde: string, hasta: string): number {
  const ms = aFecha(hasta).getTime() - aFecha(desde).getTime();
  return Math.round(ms / 86_400_000);
}

/** El lunes siguiente a `iso` (nunca el mismo día). */
export function proximoLunes(iso: string): string {
  const dia = aFecha(iso).getDay(); // 0 domingo … 6 sábado
  const faltan = ((8 - dia) % 7) || 7;
  return sumarDias(iso, faltan);
}

function mayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "Viernes 15 de enero" */
export function fechaLarga(iso: string): string {
  const texto = new Intl.DateTimeFormat(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(aFecha(iso));
  return mayuscula(texto.replace(",", ""));
}

/** "Lun 18" */
export function fechaCorta(iso: string): string {
  const f = aFecha(iso);
  const dia = new Intl.DateTimeFormat(LOCALE, { weekday: "short" })
    .format(f)
    .replace(".", "");
  return `${mayuscula(dia)} ${f.getDate()}`;
}

/** Fecha relativa para listas: "Hoy", "Ayer", "Hace 3 días", "Mañana", "Lun 18". */
export function fechaRelativa(iso: string, hoy: string): string {
  const d = diasEntre(hoy, iso);
  if (d === 0) return "Hoy";
  if (d === -1) return "Ayer";
  if (d < -1) return `Hace ${-d} días`;
  if (d === 1) return "Mañana";
  return fechaCorta(iso);
}
