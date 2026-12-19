"use client";

import { Button, Card, CardHeader, EmptyState, RecordTable } from "@dashces/ui";
import { CalendarPlus, CircleCheck } from "lucide-react";
import type { OportunidadSinPaso } from "@/lib/consultas";
import { rutaOportunidad } from "@/lib/consultas";
import { formatoMonto, plural } from "@/lib/formato";
import { EnlaceTexto } from "@/components/enlace";

interface Props {
  filas: OportunidadSinPaso[];
  alAgendar: (fila: OportunidadSinPaso) => void;
}

function diasSinActividad(dias: number): string {
  if (dias === 0) return "Hoy";
  if (dias === 1) return "1 día";
  return `${dias} días`;
}

export function BloqueOportunidades({ filas, alAgendar }: Props) {
  return (
    <Card id="sin-proximo-paso" tabIndex={-1} className="scroll-mt-4 outline-none">
      <CardHeader
        variant="title"
        title="Oportunidades sin próximo paso"
        meta={filas.length > 0 ? plural(filas.length, "oportunidad", "oportunidades") : undefined}
      />
      <RecordTable
        caption="Oportunidades abiertas sin tarea pendiente"
        rows={filas}
        getRowId={(f) => f.oportunidad.id}
        getRowLabel={(f) => f.oportunidad.nombre}
        columns={[
          {
            id: "oportunidad",
            header: "Oportunidad",
            rowHeader: true,
            cell: (f) => (
              <span className="flex flex-col">
                <EnlaceTexto href={rutaOportunidad(f.oportunidad.id)}>
                  {f.empresa?.nombre ?? f.oportunidad.nombre}
                </EnlaceTexto>
                <span className="text-caption text-text-muted">{f.oportunidad.servicio}</span>
              </span>
            ),
          },
          { id: "etapa", header: "Etapa", cell: (f) => f.oportunidad.etapa },
          {
            id: "valor",
            header: "Valor",
            align: "end",
            cell: (f) => <span className="tabular-nums">{formatoMonto(f.oportunidad.valor)}</span>,
          },
          {
            id: "actividad",
            header: "Sin actividad",
            align: "end",
            cell: (f) => (
              <span className="tabular-nums text-text-muted">{diasSinActividad(f.diasSinActividad)}</span>
            ),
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
                onClick={() => alAgendar(f)}
                aria-label={`Agendar próximo paso para ${f.empresa?.nombre ?? f.oportunidad.nombre}`}
              >
                Agendar próximo paso
              </Button>
            ),
          },
        ]}
        empty={
          <EmptyState
            size="compact"
            icon={CircleCheck}
            title="Todas tus oportunidades tienen próximo paso"
            description="Cuando una se quede sin tarea pendiente, aparecerá aquí."
          />
        }
      />
    </Card>
  );
}
