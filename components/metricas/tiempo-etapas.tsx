"use client";

// Barras horizontales de días por etapa. Una sola serie: todas con la misma textura.
// La etapa más lenta (si pasa del doble del promedio) lleva el único accent de la tarjeta.
import { useId } from "react";
import { TextureDefs, textureFill } from "@dashces/ui";
import type { EtapaAbierta } from "@/lib/tipos";
import type { TiemposEtapas } from "@/lib/metricas";
import { formatoDias } from "@/components/metricas/formato";

const TEXTURA = 3;

interface Props {
  tiempos: TiemposEtapas;
  cuello: EtapaAbierta | null;
}

export function TiempoEtapas({ tiempos, cuello }: Props) {
  const id = useId();
  const maximo = Math.max(1, ...tiempos.etapas.map((e) => e.dias ?? 0));

  return (
    <div className="px-card-inset-default pb-5">
      <svg aria-hidden className="absolute size-0">
        <TextureDefs idPrefix={id} textures={[TEXTURA]} />
      </svg>
      <ul className="flex flex-col gap-3">
        {tiempos.etapas.map((e) => {
          const destacada = e.etapa === cuello;
          const ancho = e.dias === null ? 0 : Math.max(2, (e.dias / maximo) * 100);
          return (
            <li key={e.etapa} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-3 text-label">
                <span className="text-text">{e.etapa}</span>
                <span
                  className={`tabular-nums ${
                    destacada ? "text-label-strong text-accent" : e.dias === null ? "text-text-faint" : "text-text-muted"
                  }`}
                >
                  {e.dias === null ? "Sin datos" : formatoDias(e.dias)}
                  {destacada && <span className="sr-only"> (cuello de botella)</span>}
                </span>
              </div>
              <svg aria-hidden className="block h-4 w-full">
                {e.dias !== null && (
                  <rect
                    x="0"
                    y="0"
                    width={`${ancho}%`}
                    height="100%"
                    rx={3}
                    fill={textureFill(id, TEXTURA)}
                    className="stroke-border-strong"
                    strokeWidth={1}
                  />
                )}
              </svg>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
