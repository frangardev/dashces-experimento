"use client";

import Link from "next/link";
import { Card, CardHeader, EmptyState, RecordTable, formatAmount } from "@dashces/ui";
import { CircleCheck } from "lucide-react";
import type { FilaMotivo } from "@/lib/metricas";
import { hrefPipeline } from "@/lib/rutas";
import { plural } from "@/lib/hoy";

export function BloqueMotivos({ filas }: { filas: FilaMotivo[] }) {
  const total = filas.reduce((s, f) => s + f.oportunidades, 0);
  const valor = filas.reduce((s, f) => s + f.valor, 0);

  return (
    <Card className="h-full">
      <CardHeader
        variant="title"
        title="Motivos de pérdida"
        meta={total ? `${plural(total, "perdida", "perdidas")} · ${formatAmount(valor)}` : undefined}
      />
      <RecordTable
        caption="Motivos de pérdida, de más a menos frecuente"
        rows={filas}
        getRowId={(f) => f.motivo}
        getRowLabel={(f) => f.motivo}
        empty={
          <EmptyState
            size="compact"
            icon={CircleCheck}
            title="No perdiste oportunidades en el periodo"
            description="Cuando marques una como Perdida, su motivo aparecerá aquí."
          />
        }
        columns={[
          {
            id: "posicion",
            header: "Posición",
            hideHeader: true,
            cell: (f) => <span className="tabular-nums text-text-muted">{filas.indexOf(f) + 1}</span>,
          },
          {
            id: "motivo",
            header: "Motivo",
            rowHeader: true,
            cell: (f) => (
              <Link
                href={hrefPipeline({ etapa: "Perdida", motivo: f.motivo })}
                className="font-semibold text-text hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                {f.motivo}
              </Link>
            ),
          },
          {
            id: "oportunidades",
            header: "Oportunidades",
            align: "end",
            cell: (f) => <span className="tabular-nums">{f.oportunidades}</span>,
          },
          {
            id: "valor",
            header: "Valor perdido",
            align: "end",
            cell: (f) => <span className="tabular-nums">{formatAmount(f.valor)}</span>,
          },
        ]}
      />
    </Card>
  );
}
