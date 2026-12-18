// Utilidades para fechas en formato "AAAA-MM-DD". Se trabajan en UTC para que la
// zona horaria del navegador no mueva los días.

const DIA_MS = 24 * 60 * 60 * 1000;

function aFecha(iso: string): Date {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function aIso(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

export function sumarDias(iso: string, dias: number): string {
  return aIso(new Date(aFecha(iso).getTime() + dias * DIA_MS));
}

/** Días de `desde` a `hasta` (positivo si `hasta` es posterior). */
export function diferenciaDias(desde: string, hasta: string): number {
  return Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / DIA_MS);
}

/** Lunes siguiente a `iso` (si `iso` es lunes, el de la semana próxima). */
export function proximoLunes(iso: string): string {
  const dia = aFecha(iso).getUTCDay(); // 0 domingo … 6 sábado
  const faltan = ((8 - dia) % 7) || 7;
  return sumarDias(iso, faltan);
}

const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

const fmtLarga = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const fmtDiaSemanaCorto = new Intl.DateTimeFormat("es-MX", { weekday: "short", timeZone: "UTC" });
const fmtDiaMes = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });

/** "Viernes, 15 de enero de 2027" */
export function fechaLarga(iso: string): string {
  return capitalizar(fmtLarga.format(aFecha(iso)));
}

/** "Lun 18" */
export function diaCorto(iso: string): string {
  const dia = fmtDiaSemanaCorto.format(aFecha(iso)).replace(".", "");
  return `${capitalizar(dia)} ${aFecha(iso).getUTCDate()}`;
}

/** "12 ene" */
export function diaMes(iso: string): string {
  return fmtDiaMes.format(aFecha(iso)).replace(".", "");
}

/**
 * Vencimiento corto y relativo a `hoy`: "Hace 3 días", "Ayer", "11:30", "Hoy", "Mañana", "Lun 18".
 * Más de una semana adelante o atrás usa la fecha ("12 ene").
 */
export function vencimientoRelativo(iso: string, hoy: string, hora?: string | null): string {
  const dias = diferenciaDias(hoy, iso);
  if (dias === 0) return hora ?? "Hoy";
  if (dias === -1) return "Ayer";
  if (dias < -1 && dias >= -7) return `Hace ${-dias} días`;
  if (dias === 1) return hora ? `Mañana · ${hora}` : "Mañana";
  if (dias > 1 && dias <= 7) return diaCorto(iso);
  return diaMes(iso);
}

/** "Hoy", "1 día", "12 días" */
export function diasTexto(dias: number): string {
  if (dias <= 0) return "Hoy";
  return dias === 1 ? "1 día" : `${dias} días`;
}
