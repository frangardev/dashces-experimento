"use client";

import Link from "next/link";
import { Card, CardFooter, CardHeader, RecordTable } from "@dashces/ui";
import { enlaceTexto } from "@/lib/estilos";
import { monto } from "@/lib/formato";
import { hrefFuente, type FilaFuente } from "@/lib/metricas";
import { numero, porcentaje } from "./formato";

interface Props {
  filas: FilaFuente[];
  className?: string;
}

/** Leads, tasa de cierre e ingresos por fuente: qué canal trae mejores clientes. */
export function TarjetaFuentes({ filas, className }: Props) {
  const ordenadas = [...filas].sort((a, b) => b.ingresos - a.ingresos || b.leads - a.leads);
  const mejor = ordenadas[0];
  const totalIngresos = filas.reduce((s, f) => s + f.ingresos, 0);

  return (
    <Card className={className}>
      <CardHeader variant="title" title="Por fuente" meta="Leads creados, cierre e ingresos del periodo" />
      <RecordTable
        caption="Resultados por fuente"
        rows={ordenadas}
        getRowId={(f) => f.fuente}
        getRowLabel={(f) => f.fuente}
        columns={[
          {
            id: "fuente",
            header: "Fuente",
            rowHeader: true,
            cell: (f) => (
              <Link href={hrefFuente(f.fuente)} className={enlaceTexto} aria-label={`Ver en Pipeline las oportunidades de ${f.fuente}`}>
                {f.fuente}
              </Link>
            ),
          },
          { id: "leads", header: "Leads", align: "end", cell: (f) => numero(f.leads) },
          {
            id: "cierre",
            header: "Tasa de cierre",
            align: "end",
            cell: (f) =>
              f.cierre === null ? (
                <span className="text-text-muted">—</span>
              ) : (
                <>
                  {porcentaje(f.cierre)}
                  <span className="block text-caption text-text-muted">
                    {f.ganadas} de {f.cerradas} cerradas
                  </span>
                </>
              ),
          },
          {
            id: "ingresos",
            header: "Ingresos",
            align: "end",
            cell: (f) => (f.ingresos ? monto(f.ingresos) : <span className="text-text-muted">$0</span>),
          },
        ]}
      />
      <CardFooter>
        <span>
          {totalIngresos > 0 ? (
            <>
              <strong className="text-text">{mejor.fuente}</strong> trae más ingresos: {monto(mejor.ingresos)} de{" "}
              {monto(totalIngresos)} ganados en el periodo.
            </>
          ) : (
            "Ninguna fuente tiene ventas ganadas en este periodo."
          )}
        </span>
      </CardFooter>
    </Card>
  );
}
