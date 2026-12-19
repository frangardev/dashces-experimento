import { config } from "@/lib/datos";

const moneda = new Intl.NumberFormat(config.locale, {
  style: "currency",
  currency: config.moneda,
  maximumFractionDigits: 0,
});

/** "$120,000" */
export function formatoMonto(valor: number): string {
  return moneda.format(valor);
}

export function plural(n: number, singular: string, varios: string): string {
  return `${n} ${n === 1 ? singular : varios}`;
}
