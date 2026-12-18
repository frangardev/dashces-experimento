"use client";

import { Card, CardHeader, EmptyState } from "@dashces/ui";
import { Lightbulb } from "lucide-react";

export function BloqueDiagnostico({ mensajes }: { mensajes: string[] }) {
  return (
    <Card className="h-full">
      <CardHeader variant="title" title="Diagnóstico" meta="Reglas sobre tus datos del periodo" />
      {mensajes.length ? (
        <ol className="flex flex-col gap-3 px-5 pb-5">
          {mensajes.map((m, i) => (
            <li key={m} className="flex gap-3 rounded-panel bg-surface-raised p-4 text-body text-text">
              <span aria-hidden="true" className="font-semibold tabular-nums text-text-muted">
                {i + 1}
              </span>
              <span>{m}</span>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState
          size="compact"
          icon={Lightbulb}
          title="Aún no hay un patrón claro"
          description="Con más oportunidades cerradas y más movimiento entre etapas aparecerán aquí las caídas y los cuellos de botella."
        />
      )}
    </Card>
  );
}
