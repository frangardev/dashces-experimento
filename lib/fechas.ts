// Utilidades de fechas en formato "AAAA-MM-DD". Se calculan en UTC para que
// la zona horaria del navegador no mueva el día.

const MS_DIA = 86_400_000;

function aUTC(fecha: string): Date {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function aTexto(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

/** Suma (o resta) días a una fecha. */
export function sumarDias(fecha: string, dias: number): string {
  return aTexto(new Date(aUTC(fecha).getTime() + dias * MS_DIA));
}

/** Días de `desde` a `hasta` (positivo si `hasta` es posterior). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aUTC(hasta).getTime() - aUTC(desde).getTime()) / MS_DIA);
}

/** Lunes de la semana siguiente a `fecha`. */
export function proximoLunes(fecha: string): string {
  const diaSemana = aUTC(fecha).getUTCDay(); // 0 = domingo
  const hastaLunes = ((8 - diaSemana) % 7) || 7;
  return sumarDias(fecha, hastaLunes);
}

const formatoLargo = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const formatoDiaCorto = new Intl.DateTimeFormat("es-MX", {
  weekday: "short",
  day: "numeric",
  timeZone: "UTC",
});

const formatoFechaCorta = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** "Viernes, 15 de enero de 2027". */
export function fechaLarga(fecha: string): string {
  return capitalizar(formatoLargo.format(aUTC(fecha)));
}

const formatoTitulo = new Intl.DateTimeFormat("es-MX", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** "Viernes 15 de enero", para encabezados. */
export function fechaTitulo(fecha: string): string {
  return capitalizar(formatoTitulo.format(aUTC(fecha)).replace(",", ""));
}

/** "18 ene". */
export function fechaCorta(fecha: string): string {
  return formatoFechaCorta.format(aUTC(fecha)).replace(".", "");
}

/**
 * Vencimiento relativo y corto para una fila de tarea:
 * "Hace 3 días", "Ayer", "Hoy" (o la hora), "Mañana", "Lun 18", "2 feb".
 */
export function vencimientoRelativo(
  vencimiento: string,
  hoy: string,
  hora: string | null = null,
): string {
  const dias = diasEntre(hoy, vencimiento);
  if (dias < -1) return `Hace ${-dias} días`;
  if (dias === -1) return "Ayer";
  if (dias === 0) return hora ?? "Hoy";
  if (dias === 1) return hora ? `Mañana · ${hora}` : "Mañana";
  if (dias <= 7) {
    const texto = capitalizar(formatoDiaCorto.format(aUTC(vencimiento)).replace(".", ""));
    return hora ? `${texto} · ${hora}` : texto;
  }
  return fechaCorta(vencimiento);
}

/** Días sin actividad en texto: "Hoy", "1 día", "12 días". */
export function haceDias(dias: number): string {
  if (dias <= 0) return "Hoy";
  if (dias === 1) return "1 día";
  return `${dias} días`;
}
