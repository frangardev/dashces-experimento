// Fechas del CRM en formato "AAAA-MM-DD". Se tratan en UTC para que la zona
// horaria del navegador no mueva el día.

const DIA_MS = 24 * 60 * 60 * 1000;

function aFecha(iso: string): Date {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function aIso(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

/** Días de `desde` a `hasta` (positivo si `hasta` es posterior). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / DIA_MS);
}

export function sumarDias(iso: string, dias: number): string {
  return aIso(new Date(aFecha(iso).getTime() + dias * DIA_MS));
}

/** Lunes de la semana siguiente a `iso`. */
export function lunesSiguiente(iso: string): string {
  const dia = aFecha(iso).getUTCDay(); // 0 domingo … 6 sábado
  const faltan = ((8 - dia) % 7) || 7;
  return sumarDias(iso, faltan);
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const fmtLarga = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const fmtDiaSemana = new Intl.DateTimeFormat("es-MX", { weekday: "short", timeZone: "UTC" });
const fmtDiaMes = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });

/** "Viernes 15 de enero". */
export function fechaLarga(iso: string): string {
  return capitalizar(fmtLarga.format(aFecha(iso)).replace(",", ""));
}

/** "Lun 18". */
export function diaCorto(iso: string): string {
  const dia = fmtDiaSemana.format(aFecha(iso)).replace(".", "");
  return `${capitalizar(dia)} ${aFecha(iso).getUTCDate()}`;
}

/** "18 ene". */
export function fechaCorta(iso: string): string {
  return fmtDiaMes.format(aFecha(iso)).replace(".", "");
}

/** Vencimiento relativo y corto respecto a `hoy`: "Ayer", "Hace 3 días", "Hoy", "Mañana", "Lun 18". */
export function vencimientoRelativo(iso: string, hoy: string): string {
  const dias = diasEntre(hoy, iso);
  if (dias === 0) return "Hoy";
  if (dias === -1) return "Ayer";
  if (dias < -1) return `Hace ${-dias} días`;
  if (dias === 1) return "Mañana";
  if (dias < 7) return diaCorto(iso);
  return fechaCorta(iso);
}

/** "Hoy", "Ayer", "Hace 12 días". */
export function haceDias(iso: string, hoy: string): string {
  const dias = diasEntre(iso, hoy);
  if (dias <= 0) return "Hoy";
  if (dias === 1) return "Ayer";
  return `Hace ${dias} días`;
}
