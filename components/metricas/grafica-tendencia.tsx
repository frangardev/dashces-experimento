"use client";

// Barras agrupadas por mes. El sistema no tiene gráfica de barras: se compone con TextureDefs,
// una textura por serie y su leyenda con TextureSwatch.
import { useId } from "react";
import { TextureDefs, TextureSwatch, textureFill, textureFor } from "@dashces/ui";
import type { MesTendencia } from "@/lib/metricas";
import { nombreMes, nombreMesCorto } from "@/lib/metricas";
import { plural } from "@/lib/formato";

const SERIES = [
  { clave: "leads", nombre: "Leads nuevos", textura: textureFor(0) },
  { clave: "ganadas", nombre: "Ganadas", textura: textureFor(3) },
] as const;

/** Alto máximo de una barra (en % del área), para dejar aire a la cifra de arriba. */
const ALTO_MAXIMO = 82;

interface Props {
  meses: MesTendencia[];
}

export function GraficaTendencia({ meses }: Props) {
  const id = useId();
  const maximo = Math.max(1, ...meses.flatMap((m) => [m.leads, m.ganadas]));
  const ancho = 100 / meses.length;

  const resumen = meses
    .map(
      (m) =>
        `${nombreMes(m.inicio)}${m.enCurso ? " (en curso)" : ""}: ${plural(m.leads, "lead", "leads")}, ${plural(
          m.ganadas,
          "ganada",
          "ganadas",
        )}`,
    )
    .join("; ");

  return (
    <div className="flex flex-col gap-4 px-card-inset-default pb-5">
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-caption text-text-muted">
        {SERIES.map((s) => (
          <li key={s.clave} className="flex items-center gap-2">
            <TextureSwatch texture={s.textura} />
            {s.nombre}
          </li>
        ))}
      </ul>

      <svg
        role="img"
        aria-label={`Leads nuevos y oportunidades ganadas por mes. ${resumen}.`}
        className="block h-chart-height w-full overflow-visible"
      >
        <TextureDefs idPrefix={id} textures={SERIES.map((s) => s.textura)} />
        {meses.map((m, i) =>
          SERIES.map((s, j) => {
            const valor = m[s.clave];
            const alto = (valor / maximo) * ALTO_MAXIMO;
            const x = i * ancho + ancho * (0.16 + j * 0.36);
            const anchoBarra = ancho * 0.32;
            const centro = x + anchoBarra / 2;
            return (
              <g key={`${m.clave}-${s.clave}`}>
                <title>{`${nombreMes(m.inicio)}: ${plural(valor, s.clave === "leads" ? "lead nuevo" : "ganada", s.clave === "leads" ? "leads nuevos" : "ganadas")}`}</title>
                {valor > 0 && (
                  <rect
                    x={`${x}%`}
                    y={`${100 - alto}%`}
                    width={`${anchoBarra}%`}
                    height={`${alto}%`}
                    rx={4}
                    fill={textureFill(id, s.textura)}
                    className="stroke-border-strong"
                    strokeWidth={1}
                  />
                )}
                <text
                  x={`${centro}%`}
                  y={`${100 - alto}%`}
                  dy={-8}
                  textAnchor="middle"
                  className="fill-text text-caption tabular-nums"
                >
                  {valor}
                </text>
              </g>
            );
          }),
        )}
        <line x1="0" x2="100%" y1="100%" y2="100%" className="stroke-border-strong" strokeWidth={1} />
      </svg>

      <ol aria-hidden className="grid grid-cols-6 text-center text-caption text-text-muted">
        {meses.map((m) => (
          <li key={m.clave}>
            {nombreMesCorto(m.inicio)}
            {m.enCurso && <span className="block text-text-faint">en curso</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
