"use client";

import { Waypoints } from "lucide-react";
import { Card, CardHeader, EmptyState, RecordTable, type RecordTableColumn } from "@dashces/ui";
import type { FilaFuente } from "@/lib/metricas";
import { moneda } from "@/lib/formato";
import { Enlace } from "@/components/Enlace";
import { porcentaje } from "@/components/metricas/Indicadores";

const columnas: RecordTableColumn<FilaFuente>[] = [
  {
    id: "fuente",
    header: "Fuente",
    rowHeader: true,
    cell: (f) => (
      <Enlace href={f.href} aria-label={`Ver oportunidades de ${f.fuente} en Pipeline`}>
        {f.fuente}
      </Enlace>
    ),
  },
  { id: "leads", header: "Leads", align: "end", cell: (f) => <span className="tabular-nums">{f.leads}</span> },
  {
    id: "cierre",
    header: "Cierre",
    align: "end",
    cell: (f) =>
      f.cierre.tasa === null ? (
        <span className="text-text-muted">—</span>
      ) : (
        <span className="flex flex-col items-end">
          <span className="tabular-nums">{porcentaje(f.cierre.tasa)}</span>
          <span className="text-caption text-text-muted tabular-nums">
            {f.cierre.si} de {f.cierre.total} cerradas
          </span>
        </span>
      ),
  },
  {
    id: "ingresos",
    header: "Ingresos",
    align: "end",
    cell: (f) => (
      <span className={`tabular-nums ${f.ingresos === 0 ? "text-text-muted" : ""}`}>{moneda(f.ingresos)}</span>
    ),
  },
];

export function PorFuente({ filas }: { filas: FilaFuente[] }) {
  const conDatos = filas.filter((f) => f.leads > 0 || f.cierre.total > 0);
  return (
    <Card className="lg:col-span-2">
      <CardHeader variant="title" title="Por fuente" meta="Qué canal trae mejores clientes" />
      <RecordTable
        caption="Leads, tasa de cierre e ingresos por fuente"
        columns={columnas}
        rows={conDatos}
        getRowId={(f) => f.fuente}
        getRowLabel={(f) => f.fuente}
        empty={
          <EmptyState
            size="compact"
            icon={Waypoints}
            title="Sin leads ni cierres en el periodo"
            description="Cuando entren oportunidades verás aquí qué fuente convierte mejor."
          />
        }
      />
    </Card>
  );
}
