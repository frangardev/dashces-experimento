"use client";

// Las seis etapas abiertas con la actual marcada y los días en cada una. Un clic en una etapa la cambia.
// StageStepper no es interactivo: debajo de cada segmento va un botón con la etapa y sus días.
import { Button, Card, CardHeader, StageStepper } from "@dashces/ui";
import { config } from "@/lib/datos";
import { plural } from "@/lib/formato";
import type { EtapaAbierta } from "@/lib/tipos";

interface Props {
  actual: EtapaAbierta | null;
  dias: Map<EtapaAbierta, number>;
  /** Sin esta función el indicador es de solo lectura (oportunidad cerrada). */
  alCambiar?: (etapa: EtapaAbierta) => void;
  nota?: string;
}

const ETAPAS = config.etapas.map((e) => ({ id: e, label: e }));

function textoDias(n: number | undefined): string {
  if (n === undefined) return "—";
  if (n === 0) return "Menos de un día";
  return plural(n, "día", "días");
}

export function IndicadorEtapas({ actual, dias, alCambiar, nota }: Props) {
  return (
    <Card>
      <CardHeader variant="title" title="Etapas" meta={nota} />
      <div className="overflow-x-auto px-card-inset-default pb-5">
        <div className="flex min-w-chart-min-width flex-col gap-3">
          <StageStepper stages={ETAPAS} current={actual ?? ""} compact label="Etapas de la oportunidad" />
          <ul className="grid grid-cols-6 gap-2" aria-label={alCambiar ? "Cambiar de etapa" : "Días en cada etapa"}>
            {config.etapas.map((etapa) => {
              const esActual = etapa === actual;
              const n = dias.get(etapa);
              return (
                <li key={etapa} className="flex min-w-0 flex-col items-start gap-1">
                  {alCambiar ? (
                    <Button
                      variant={esActual ? "secondary" : "ghost"}
                      size="sm"
                      fullWidth
                      onClick={() => {
                        if (!esActual) alCambiar(etapa);
                      }}
                    >
                      {etapa}
                      {esActual && <span className="sr-only"> (etapa actual)</span>}
                    </Button>
                  ) : (
                    <span className={esActual ? "text-label-strong text-text" : "text-label text-text-muted"}>
                      {etapa}
                    </span>
                  )}
                  <span
                    className={`text-caption ${n === undefined ? "text-text-faint" : "text-text-muted"} ${
                      alCambiar ? "px-control-padding-x-sm" : ""
                    }`}
                  >
                    <span className="sr-only">{`${etapa}: `}</span>
                    {textoDias(n)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Card>
  );
}
