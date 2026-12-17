// Utilidades de fechas ("AAAA-MM-DD") y formato para es-MX.
// Las fechas se tratan en UTC para que no dependan de la zona horaria del navegador.

const LOCALE = "es-MX";

function aFecha(f: string): Date {
  return new Date(`${f}T00:00:00Z`);
}

export function sumarDias(f: string, dias: number): string {
  const d = aFecha(f);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Días transcurridos de `desde` a `hasta` (positivo si `hasta` es posterior). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / 86_400_000);
}

/** Lunes de la semana siguiente a `f`. */
export function proximoLunes(f: string): string {
  const dia = aFecha(f).getUTCDay(); // 0 = domingo
  const faltan = ((8 - dia) % 7) || 7;
  return sumarDias(f, faltan);
}

const fmtLarga = new Intl.DateTimeFormat(LOCALE, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const fmtCorta = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const fmtDiaMes = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function capitalizar(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Viernes, 15 de enero de 2027" */
export function fechaLarga(f: string): string {
  return capitalizar(fmtLarga.format(aFecha(f)));
}

/** "vie, 15 ene" */
export function fechaCorta(f: string): string {
  return fmtCorta.format(aFecha(f)).replace(/\./g, "");
}

/** "15 ene 2027" */
export function fechaDiaMes(f: string): string {
  return fmtDiaMes.format(aFecha(f)).replace(/\./g, "");
}

/** Vencimiento relativo a hoy: "Venció hace 3 días", "Hoy", "Mañana", "lun, 18 ene". */
export function vencimientoRelativo(f: string, hoy: string): string {
  const d = diasEntre(hoy, f);
  if (d === 0) return "Hoy";
  if (d === 1) return "Mañana";
  if (d === -1) return "Venció ayer";
  if (d < 0) return `Venció hace ${-d} días`;
  return capitalizar(fechaCorta(f));
}

/** "hoy", "ayer", "hace 12 días" */
export function haceDias(dias: number): string {
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  return `hace ${dias} días`;
}

const fmtMoneda = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

export function moneda(valor: number): string {
  return fmtMoneda.format(valor);
}

export function plural(n: number, singular: string, pluralTxt: string): string {
  return `${n} ${n === 1 ? singular : pluralTxt}`;
}

/** Minúsculas y sin acentos, para búsquedas. */
export function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
