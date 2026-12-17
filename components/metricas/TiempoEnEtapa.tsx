"use client";

import { useId } from "react";
import { Hourglass } from "lucide-react";
import { Card, CardHeader, EmptyState, TextureDefs, textureFill, textureFor } from "@dashces/ui";
import type { tiempoPorEtapa } from "@/lib/metricas";
import { plural } from "@/lib/formato";

const TEXTURA = textureFor(0);

export function TiempoEnEtapa({ tiempos }: { tiempos: ReturnType<typeof tiempoPorEtapa> }) {
  const id = useId();
  const conDatos = tiempos.etapas.filter((t) => t.dias !== null);
  const maximo = Math.max(1, ...conDatos.map((t) => t.dias ?? 0));
  const lenta = [...conDatos].sort((a, b) => (b.dias ?? 0) - (a.dias ?? 0))[0];

  return (
    <Card>
      <CardHeader
        title="Tiempo en cada etapa"
        value={lenta ? plural(lenta.dias ?? 0, "día") : "—"}
        subtitle={lenta ? `en ${lenta.etapa}, la etapa más lenta` : undefined}
      />
      {conDatos.length === 0 ? (
        <EmptyState
          size="compact"
          icon={Hourglass}
          title="Sin cambios de etapa en el periodo"
          description="Cuando las oportunidades avancen verás cuántos días pasan en cada etapa."
        />
      ) : (
        <>
          <svg aria-hidden className="absolute h-0 w-0">
            <TextureDefs idPrefix={id} textures={[TEXTURA]} />
          </svg>
          <ul className="flex flex-col gap-3 px-5 pb-5">
            {tiempos.etapas.map((t) => (
              <li key={t.etapa} className="flex flex-col gap-1-5">
                <span className="flex items-baseline justify-between gap-3 text-label">
                  <span>{t.etapa}</span>
                  <span className="text-caption text-text-muted tabular-nums">
                    {t.dias === null ? "Sin datos" : `${plural(t.dias, "día")} · ${plural(t.casos, "caso")}`}
                  </span>
                </span>
                <svg aria-hidden className="h-4 w-full">
                  <rect width="100%" height="100%" className="fill-surface-sunken" />
                  {t.dias !== null && t.dias > 0 && (
                    <rect width={`${(t.dias / maximo) * 100}%`} height="100%" fill={textureFill(id, TEXTURA)} />
                  )}
                </svg>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
