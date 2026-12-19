// Textos y tendencias de la página Métricas.
import type { StatTrend } from "@dashces/ui";
import { config } from "@/lib/datos";
import { formatoMonto } from "@/lib/formato";

const MENOS = "−";

const numero = new Intl.NumberFormat(config.locale, { maximumFractionDigits: 1 });

export function formatoNumero(n: number): string {
  return numero.format(n);
}

/** "42%" */
export function formatoPorcentaje(fraccion: number): string {
  return `${Math.round(fraccion * 100)}%`;
}

/** "1 día", "12 días" */
export function formatoDias(dias: number): string {
  const n = Math.round(dias);
  return `${n} ${n === 1 ? "día" : "días"}`;
}

function conSigno(n: number, texto: string): string {
  if (n > 0) return `+${texto}`;
  if (n < 0) return `${MENOS}${texto}`;
  return texto;
}

function direccion(diferencia: number): StatTrend["direction"] {
  if (diferencia > 0) return "up";
  if (diferencia < 0) return "down";
  return "flat";
}

/** Conteos: "+3 vs. 1 – 15 dic". */
export function tendenciaConteo(actual: number, previo: number, ref: string): StatTrend {
  const diferencia = actual - previo;
  if (diferencia === 0) return { direction: "flat", label: `Igual que ${ref}` };
  return {
    direction: direccion(diferencia),
    label: `${conSigno(diferencia, formatoNumero(Math.abs(diferencia)))} vs. ${ref}`,
  };
}

/** Montos: "+40% vs. 1 – 15 dic"; si antes fue cero, la diferencia en pesos. */
export function tendenciaMonto(actual: number, previo: number, ref: string): StatTrend {
  const diferencia = actual - previo;
  if (Math.round(diferencia) === 0) return { direction: "flat", label: `Igual que ${ref}` };
  if (previo <= 0) {
    return {
      direction: direccion(diferencia),
      label: `${conSigno(diferencia, formatoMonto(Math.abs(diferencia)))} vs. ${ref}`,
    };
  }
  const cambio = Math.round((diferencia / previo) * 100);
  return {
    direction: direccion(diferencia),
    label: `${conSigno(cambio, `${Math.abs(cambio)}%`)} vs. ${ref}`,
  };
}

/** Tasas: "+5 puntos vs. 1 – 15 dic". */
export function tendenciaTasa(actual: number | null, previo: number | null, ref: string): StatTrend {
  if (actual === null || previo === null) {
    return { direction: "flat", label: `Sin datos suficientes para comparar con ${ref}` };
  }
  const puntos = Math.round((actual - previo) * 100);
  if (puntos === 0) return { direction: "flat", label: `Igual que ${ref}` };
  return {
    direction: direccion(puntos),
    label: `${conSigno(puntos, `${Math.abs(puntos)} ${Math.abs(puntos) === 1 ? "punto" : "puntos"}`)} vs. ${ref}`,
  };
}

/** Ciclo de venta: bajar es bueno. "−4 días vs. 1 – 15 dic". */
export function tendenciaDias(actual: number | null, previo: number | null, ref: string): StatTrend {
  if (actual === null || previo === null) {
    return { direction: "flat", label: `Sin ventas ganadas para comparar con ${ref}` };
  }
  const dias = Math.round(actual - previo);
  if (dias === 0) return { direction: "flat", label: `Igual que ${ref}` };
  return {
    direction: direccion(dias),
    sentiment: dias < 0 ? "positive" : "negative",
    label: `${conSigno(dias, formatoDias(Math.abs(dias)))} vs. ${ref}`,
  };
}
