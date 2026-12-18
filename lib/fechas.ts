// Fechas del CRM en formato "AAAA-MM-DD". Se calculan en UTC para que la zona
// horaria del navegador no mueva los días.

const DIA_MS = 86_400_000;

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

/** Lunes de la semana siguiente a `iso`. */
export function proximoLunes(iso: string): string {
  const dia = aFecha(iso).getUTCDay(); // 0 = domingo
  const faltan = ((8 - dia) % 7) || 7;
  return sumarDias(iso, faltan);
}

const fmtLarga = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const fmtCorta = new Intl.DateTimeFormat("es-MX", {
  weekday: "short",
  day: "numeric",
  timeZone: "UTC",
});
const fmtDiaMes = new Intl.DateTimeFormat("es-MX", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function mayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "Viernes, 15 de enero de 2027" */
export function fechaLarga(iso: string): string {
  return mayuscula(fmtLarga.format(aFecha(iso)));
}

/** "Lun 18" */
export function fechaCorta(iso: string): string {
  return mayuscula(fmtCorta.format(aFecha(iso)).replace(".", "").replace(",", ""));
}

/** "Lun 18 ene" */
export function fechaDiaMes(iso: string): string {
  return mayuscula(fmtDiaMes.format(aFecha(iso)).replaceAll(".", "").replace(",", ""));
}

/** Vencimiento relativo y corto: "Ayer", "Hace 3 días", "Hoy", "11:30", "Mañana", "Lun 18". */
export function vencimientoRelativo(iso: string, hoy: string, hora?: string | null): string {
  const d = diasEntre(hoy, iso);
  if (d === 0) return hora ?? "Hoy";
  if (d === -1) return "Ayer";
  if (d < 0) return `Hace ${-d} días`;
  if (d === 1) return hora ? `Mañana · ${hora}` : "Mañana";
  return hora ? `${fechaCorta(iso)} · ${hora}` : fechaCorta(iso);
}

export function plural(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}
