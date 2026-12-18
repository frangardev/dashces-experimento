"use client";

import Link from "next/link";
import type { Ref } from "react";
import { Button, Card, CardHeader, EmptyState, RecordTable, formatAmount } from "@dashces/ui";
import { CalendarPlus, CircleCheck } from "lucide-react";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import { config } from "@/lib/datos";
import { diasTexto } from "@/lib/fechas";
import { plural, sugerirSiguientePaso, type FilaSinPaso } from "@/lib/hoy";
import { hrefOportunidad } from "@/lib/rutas";

export function BloqueSinPaso({ filas, ref }: { filas: FilaSinPaso[]; ref?: Ref<HTMLElement> }) {
  const { abrir } = usePanelNuevo();
  const enJuego = filas.reduce((suma, f) => suma + f.oportunidad.valor, 0);

  return (
    <Card id="sin-proximo-paso" ref={ref} tabIndex={-1} className="scroll-mt-6 outline-none">
      <CardHeader
        variant="title"
        title="Oportunidades sin próximo paso"
        meta={filas.length ? `${plural(filas.length, "oportunidad", "oportunidades")} · ${formatAmount(enJuego)}` : undefined}
      />
      <RecordTable
        caption="Oportunidades abiertas sin tarea pendiente"
        rows={filas}
        getRowId={(f) => f.oportunidad.id}
        getRowLabel={(f) => f.oportunidad.nombre}
        empty={
          <EmptyState
            size="compact"
            icon={CircleCheck}
            title="Todas tus oportunidades tienen próximo paso"
            description="Cada oportunidad abierta tiene al menos una tarea pendiente."
          />
        }
        columns={[
          {
            id: "oportunidad",
            header: "Oportunidad",
            rowHeader: true,
            cell: (f) => (
              <Link
                href={hrefOportunidad(f.oportunidad.id)}
                className="font-semibold text-text hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                {f.oportunidad.nombre}
              </Link>
            ),
          },
          {
            id: "etapa",
            header: "Etapa",
            cell: (f) => (
              <span className="whitespace-nowrap">
                {f.oportunidad.etapa}
                {f.oportunidad.etapa in config.probabilidadPorEtapa && (
                  <span className="text-text-muted"> · {f.oportunidad.probabilidad}%</span>
                )}
              </span>
            ),
          },
          {
            id: "valor",
            header: "Valor",
            align: "end",
            cell: (f) => <span className="tabular-nums">{formatAmount(f.oportunidad.valor)}</span>,
          },
          {
            id: "sin-actividad",
            header: "Sin actividad",
            align: "end",
            cell: (f) => {
              const estancada = f.diasSinActividad >= config.diasParaEstancada;
              return (
                <span className={`whitespace-nowrap tabular-nums ${estancada ? "font-semibold text-text" : "text-text-muted"}`}>
                  {diasTexto(f.diasSinActividad)}
                  {estancada && <span className="sr-only"> (estancada)</span>}
                </span>
              );
            },
          },
          {
            id: "accion",
            header: "Acción",
            hideHeader: true,
            align: "end",
            cell: (f) => (
              <Button
                variant="secondary"
                size="sm"
                icon={CalendarPlus}
                aria-label={`Agendar próximo paso para ${f.oportunidad.nombre}`}
                onClick={() => {
                  const paso = sugerirSiguientePaso(f.oportunidad, f.empresa);
                  abrir("tarea", {
                    empresaId: f.oportunidad.empresaId,
                    oportunidadId: f.oportunidad.id,
                    titulo: paso.titulo,
                    tipoTarea: paso.tipo,
                  });
                }}
              >
                Agendar próximo paso
              </Button>
            ),
          },
        ]}
      />
    </Card>
  );
}
