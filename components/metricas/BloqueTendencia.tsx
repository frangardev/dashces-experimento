"use client";

import { useId, useState } from "react";
import { Card, CardHeader, TextureDefs, TextureSwatch, textureFill } from "@dashces/ui";
import { plural } from "@/lib/hoy";
import type { MesTendencia } from "@/lib/metricas";

const SERIES = [
  { clave: "leads", nombre: "Leads nuevos", textura: 2 },
  { clave: "ganadas", nombre: "Ganadas", textura: 6 },
] as const;

// Geometría del SVG (unidades del viewBox; escala al ancho de la tarjeta).
const ANCHO = 640;
const ALTO = 220;
const M = { arriba: 16, abajo: 28, izq: 28, der: 8 };
const BARRA = 18;
const SEPARACION = 2;

export function BloqueTendencia({ meses }: { meses: MesTendencia[] }) {
  const id = useId();
  const [activo, setActivo] = useState<number | null>(null);

  const maximo = Math.max(1, ...meses.flatMap((m) => [m.leads, m.ganadas]));
  const paso = maximo <= 5 ? 1 : Math.ceil(maximo / 4);
  const tope = Math.ceil(maximo / paso) * paso;
  const marcas = Array.from({ length: tope / paso + 1 }, (_, i) => i * paso);

  const altoPlot = ALTO - M.arriba - M.abajo;
  const anchoGrupo = (ANCHO - M.izq - M.der) / meses.length;
  const y = (v: number) => M.arriba + altoPlot - (v / tope) * altoPlot;

  const totalLeads = meses.reduce((s, m) => s + m.leads, 0);
  const totalGanadas = meses.reduce((s, m) => s + m.ganadas, 0);
  const mes = activo !== null ? meses[activo] : null;

  return (
    <Card className="h-full">
      <CardHeader
        variant="title"
        title="Tendencia"
        meta={`Últimos 6 meses · ${plural(totalLeads, "lead", "leads")} · ${plural(totalGanadas, "ganada", "ganadas")}`}
      />

      <div className="flex flex-wrap gap-4 px-5 pb-2 text-caption text-text-muted" aria-hidden="true">
        {SERIES.map((s) => (
          <span key={s.clave} className="inline-flex items-center gap-2">
            <TextureSwatch texture={s.textura} />
            {s.nombre}
          </span>
        ))}
      </div>

      <div className="relative px-3 pb-4">
        <svg
          viewBox={`0 0 ${ANCHO} ${ALTO}`}
          className="block h-auto w-full"
          role="img"
          aria-label="Leads nuevos y oportunidades ganadas por mes, últimos 6 meses. Los datos están en la tabla siguiente."
          onMouseLeave={() => setActivo(null)}
        >
          <TextureDefs idPrefix={id} textures={SERIES.map((s) => s.textura)} />
          {marcas.map((v) => (
            <g key={v}>
              <line
                x1={M.izq}
                x2={ANCHO - M.der}
                y1={y(v)}
                y2={y(v)}
                className={v === 0 ? "stroke-border-strong" : "stroke-border"}
                strokeWidth={1}
              />
              <text x={M.izq - 8} y={y(v)} dy="0.32em" textAnchor="end" className="fill-text-muted text-[11px] tabular-nums">
                {v}
              </text>
            </g>
          ))}

          {meses.map((m, i) => {
            const centro = M.izq + anchoGrupo * i + anchoGrupo / 2;
            return (
              <g key={m.clave}>
                {activo === i && (
                  <rect
                    x={M.izq + anchoGrupo * i + 4}
                    y={M.arriba}
                    width={anchoGrupo - 8}
                    height={altoPlot}
                    rx={6}
                    className="fill-surface-hover"
                  />
                )}
                {SERIES.map((s, j) => {
                  const valor = m[s.clave];
                  const x = centro - BARRA - SEPARACION / 2 + j * (BARRA + SEPARACION);
                  const alto = y(0) - y(valor);
                  if (valor === 0) return null;
                  return (
                    <path
                      key={s.clave}
                      d={barra(x, y(valor), BARRA, alto)}
                      fill={textureFill(id, s.textura)}
                      className="stroke-border-strong"
                      strokeWidth={1}
                    />
                  );
                })}
                <text x={centro} y={ALTO - 8} textAnchor="middle" className="fill-text-muted text-[11px]">
                  {m.etiqueta}
                </text>
                {/* Zona de hover más grande que las barras. */}
                <rect
                  x={M.izq + anchoGrupo * i}
                  y={0}
                  width={anchoGrupo}
                  height={ALTO}
                  fill="transparent"
                  onMouseEnter={() => setActivo(i)}
                />
              </g>
            );
          })}
        </svg>

        {mes && activo !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-control border border-border bg-surface-raised px-3 py-2 text-caption text-text shadow-sm"
            style={{ left: `${((M.izq + anchoGrupo * activo + anchoGrupo / 2) / ANCHO) * 100}%` }}
            aria-hidden="true"
          >
            <p className="font-semibold capitalize">{mes.nombre}</p>
            <p className="tabular-nums text-text-muted">
              {plural(mes.leads, "lead nuevo", "leads nuevos")} · {plural(mes.ganadas, "ganada", "ganadas")}
            </p>
          </div>
        )}
      </div>

      <table className="sr-only">
        <caption>Leads nuevos y oportunidades ganadas por mes</caption>
        <thead>
          <tr>
            <th scope="col">Mes</th>
            <th scope="col">Leads nuevos</th>
            <th scope="col">Ganadas</th>
          </tr>
        </thead>
        <tbody>
          {meses.map((m) => (
            <tr key={m.clave}>
              <th scope="row">{m.nombre}</th>
              <td>{m.leads}</td>
              <td>{m.ganadas}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/** Barra con las esquinas de arriba redondeadas (4) y la base recta sobre el eje. */
function barra(x: number, y: number, ancho: number, alto: number): string {
  const r = Math.min(4, alto, ancho / 2);
  return `M${x},${y + alto} V${y + r} Q${x},${y} ${x + r},${y} H${x + ancho - r} Q${x + ancho},${y} ${x + ancho},${y + r} V${y + alto} Z`;
}
