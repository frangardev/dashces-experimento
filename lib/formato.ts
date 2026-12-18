// Fechas "AAAA-MM-DD" y montos en formato es-MX. Las fechas se tratan en UTC
// para que el día no cambie con la zona horaria del navegador.

const LOCALE = "es-MX";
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
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / DIA_MS);
}

/** Próximo lunes después de `iso` (si `iso` es lunes, el de la semana siguiente). */
export function proximoLunes(iso: string): string {
  const dia = aFecha(iso).getUTCDay(); // 0 domingo … 6 sábado
  const faltan = ((8 - dia) % 7) || 7;
  return sumarDias(iso, faltan);
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function formatear(iso: string, opciones: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, { timeZone: "UTC", ...opciones }).format(aFecha(iso));
}

/** "Viernes 15 de enero" */
export function fechaLarga(iso: string): string {
  return capitalizar(formatear(iso, { weekday: "long", day: "numeric", month: "long" }));
}

/** "Lun 18" */
export function diaCorto(iso: string): string {
  const semana = formatear(iso, { weekday: "short" }).replace(".", "");
  return `${capitalizar(semana)} ${formatear(iso, { day: "numeric" })}`;
}

/** "lun 18 ene" */
export function fechaCorta(iso: string): string {
  return formatear(iso, { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
}

/** "2 mar 2027" */
export function fechaMedia(iso: string): string {
  return formatear(iso, { day: "numeric", month: "short", year: "numeric" }).replace(/\./g, "");
}

/** Vencimiento relativo y corto para una tarea: "Ayer", "Hace 3 días", "Hoy", "Mañana", "Lun 18". */
export function vencimientoRelativo(vencimiento: string, hoy: string, hora: string | null): string {
  const dias = diasEntre(hoy, vencimiento);
  if (dias === 0) return hora ?? "Hoy";
  if (dias === -1) return "Ayer";
  if (dias < 0) return `Hace ${-dias} días`;
  if (dias === 1) return hora ? `Mañana · ${hora}` : "Mañana";
  return hora ? `${diaCorto(vencimiento)} · ${hora}` : diaCorto(vencimiento);
}

/** Tiempo desde una fecha pasada: "Hoy", "Ayer", "Hace 12 días". */
export function haceCuanto(fecha: string, hoy: string): string {
  const dias = diasEntre(fecha, hoy);
  if (dias <= 0) return "Hoy";
  if (dias === 1) return "Ayer";
  return `Hace ${dias} días`;
}

const moneda = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

/** "$120,000" */
export function monto(valor: number): string {
  return moneda.format(valor);
}

/** "1 tarea" / "3 tareas" */
export function plural(n: number, singular: string, pluralTexto: string): string {
  return `${n.toLocaleString(LOCALE)} ${n === 1 ? singular : pluralTexto}`;
}
