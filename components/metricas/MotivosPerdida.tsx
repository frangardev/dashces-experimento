"use client";

import { ThumbsUp } from "lucide-react";
import { Card, CardHeader, EmptyState, RecordTable, type RecordTableColumn } from "@dashces/ui";
import type { FilaMotivo } from "@/lib/metricas";
import { moneda, plural } from "@/lib/formato";
import { Enlace } from "@/components/Enlace";

const columnas: RecordTableColumn<FilaMotivo>[] = [
  {
    id: "motivo",
    header: "Motivo",
    rowHeader: true,
    cell: (f) => (
      <Enlace href={f.href} aria-label={`Ver oportunidades perdidas por ${f.motivo} en Pipeline`}>
        {f.motivo}
      </Enlace>
    ),
  },
  { id: "n", header: "Oportunidades", align: "end", cell: (f) => <span className="tabular-nums">{f.oportunidades}</span> },
  { id: "valor", header: "Valor perdido", align: "end", cell: (f) => <span className="tabular-nums">{moneda(f.valor)}</span> },
];

export function MotivosPerdida({ filas }: { filas: FilaMotivo[] }) {
  const total = filas.reduce((s, f) => s + f.oportunidades, 0);
  const valor = filas.reduce((s, f) => s + f.valor, 0);
  return (
    <Card>
      <CardHeader
        title="Motivos de pérdida"
        value={moneda(valor)}
        subtitle={total > 0 ? `perdidos en ${plural(total, "oportunidad", "oportunidades")}` : "sin pérdidas"}
      />
      <RecordTable
        caption="Motivos de pérdida, del más frecuente al menos frecuente"
        columns={columnas}
        rows={filas}
        getRowId={(f) => f.motivo}
        getRowLabel={(f) => f.motivo}
        empty={
          <EmptyState
            size="compact"
            icon={ThumbsUp}
            title="Sin oportunidades perdidas"
            description="En este periodo no marcaste ninguna oportunidad como perdida."
          />
        }
      />
    </Card>
  );
}
