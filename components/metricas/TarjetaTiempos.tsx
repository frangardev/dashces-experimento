"use client";

import { Card, CardFooter, CardHeader } from "@dashces/ui";
import { plural } from "@/lib/formato";
import type { TiempoEtapa } from "@/lib/metricas";

/** Días promedio por etapa en barras horizontales; la más lenta se marca como cuello de botella. */
export function TarjetaTiempos({ tiempos }: { tiempos: TiempoEtapa[] }) {
  const conDatos = tiempos.filter((t) => t.dias !== null);
  const maximo = Math.max(1, ...conDatos.map((t) => t.dias ?? 0));
  const lenta = conDatos.length ? conDatos.reduce((a, b) => ((b.dias ?? 0) > (a.dias ?? 0) ? b : a)) : null;

  return (
    <Card>
      <CardHeader title="Tiempo en cada etapa" subtitle="días promedio" />
      <ul className="flex flex-col gap-3 px-card-inset-default pb-4">
        {tiempos.map((t) => {
          const esLenta = t === lenta && conDatos.length > 1;
          return (
            <li key={t.etapa} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-label text-text">{t.etapa}</span>
                <span className="shrink-0 text-label-strong tabular-nums text-text">
                  {t.dias === null ? <span className="text-text-muted">—</span> : plural(t.dias, "día", "días")}
                </span>
              </div>
              <svg
                viewBox="0 0 100 6"
                preserveAspectRatio="none"
                className="h-track w-full"
                aria-hidden="true"
                focusable="false"
              >
                <rect width="100" height="6" className="fill-surface-sunken" />
                {t.dias !== null && t.dias > 0 && (
                  <rect
                    width={(t.dias / maximo) * 100}
                    height="6"
                    className={esLenta ? "fill-accent" : "fill-chart-3-ink"}
                  />
                )}
              </svg>
              <span className="text-caption text-text-muted">
                {t.oportunidades ? plural(t.oportunidades, "oportunidad", "oportunidades") : "Sin oportunidades"}
              </span>
            </li>
          );
        })}
      </ul>
      <CardFooter>
        <span>
          {lenta && conDatos.length > 1 ? (
            <>
              El cuello de botella está en <strong className="text-text">{lenta.etapa}</strong>: las oportunidades
              pasan ahí {plural(lenta.dias ?? 0, "día", "días")} en promedio.
            </>
          ) : (
            "Aún no hay suficientes etapas con datos para comparar."
          )}
        </span>
      </CardFooter>
    </Card>
  );
}
