"use client";

import { StatCard, formatAmount } from "@dashces/ui";
import {
  numero,
  porcentaje,
  variacionConteo,
  variacionDias,
  variacionMonto,
  variacionTasa,
} from "@/components/metricas/formato";
import { plural } from "@/lib/hoy";
import { MIN_CERRADAS, MIN_CONTACTADAS, type Indicadores as Datos } from "@/lib/metricas";

interface Props {
  actual: Datos;
  anterior: Datos;
  referencia: string;
}

export function Indicadores({ actual, anterior, referencia }: Props) {
  const avanceMeta = actual.meta > 0 ? actual.ingresos / actual.meta : 0;

  return (
    <section aria-labelledby="titulo-indicadores">
      <h2 id="titulo-indicadores" className="sr-only">
        Indicadores principales
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          headingLevel={3}
          label="Empresas identificadas"
          value={numero(actual.empresasIdentificadas)}
          subtitle="nuevas en el periodo"
          trend={variacionConteo(actual.empresasIdentificadas, anterior.empresasIdentificadas, referencia)}
        />
        <StatCard
          headingLevel={3}
          label="Leads nuevos"
          value={numero(actual.leads)}
          subtitle="oportunidades creadas"
          trend={variacionConteo(actual.leads, anterior.leads, referencia)}
        />
        <StatCard
          headingLevel={3}
          label="Tasa de respuesta"
          value={actual.tasaRespuesta === null ? "—" : porcentaje(actual.tasaRespuesta)}
          subtitle={
            actual.tasaRespuesta === null
              ? faltan(actual.contactadas, MIN_CONTACTADAS, "contactada", "contactadas")
              : `${actual.respondieron} de ${actual.contactadas} contactadas pasaron a Conversación`
          }
          trend={variacionTasa(actual.tasaRespuesta, anterior.tasaRespuesta, referencia)}
        />
        <StatCard
          headingLevel={3}
          label="Tasa de cierre"
          value={actual.tasaCierre === null ? "—" : porcentaje(actual.tasaCierre)}
          subtitle={
            actual.tasaCierre === null
              ? faltan(actual.cerradas, MIN_CERRADAS, "cerrada", "cerradas")
              : `${actual.ganadas} ganadas de ${actual.cerradas} cerradas`
          }
          trend={variacionTasa(actual.tasaCierre, anterior.tasaCierre, referencia)}
        />
        <StatCard
          headingLevel={3}
          label="Ingresos ganados"
          value={formatAmount(actual.ingresos)}
          subtitle={`${porcentaje(avanceMeta)} de la meta de ${formatAmount(actual.meta)}`}
          trend={variacionMonto(actual.ingresos, anterior.ingresos, referencia)}
        />
        <StatCard
          headingLevel={3}
          label="Pipeline abierto"
          value={formatAmount(actual.pipelineTotal)}
          subtitle={`${formatAmount(actual.pipelinePonderado)} ponderado · ${plural(actual.pipelineAbiertas, "oportunidad", "oportunidades")}`}
          trend={variacionMonto(actual.pipelineTotal, anterior.pipelineTotal, referencia)}
        />
        <StatCard
          headingLevel={3}
          label="Ciclo de venta"
          value={actual.cicloVenta === null ? "—" : actual.cicloVenta === 1 ? "1 día" : `${actual.cicloVenta} días`}
          subtitle={actual.cicloVenta === null ? "Sin ventas ganadas en el periodo" : "promedio de creación a ganada"}
          trend={variacionDias(actual.cicloVenta, anterior.cicloVenta, referencia)}
        />
      </div>
    </section>
  );
}

function faltan(tiene: number, minimo: number, singular: string, pluralTexto: string): string {
  const resta = minimo - tiene;
  return `Faltan ${plural(resta, `oportunidad ${singular}`, `oportunidades ${pluralTexto}`)} para calcularla (hay ${tiene} de ${minimo})`;
}
