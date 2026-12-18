"use client";

import Link from "next/link";
import { CalendarPlus, CircleCheck } from "lucide-react";
import { Button, Card, CardHeader, EmptyState, RecordTable } from "@dashces/ui";
import type { OportunidadSinPaso } from "@/lib/crm";
import { monto, plural } from "@/lib/formato";
import { enlaceTexto } from "@/lib/estilos";

interface Props {
  filas: OportunidadSinPaso[];
  onAgendar: (fila: OportunidadSinPaso) => void;
}

function diasSinActividad(dias: number): string {
  if (dias === 0) return "Hoy hubo actividad";
  return plural(dias, "día", "días");
}

/** Oportunidades abiertas sin tarea pendiente: cada una necesita un próximo paso. */
export function TarjetaOportunidades({ filas, onAgendar }: Props) {
  const enJuego = filas.reduce((suma, f) => suma + f.oportunidad.valor, 0);

  return (
    <Card id="sin-proximo-paso" className="scroll-mt-4">
      <CardHeader
        variant="title"
        title="Oportunidades sin próximo paso"
        meta={filas.length ? `${plural(filas.length, "oportunidad", "oportunidades")} · ${monto(enJuego)}` : undefined}
      />
      <RecordTable
        caption="Oportunidades sin próximo paso"
        rows={filas}
        getRowId={(f) => f.oportunidad.id}
        getRowLabel={(f) => f.oportunidad.nombre}
        columns={[
          {
            id: "oportunidad",
            header: "Oportunidad",
            rowHeader: true,
            cell: (f) => (
              <span className="block">
                <Link href={`/oportunidades/${f.oportunidad.id}`} className={enlaceTexto}>
                  {f.oportunidad.nombre}
                </Link>
                <span className="block text-caption text-text-muted">{f.empresa?.nombre ?? "—"}</span>
              </span>
            ),
          },
          { id: "etapa", header: "Etapa", cell: (f) => f.oportunidad.etapa },
          { id: "valor", header: "Valor", align: "end", cell: (f) => monto(f.oportunidad.valor) },
          {
            id: "actividad",
            header: "Sin actividad",
            align: "end",
            cell: (f) => <span className="text-text-muted">{diasSinActividad(f.diasSinActividad)}</span>,
          },
          {
            id: "accion",
            header: "Acción",
            hideHeader: true,
            align: "end",
            cell: (f) => (
              <Button
                variant="ghost"
                size="sm"
                icon={CalendarPlus}
                aria-label={`Agendar próximo paso para ${f.oportunidad.nombre}`}
                onClick={() => onAgendar(f)}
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
            title="Todas tienen próximo paso"
            description="Cada oportunidad abierta tiene al menos una tarea pendiente."
          />
        }
      />
    </Card>
  );
}
