"use client";

import Link from "next/link";
import { Card, CardHeader, EmptyState } from "@dashces/ui";
import { Hourglass } from "lucide-react";
import type { TiempoEtapas } from "@/lib/metricas";
import { hrefPipeline } from "@/lib/rutas";
import { plural } from "@/lib/hoy";

export function BloqueTiempos({ tiempos }: { tiempos: TiempoEtapas }) {
  const max = Math.max(1, ...tiempos.filas.map((f) => f.dias ?? 0));
  const hayDatos = tiempos.filas.some((f) => f.dias !== null);

  return (
    <Card className="h-full">
      <CardHeader
        variant="title"
        title="Tiempo en cada etapa"
        meta={tiempos.promedio !== null ? `Promedio ${Math.round(tiempos.promedio)} días` : undefined}
      />
      {hayDatos ? (
        <ul className="flex flex-col gap-1 px-3 pb-4">
          {tiempos.filas.map((f) => {
            const cuello = f.etapa === tiempos.cuelloDeBotella;
            const ancho = f.dias === null ? 0 : Math.max(2, (f.dias / max) * 100);
            return (
              <li key={f.etapa}>
                <Link
                  href={hrefPipeline({ etapa: f.etapa })}
                  className="grid grid-cols-[8.5rem_1fr_4.5rem] items-center gap-3 rounded-row px-2 py-2 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring"
                >
                  <span className={`truncate text-label ${cuello ? "font-semibold text-text" : "text-text-muted"}`}>
                    {f.etapa}
                  </span>
                  <span className="h-2 overflow-hidden rounded-pill bg-surface-sunken" aria-hidden="true">
                    <span
                      className={`block h-full rounded-pill ${cuello ? "bg-text" : "bg-text-faint"}`}
                      style={{ width: `${ancho}%` }}
                    />
                  </span>
                  <span className="text-right text-label tabular-nums">
                    {f.dias === null ? (
                      <span className="text-text-muted">—</span>
                    ) : (
                      <span className={cuello ? "font-semibold text-text" : "text-text"}>
                        {f.dias === 1 ? "1 día" : `${f.dias} días`}
                      </span>
                    )}
                    <span className="sr-only">
                      {f.dias === null
                        ? " sin oportunidades en el periodo"
                        : ` en promedio, ${plural(f.oportunidades, "oportunidad", "oportunidades")}`}
                      {cuello ? ", cuello de botella" : ""}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          size="compact"
          icon={Hourglass}
          title="Sin oportunidades en movimiento"
          description="Ninguna oportunidad estuvo en una etapa abierta durante el periodo."
        />
      )}
      {tiempos.cuelloDeBotella && (
        <p className="px-5 pb-5 text-caption text-text-muted">
          La etapa más lenta es <strong className="text-text">{tiempos.cuelloDeBotella}</strong>. Incluye las
          oportunidades que siguen ahí, medidas hasta hoy.
        </p>
      )}
    </Card>
  );
}
