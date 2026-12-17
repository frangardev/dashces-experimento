"use client";

import { useId } from "react";
import { Card, CardFooter, CardHeader, TextureDefs, TextureSwatch, textureFill, textureFor } from "@dashces/ui";
import type { MesTendencia } from "@/lib/metricas";
import { plural } from "@/lib/formato";

const SERIES = [
  { clave: "leads", nombre: "Leads nuevos", textura: textureFor(0) },
  { clave: "ganadas", nombre: "Ganadas", textura: textureFor(4) },
] as const;

/** Deja aire arriba de la barra más alta para su cifra. */
const ALTO_UTIL = 85;

export function Tendencia({ meses }: { meses: MesTendencia[] }) {
  const id = useId();
  const maximo = Math.max(1, ...meses.flatMap((m) => [m.leads, m.ganadas]));
  const leads = meses.reduce((s, m) => s + m.leads, 0);
  const ganadas = meses.reduce((s, m) => s + m.ganadas, 0);

  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="Tendencia"
        value={leads}
        subtitle={`leads nuevos y ${plural(ganadas, "ganada")} en los últimos ${meses.length} meses`}
        actions={
          <ul className="flex flex-wrap gap-4 text-caption text-text-muted">
            {SERIES.map((s) => (
              <li key={s.clave} className="flex items-center gap-2">
                <TextureSwatch texture={s.textura} />
                {s.nombre}
              </li>
            ))}
          </ul>
        }
      />

      <ul className="sr-only">
        {meses.map((m) => (
          <li key={m.clave}>
            {m.mesLargo}: {plural(m.leads, "lead nuevo", "leads nuevos")}, {plural(m.ganadas, "ganada")}
          </li>
        ))}
      </ul>

      <div aria-hidden className="flex flex-col gap-2 px-5 pb-4">
        <svg className="absolute h-0 w-0">
          <TextureDefs idPrefix={id} textures={SERIES.map((s) => s.textura)} />
        </svg>
        <div className="flex h-pie items-stretch gap-4 border-b border-border">
          {meses.map((m) => (
            <div key={m.clave} className="flex flex-1 gap-1">
              {SERIES.map((s) => {
                const valor = m[s.clave];
                const alto = (valor / maximo) * ALTO_UTIL;
                return (
                  <svg key={s.clave} className="h-full flex-1 overflow-visible">
                    {valor > 0 && (
                      <rect
                        y={`${100 - alto}%`}
                        width="100%"
                        height={`${alto}%`}
                        fill={textureFill(id, s.textura)}
                      />
                    )}
                    <text
                      x="50%"
                      y={`${100 - alto}%`}
                      dy={-6}
                      textAnchor="middle"
                      className="fill-text-muted text-caption tabular-nums"
                    >
                      {valor}
                    </text>
                  </svg>
                );
              })}
            </div>
          ))}
        </div>
        <div className="flex gap-4">
          {meses.map((m) => (
            <span key={m.clave} className="flex-1 text-center text-caption text-text-muted capitalize">
              {m.mes}
            </span>
          ))}
        </div>
      </div>

      <CardFooter>
        <p>
          {leads > 0 ? (
            <>
              Cierras <strong className="text-text">{ganadas}</strong> por cada{" "}
              <strong className="text-text">{leads}</strong> leads que entran.
            </>
          ) : (
            "Sin leads en los últimos meses."
          )}
        </p>
      </CardFooter>
    </Card>
  );
}
