"use client";

import { Button, Card, CardHeader, StageStepper, useToast } from "@dashces/ui";
import { config } from "@/lib/datos";
import { plural } from "@/lib/formato";
import { diasPorEtapa } from "@/lib/oportunidad";
import { deshacer, moverEtapa } from "@/lib/pipeline";
import type { EtapaAbierta, Oportunidad } from "@/lib/tipos";

const ETAPAS = config.etapas.map((etapa) => ({ id: etapa, label: etapa }));

interface Props {
  oportunidad: Oportunidad;
  nombreEmpresa: string;
}

/** Las seis etapas abiertas: la actual marcada, los días en cada una y, si está abierta, el cambio de etapa. */
export function IndicadorEtapas({ oportunidad: o, nombreEmpresa }: Props) {
  const { toast } = useToast();
  const abierta = o.estado === "Abierta";
  const dias = diasPorEtapa(o);
  // En una cerrada se marca la última etapa por la que pasó.
  const actual = abierta ? (o.etapa as EtapaAbierta) : o.historialEtapas.at(-1)?.etapa;

  function mover(etapa: EtapaAbierta) {
    const respaldo = moverEtapa(o.id, etapa);
    if (!respaldo) return;
    toast({
      title: `${nombreEmpresa} pasó a ${etapa}`,
      description: `Probabilidad: ${config.probabilidadPorEtapa[etapa]}%`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => deshacer(respaldo) },
    });
  }

  const meta = abierta
    ? `${plural(dias[o.etapa as EtapaAbierta] ?? 0, "día", "días")} en ${o.etapa}`
    : o.estado === "Ganada"
      ? `Se ganó desde ${actual ?? "—"}`
      : `Se perdió en ${actual ?? "—"}`;

  return (
    <Card>
      <CardHeader variant="title" title="Etapas" meta={meta} />
      <div className="flex flex-col gap-4 px-card-inset-default pb-5">
        <StageStepper stages={ETAPAS} current={actual ?? ""} label={`Etapas de ${o.nombre}`} compact />
        <ol className="grid grid-cols-2 gap-x-2 gap-y-4 sm:grid-cols-3 lg:grid-cols-6" aria-label="Días por etapa">
          {config.etapas.map((etapa) => {
            const esActual = etapa === actual;
            const d = dias[etapa];
            return (
              <li key={etapa} className="flex min-w-0 flex-col items-start gap-1">
                <span className={esActual ? "text-label-strong text-text" : "text-label text-text-muted"}>
                  {etapa}
                </span>
                <span className="text-caption text-text-muted">
                  {d === null ? "Sin pasar por aquí" : plural(d, "día", "días")}
                  {esActual && abierta ? " · actual" : ""}
                </span>
                {abierta && !esActual && (
                  <Button variant="ghost" size="sm" onClick={() => mover(etapa)} aria-label={`Mover a ${etapa}`}>
                    Mover
                  </Button>
                )}
              </li>
            );
          })}
        </ol>
        {abierta && (
          <p className="text-caption text-text-muted">
            Al cambiar de etapa, la probabilidad pasa a la de esa etapa. Puedes ajustarla después en Editar.
          </p>
        )}
      </div>
    </Card>
  );
}
