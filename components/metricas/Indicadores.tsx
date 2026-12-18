"use client";

import { ProgressBar, StatCard } from "@dashces/ui";
import { config } from "@/lib/datos";
import { monto, plural } from "@/lib/formato";
import { MINIMO_PARA_TASA, mesesDeMeta, type Indicadores as Datos, type Periodo, type Tasa } from "@/lib/metricas";
import {
  numero,
  porcentaje,
  variacionCiclo,
  variacionConteo,
  variacionMonto,
  variacionTasa,
} from "./formato";

interface Props {
  actual: Datos;
  anterior: Datos;
  referencia: string;
  periodo: Periodo;
}

const TEXTO_META: Record<Periodo, string> = {
  mes: "de meta mensual",
  trimestre: "de meta de 3 meses",
  ano: "de meta anual",
};

function valorTasa(t: Tasa): string {
  return t.valor === null ? "—" : porcentaje(t.valor);
}

function faltan(t: Tasa, singular: string, pluralTexto: string): string {
  const n = MINIMO_PARA_TASA - t.base;
  return `${n === 1 ? "Falta" : "Faltan"} ${plural(n, singular, pluralTexto)} para calcularla (hay ${t.base})`;
}

/** Fila de indicadores principales, cada uno contra el mismo tramo del periodo anterior. */
export function Indicadores({ actual, anterior, referencia, periodo }: Props) {
  const meta = config.metaMensualIngresos * mesesDeMeta(periodo);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Empresas identificadas"
        value={numero(actual.empresasIdentificadas)}
        subtitle="nuevas en el periodo"
        trend={variacionConteo(actual.empresasIdentificadas, anterior.empresasIdentificadas, referencia)}
      />
      <StatCard
        label="Leads nuevos"
        value={numero(actual.leads)}
        subtitle="oportunidades creadas"
        trend={variacionConteo(actual.leads, anterior.leads, referencia)}
      />
      <StatCard
        label="Tasa de respuesta"
        value={valorTasa(actual.respuesta)}
        subtitle={
          actual.respuesta.valor === null
            ? faltan(actual.respuesta, "oportunidad contactada", "oportunidades contactadas")
            : `${actual.respuesta.exitos} de ${actual.respuesta.base} contactadas pasaron a Conversación`
        }
        trend={variacionTasa(actual.respuesta.valor, anterior.respuesta.valor, referencia)}
      />
      <StatCard
        label="Tasa de cierre"
        value={valorTasa(actual.cierre)}
        subtitle={
          actual.cierre.valor === null
            ? faltan(actual.cierre, "oportunidad cerrada", "oportunidades cerradas")
            : `${plural(actual.ganadas, "ganada", "ganadas")} de ${actual.cierre.base} cerradas`
        }
        trend={variacionTasa(actual.cierre.valor, anterior.cierre.valor, referencia)}
      />
      <StatCard
        label="Ingresos ganados"
        value={monto(actual.ingresos)}
        subtitle={`${TEXTO_META[periodo]} de ${monto(meta)}`}
        trend={variacionMonto(actual.ingresos, anterior.ingresos, referencia)}
        footer={
          <ProgressBar
            label="Ingresos contra la meta"
            value={actual.ingresos}
            max={meta}
            valueText={`${porcentaje(Math.min(actual.ingresos / meta, 9.99))} de la meta`}
            className="w-full"
          />
        }
      />
      <StatCard
        label="Pipeline abierto"
        value={monto(actual.pipelineTotal)}
        subtitle={`${monto(actual.pipelinePonderado)} ponderado · ${plural(actual.pipelineAbiertas, "oportunidad", "oportunidades")}`}
        // El pipeline es una foto: se compara con el que había al final del tramo anterior.
        trend={variacionMonto(actual.pipelineTotal, anterior.pipelineTotal, `el ${referencia.split("–").at(-1)}`)}
      />
      <StatCard
        label="Ciclo de venta"
        value={actual.ciclo === null ? "—" : numero(actual.ciclo)}
        subtitle={
          actual.ciclo === null
            ? "Sin ventas en el periodo"
            : `días promedio de creada a ganada · ${plural(actual.ganadas, "venta", "ventas")}`
        }
        trend={variacionCiclo(actual.ciclo, anterior.ciclo, referencia)}
      />
    </div>
  );
}
