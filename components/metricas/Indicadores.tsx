"use client";

import { StatCard, type StatTrend } from "@dashces/ui";
import { config } from "@/lib/datos";
import { MIN_MUESTRA, type Indicadores as Datos, type Tasa } from "@/lib/metricas";
import { moneda, plural } from "@/lib/formato";

const MENOS = "−";
const fmtPct = new Intl.NumberFormat("es-MX", { style: "percent", maximumFractionDigits: 0 });

export function porcentaje(n: number): string {
  return fmtPct.format(n);
}

function conSigno(n: number, formato: (n: number) => string = String): string {
  return `${n > 0 ? "+" : n < 0 ? MENOS : ""}${formato(Math.abs(n))}`;
}

/** Variación de un conteo o un monto: porcentaje, o diferencia absoluta si antes era 0. */
function variacion(actual: number, anterior: number, ref: string, formato: (n: number) => string = String): StatTrend {
  const diff = actual - anterior;
  if (diff === 0) return { direction: "flat", label: `Sin cambio ${ref}` };
  const direction = diff > 0 ? "up" : "down";
  if (anterior === 0) return { direction, label: `${conSigno(diff, formato)} ${ref}` };
  return { direction, label: `${conSigno(diff / anterior, porcentaje)} ${ref}` };
}

/** Variación de una tasa, en puntos porcentuales. */
function variacionTasa(actual: Tasa, anterior: Tasa, ref: string): StatTrend | undefined {
  if (actual.tasa === null) return undefined;
  if (anterior.tasa === null) return { direction: "flat", label: `Sin datos suficientes ${ref}` };
  const puntos = Math.round((actual.tasa - anterior.tasa) * 100);
  if (puntos === 0) return { direction: "flat", label: `Sin cambio ${ref}` };
  return { direction: puntos > 0 ? "up" : "down", label: `${conSigno(puntos)} puntos ${ref}` };
}

function faltan(t: Tasa, que: string): string {
  return `Faltan ${MIN_MUESTRA - t.total} ${que} para calcularla (mínimo ${MIN_MUESTRA})`;
}

interface Props {
  actual: Datos;
  anterior: Datos;
  meses: number;
  referencia: string;
}

export function Indicadores({ actual, anterior, meses, referencia: ref }: Props) {
  const meta = config.metaMensualIngresos * meses;

  const ciclo: StatTrend | undefined =
    actual.ciclo === null
      ? undefined
      : anterior.ciclo === null
        ? { direction: "flat", label: `Sin ganadas ${ref}` }
        : actual.ciclo === anterior.ciclo
          ? { direction: "flat", label: `Sin cambio ${ref}` }
          : {
              direction: actual.ciclo > anterior.ciclo ? "up" : "down",
              // Un ciclo más corto es buena noticia.
              sentiment: actual.ciclo > anterior.ciclo ? "negative" : "positive",
              label: `${conSigno(actual.ciclo - anterior.ciclo, (n) => plural(n, "día"))} ${ref}`,
            };

  return (
    <section aria-label="Indicadores principales" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Empresas identificadas"
        value={actual.empresas}
        subtitle="nuevas en el periodo"
        trend={variacion(actual.empresas, anterior.empresas, ref)}
      />
      <StatCard
        label="Leads nuevos"
        value={actual.leads}
        subtitle="oportunidades creadas"
        trend={variacion(actual.leads, anterior.leads, ref)}
      />
      <StatCard
        label="Tasa de respuesta"
        value={actual.respuesta.tasa === null ? "—" : porcentaje(actual.respuesta.tasa)}
        subtitle={
          actual.respuesta.tasa === null
            ? faltan(actual.respuesta, "contactadas")
            : `${actual.respuesta.si} de ${actual.respuesta.total} contactadas pasaron a Conversación`
        }
        trend={variacionTasa(actual.respuesta, anterior.respuesta, ref)}
      />
      <StatCard
        label="Tasa de cierre"
        value={actual.cierre.tasa === null ? "—" : porcentaje(actual.cierre.tasa)}
        subtitle={
          actual.cierre.tasa === null
            ? faltan(actual.cierre, "cerradas")
            : `${plural(actual.cierre.si, "ganada")} de ${plural(actual.cierre.total, "cerrada")}`
        }
        trend={variacionTasa(actual.cierre, anterior.cierre, ref)}
      />
      <StatCard
        label="Ingresos ganados"
        value={moneda(actual.ingresos)}
        subtitle={`${porcentaje(actual.ingresos / meta)} de la meta de ${moneda(meta)}`}
        trend={variacion(actual.ingresos, anterior.ingresos, ref, moneda)}
      />
      <StatCard
        label="Pipeline abierto"
        value={moneda(actual.pipeline.total)}
        subtitle={`${moneda(actual.pipeline.ponderado)} ponderado · ${plural(actual.pipeline.abiertas, "abierta")}`}
        trend={variacion(actual.pipeline.total, anterior.pipeline.total, ref, moneda)}
      />
      <StatCard
        label="Ciclo de venta"
        value={actual.ciclo === null ? "—" : plural(actual.ciclo, "día")}
        subtitle={
          actual.ciclo === null
            ? "Sin oportunidades ganadas en el periodo"
            : `promedio de creación a ganada · ${plural(actual.ganadas, "ganada")}`
        }
        trend={ciclo}
      />
    </section>
  );
}
