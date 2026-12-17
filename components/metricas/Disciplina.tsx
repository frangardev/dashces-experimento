"use client";

import { Card, CardFooter, CardHeader } from "@dashces/ui";
import { plural } from "@/lib/formato";
import { EnlaceAccion } from "@/components/Enlace";

interface Props {
  vencidas: number;
  sinPaso: number;
}

export function Disciplina({ vencidas, sinPaso }: Props) {
  const alDia = vencidas === 0 && sinPaso === 0;
  return (
    <Card>
      <CardHeader variant="title" title="Disciplina de seguimiento" meta="Al día de hoy" />
      <dl className="grid gap-2 px-1 sm:grid-cols-2">
        <div className="flex flex-col gap-1 rounded-panel bg-surface-raised p-panel-padding">
          <dt className="text-label text-text-muted">Tareas vencidas</dt>
          <dd className={`text-display tabular-nums ${vencidas > 0 ? "text-danger" : ""}`}>{vencidas}</dd>
        </div>
        <div className="flex flex-col gap-1 rounded-panel bg-surface-raised p-panel-padding">
          <dt className="text-label text-text-muted">Oportunidades sin próximo paso</dt>
          <dd className="text-display tabular-nums">{sinPaso}</dd>
        </div>
      </dl>
      <CardFooter>
        <p>
          {alDia
            ? "Todo tu seguimiento está al día."
            : `${plural(vencidas, "tarea vencida", "tareas vencidas")} y ${plural(sinPaso, "oportunidad", "oportunidades")} sin próximo paso por atender.`}
        </p>
        <EnlaceAccion href="/">Ir a Hoy</EnlaceAccion>
      </CardFooter>
    </Card>
  );
}
