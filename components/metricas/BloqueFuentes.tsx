"use client";

import Link from "next/link";
import { Card, CardHeader, EmptyState, RecordTable, formatAmount } from "@dashces/ui";
import { Radio } from "lucide-react";
import { numero, porcentaje } from "@/components/metricas/formato";
import type { FilaFuente } from "@/lib/metricas";
import { hrefPipeline } from "@/lib/rutas";

export function BloqueFuentes({ filas }: { filas: FilaFuente[] }) {
  const conDatos = filas.filter((f) => f.leads > 0 || f.cerradas > 0);
  const mejor = conDatos.find((f) => f.ingresos > 0);

  return (
    <Card className="h-full">
      <CardHeader
        variant="title"
        title="Por fuente"
        meta={mejor ? `Más ingresos: ${mejor.fuente}` : undefined}
      />
      <RecordTable
        caption="Leads, tasa de cierre e ingresos por fuente"
        rows={conDatos}
        getRowId={(f) => f.fuente}
        getRowLabel={(f) => f.fuente}
        empty={
          <EmptyState
            size="compact"
            icon={Radio}
            title="Sin leads ni cierres en el periodo"
            description="Cuando entren oportunidades verás qué canal trae mejores clientes."
          />
        }
        columns={[
          {
            id: "fuente",
            header: "Fuente",
            rowHeader: true,
            cell: (f) => (
              <Link
                href={hrefPipeline({ fuente: f.fuente })}
                className="font-semibold text-text hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                {f.fuente}
              </Link>
            ),
          },
          { id: "leads", header: "Leads", align: "end", cell: (f) => <span className="tabular-nums">{numero(f.leads)}</span> },
          {
            id: "cierre",
            header: "Tasa de cierre",
            align: "end",
            cell: (f) =>
              f.tasaCierre === null ? (
                <span className="text-text-muted">Sin cierres</span>
              ) : (
                <span className="whitespace-nowrap tabular-nums">
                  {porcentaje(f.tasaCierre)}
                  <span className="text-text-muted">
                    {" "}
                    · {f.ganadas} de {f.cerradas}
                  </span>
                </span>
              ),
          },
          {
            id: "ingresos",
            header: "Ingresos",
            align: "end",
            cell: (f) => (
              <span className={`tabular-nums ${f.ingresos ? "" : "text-text-muted"}`}>{formatAmount(f.ingresos)}</span>
            ),
          },
        ]}
      />
    </Card>
  );
}
