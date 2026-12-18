"use client";

import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { Card, CardFooter, CardHeader, EmptyState, RecordTable } from "@dashces/ui";
import { enlaceTexto } from "@/lib/estilos";
import { monto, plural } from "@/lib/formato";
import { hrefMotivo, type FilaMotivo } from "@/lib/metricas";
import { numero } from "./formato";

/** Ranking de motivos de pérdida del periodo, con cuántas oportunidades y cuánto valor. */
export function TarjetaMotivos({ filas }: { filas: FilaMotivo[] }) {
  const total = filas.reduce((s, f) => s + f.oportunidades, 0);
  const valor = filas.reduce((s, f) => s + f.valor, 0);

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Motivos de pérdida"
        meta={total ? plural(total, "perdida", "perdidas") : undefined}
      />
      <RecordTable
        caption="Motivos de pérdida"
        rows={filas}
        getRowId={(f) => f.motivo}
        getRowLabel={(f) => f.motivo}
        columns={[
          {
            id: "motivo",
            header: "Motivo",
            rowHeader: true,
            cell: (f) => (
              <Link href={hrefMotivo(f.motivo)} className={enlaceTexto} aria-label={`Ver en Pipeline las perdidas por ${f.motivo}`}>
                {f.motivo}
              </Link>
            ),
          },
          { id: "oportunidades", header: "Oport.", align: "end", cell: (f) => numero(f.oportunidades) },
          { id: "valor", header: "Valor perdido", align: "end", cell: (f) => monto(f.valor) },
        ]}
        empty={
          <EmptyState
            size="compact"
            icon={CircleCheck}
            title="Sin oportunidades perdidas"
            description="Ninguna oportunidad se marcó como perdida en este periodo."
          />
        }
      />
      {total > 0 && (
        <CardFooter>
          <span>
            <strong className="text-text">{monto(valor)}</strong> perdidos en el periodo.
          </span>
        </CardFooter>
      )}
    </Card>
  );
}
