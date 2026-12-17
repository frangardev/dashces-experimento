"use client";

import { Lightbulb } from "lucide-react";
import { Card, CardFooter, CardHeader, EmptyState } from "@dashces/ui";

export function Diagnostico({ mensajes }: { mensajes: string[] }) {
  return (
    <Card>
      <CardHeader variant="title" title="Diagnóstico" />
      {mensajes.length === 0 ? (
        <EmptyState
          size="compact"
          icon={Lightbulb}
          title="Sin hallazgos en este periodo"
          description="No hay una caída, una etapa lenta o una fuente que destaque con los datos del periodo."
        />
      ) : (
        <ul className="flex flex-col gap-2 px-1">
          {mensajes.map((m) => (
            <li key={m} className="rounded-panel bg-surface-raised p-4 text-body">
              {m}.
            </li>
          ))}
        </ul>
      )}
      <CardFooter>
        <p>Calculado con reglas fijas a partir de tus datos.</p>
      </CardFooter>
    </Card>
  );
}
