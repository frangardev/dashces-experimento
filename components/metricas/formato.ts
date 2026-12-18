// Formato de indicadores y de su variación contra el periodo anterior.

import type { StatTrend } from "@dashces/ui";
import { monto } from "@/lib/formato";

const MENOS = "−";
const decimal = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });
const entero = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 });

/** 0.4 → "40%", 0.075 → "7.5%" */
export function porcentaje(fraccion: number): string {
  return `${decimal.format(fraccion * 100)}%`;
}

export function numero(n: number): string {
  return entero.format(n);
}

function signo(n: number): string {
  return n > 0 ? "+" : n < 0 ? MENOS : "";
}

function direccion(n: number): StatTrend["direction"] {
  return n > 0 ? "up" : n < 0 ? "down" : "flat";
}

/** Cambio de un conteo: "+3 vs. 1–15 dic". */
export function variacionConteo(actual: number, anterior: number, ref: string, unidad = ""): StatTrend {
  const diff = actual - anterior;
  if (diff === 0) return { direction: "flat", label: `Igual que ${ref}` };
  return { direction: direccion(diff), label: `${signo(diff)}${numero(Math.abs(diff))}${unidad} vs. ${ref}` };
}

/** Cambio de una tasa en puntos porcentuales: "+5 puntos vs. 1–15 dic". */
export function variacionTasa(actual: number | null, anterior: number | null, ref: string): StatTrend | undefined {
  if (actual === null) return undefined;
  if (anterior === null) return { direction: "flat", label: `Sin datos suficientes en ${ref}` };
  const puntos = Math.round((actual - anterior) * 1000) / 10;
  if (puntos === 0) return { direction: "flat", label: `Igual que ${ref}` };
  const texto = `${signo(puntos)}${decimal.format(Math.abs(puntos))} ${Math.abs(puntos) === 1 ? "punto" : "puntos"}`;
  return { direction: direccion(puntos), label: `${texto} vs. ${ref}` };
}

/** Cambio de un monto: "+12% vs. 1–15 dic" o, si antes era cero, "+$45,000 vs. 1–15 dic". */
export function variacionMonto(actual: number, anterior: number, ref: string): StatTrend {
  const diff = actual - anterior;
  if (diff === 0) return { direction: "flat", label: `Igual que ${ref}` };
  if (anterior === 0) return { direction: direccion(diff), label: `${signo(diff)}${monto(Math.abs(diff))} vs. ${ref}` };
  const cambio = Math.round((diff / anterior) * 100);
  if (cambio === 0) return { direction: "flat", label: `Casi igual que ${ref}` };
  return { direction: direccion(diff), label: `${signo(cambio)}${numero(Math.abs(cambio))}% vs. ${ref}` };
}

/** Cambio del ciclo de venta: bajar es bueno. */
export function variacionCiclo(actual: number | null, anterior: number | null, ref: string): StatTrend | undefined {
  if (actual === null) return undefined;
  if (anterior === null) return { direction: "flat", label: `Sin ventas en ${ref}` };
  const diff = actual - anterior;
  if (diff === 0) return { direction: "flat", label: `Igual que ${ref}` };
  return {
    direction: direccion(diff),
    sentiment: diff < 0 ? "positive" : "negative",
    label: `${signo(diff)}${numero(Math.abs(diff))} ${Math.abs(diff) === 1 ? "día" : "días"} vs. ${ref}`,
  };
}
