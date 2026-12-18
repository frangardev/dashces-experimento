// Formato de cifras y variaciones de la página Métricas.

import { formatAmount } from "@dashces/ui";

type Tendencia = {
  direction: "up" | "down" | "flat";
  label: string;
  sentiment?: "positive" | "negative" | "neutral";
};

const fmtPct = new Intl.NumberFormat("es-MX", { style: "percent", maximumFractionDigits: 0 });
const fmtNum = new Intl.NumberFormat("es-MX");

export const porcentaje = (fraccion: number) => fmtPct.format(fraccion);
export const numero = (n: number) => fmtNum.format(n);

const direccion = (diff: number) => (diff > 0 ? "up" : diff < 0 ? "down" : "flat") as Tendencia["direction"];
const signo = (diff: number) => (diff > 0 ? "+" : diff < 0 ? "−" : "");

/** Conteos: diferencia absoluta. "+3 vs. 1–15 dic" */
export function variacionConteo(actual: number, previo: number, referencia: string): Tendencia {
  const diff = actual - previo;
  if (diff === 0) return { direction: "flat", label: `Igual ${referencia.replace(/^vs\./, "que")}` };
  return { direction: direccion(diff), label: `${signo(diff)}${numero(Math.abs(diff))} ${referencia}` };
}

/** Montos: porcentaje si hay base; si no, diferencia en pesos. */
export function variacionMonto(actual: number, previo: number, referencia: string): Tendencia {
  const diff = actual - previo;
  if (diff === 0) return { direction: "flat", label: `Igual ${referencia.replace(/^vs\./, "que")}` };
  if (previo > 0) {
    const pct = Math.round((Math.abs(diff) / previo) * 100);
    return { direction: direccion(diff), label: `${signo(diff)}${numero(pct)}% ${referencia}` };
  }
  return { direction: direccion(diff), label: `${signo(diff)}${formatAmount(Math.abs(diff))} ${referencia}` };
}

/** Tasas (0–1): diferencia en puntos porcentuales. */
export function variacionTasa(actual: number | null, previo: number | null, referencia: string): Tendencia | undefined {
  if (actual === null) return undefined;
  if (previo === null) return { direction: "flat", label: `Sin datos suficientes ${referencia.replace(/^vs\./, "en")}`, sentiment: "neutral" };
  const pts = Math.round((actual - previo) * 100);
  if (pts === 0) return { direction: "flat", label: `Igual ${referencia.replace(/^vs\./, "que")}` };
  return { direction: direccion(pts), label: `${signo(pts)}${Math.abs(pts)} pts ${referencia}` };
}

/** Días: menos es mejor. */
export function variacionDias(actual: number | null, previo: number | null, referencia: string): Tendencia | undefined {
  if (actual === null) return undefined;
  if (previo === null) return { direction: "flat", label: `Sin ventas ganadas ${referencia.replace(/^vs\./, "en")}`, sentiment: "neutral" };
  const diff = actual - previo;
  if (diff === 0) return { direction: "flat", label: `Igual ${referencia.replace(/^vs\./, "que")}` };
  return {
    direction: direccion(diff),
    label: `${signo(diff)}${Math.abs(diff)} ${Math.abs(diff) === 1 ? "día" : "días"} ${referencia}`,
    sentiment: diff < 0 ? "positive" : "negative",
  };
}
