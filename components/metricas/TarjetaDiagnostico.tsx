"use client";

import { Card, CardHeader } from "@dashces/ui";

/** De uno a tres hallazgos del periodo, armados con reglas fijas (no con IA). */
export function TarjetaDiagnostico({ mensajes }: { mensajes: string[] }) {
  return (
    <Card>
      <CardHeader title="Diagnóstico" />
      {mensajes.length ? (
        <ul className="flex flex-col divide-y divide-border px-card-inset-default pb-4">
          {mensajes.map((mensaje) => (
            <li key={mensaje} className="py-3 text-body text-text first:pt-0">
              {mensaje}
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-card-inset-default pb-6 text-label text-text-muted">
          Todavía no hay casos suficientes en este periodo para señalar una caída, un cuello de botella o una fuente
          que destaque.
        </p>
      )}
    </Card>
  );
}
