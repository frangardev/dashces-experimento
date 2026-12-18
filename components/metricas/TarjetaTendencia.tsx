"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Card, CardHeader, ChartLegend, TextureDefs, textureFill, textureFor } from "@dashces/ui";
import { plural } from "@/lib/formato";
import type { MesTendencia } from "@/lib/metricas";
import { numero } from "./formato";

interface Props {
  meses: MesTendencia[];
  className?: string;
}

const SERIES = [
  { clave: "leads", nombre: "Leads nuevos", textura: textureFor(0) },
  { clave: "ganadas", nombre: "Ganadas", textura: textureFor(1) },
] as const;

// Geometría en unidades del SVG (1 = 1px al medir el ancho real).
const ALTO = 220;
const MARGEN = { arriba: 12, abajo: 28, izquierda: 32 };
const ANCHO_BARRA = 20;
const SEPARACION = 2;
const RADIO = 4;

/** Ancho del contenedor, para dibujar el SVG a escala 1:1 y que las texturas no se deformen. */
function useAncho<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observador = new ResizeObserver(([entrada]) => setAncho(Math.floor(entrada.contentRect.width)));
    observador.observe(el);
    return () => observador.disconnect();
  }, []);
  return [ref, ancho] as const;
}

/** Máximo "redondo" del eje: 4, 5, 10, 15, 20… */
function maximoDelEje(valor: number): number {
  if (valor <= 4) return 4;
  const paso = valor <= 10 ? 2 : 5;
  return Math.ceil(valor / paso) * paso;
}

/** Barra con las esquinas de arriba redondeadas y la base recta sobre el eje. */
function barra(x: number, y: number, ancho: number, alto: number): string {
  const r = Math.min(RADIO, alto, ancho / 2);
  const base = y + alto;
  return `M${x},${base} V${y + r} Q${x},${y} ${x + r},${y} H${x + ancho - r} Q${x + ancho},${y} ${x + ancho},${y + r} V${base} Z`;
}

function resumen(mes: MesTendencia): string {
  return `${mes.largo}: ${plural(mes.leads, "lead nuevo", "leads nuevos")}, ${plural(mes.ganadas, "ganada", "ganadas")}`;
}

/** Leads nuevos y oportunidades ganadas por mes, últimos 6 meses, en barras agrupadas con textura. */
export function TarjetaTendencia({ meses, className }: Props) {
  const id = useId();
  const [contenedor, ancho] = useAncho<HTMLDivElement>();
  const [activo, setActivo] = useState<number | null>(null);

  const totalLeads = meses.reduce((s, m) => s + m.leads, 0);
  const totalGanadas = meses.reduce((s, m) => s + m.ganadas, 0);
  const maximo = maximoDelEje(Math.max(...meses.map((m) => Math.max(m.leads, m.ganadas))));
  const ultimo = meses[meses.length - 1];

  const altoPlot = ALTO - MARGEN.arriba - MARGEN.abajo;
  const anchoPlot = Math.max(0, ancho - MARGEN.izquierda);
  const banda = anchoPlot / meses.length;
  const grupo = ANCHO_BARRA * SERIES.length + SEPARACION * (SERIES.length - 1);
  const y = (valor: number) => MARGEN.arriba + altoPlot - (valor / maximo) * altoPlot;
  const marcas = [0, maximo / 2, maximo];

  return (
    <Card className={className}>
      <CardHeader
        title="Tendencia"
        value={numero(totalLeads)}
        subtitle={`leads nuevos y ${plural(totalGanadas, "ganada", "ganadas")} en los últimos 6 meses`}
      />
      <div className="flex flex-col gap-3 px-card-inset-default pb-4">
        <p aria-live="polite" className="min-h-5 text-caption text-text-muted">
          {activo === null
            ? `Pasa el cursor sobre un mes para ver sus cifras. ${ultimo.largo.split(" ")[0]} va hasta hoy.`
            : resumen(meses[activo])}
        </p>
        <div ref={contenedor} className="w-full">
          {ancho > 0 && (
            <svg
              width={ancho}
              height={ALTO}
              viewBox={`0 0 ${ancho} ${ALTO}`}
              role="img"
              aria-label={`Leads nuevos y oportunidades ganadas por mes. ${meses.map(resumen).join(". ")}.`}
              onMouseLeave={() => setActivo(null)}
            >
              <TextureDefs idPrefix={id} textures={SERIES.map((s) => s.textura)} />
              {marcas.map((marca) => (
                <g key={marca}>
                  <line
                    x1={MARGEN.izquierda}
                    x2={ancho}
                    y1={y(marca)}
                    y2={y(marca)}
                    className={marca === 0 ? "stroke-border-strong" : "stroke-border"}
                    strokeWidth={1}
                  />
                  <text
                    x={MARGEN.izquierda - 8}
                    y={y(marca)}
                    textAnchor="end"
                    dominantBaseline="middle"
                    className="fill-text-muted text-caption tabular-nums"
                  >
                    {numero(marca)}
                  </text>
                </g>
              ))}
              {meses.map((mes, i) => {
                const x0 = MARGEN.izquierda + i * banda;
                const inicio = x0 + (banda - grupo) / 2;
                return (
                  <g key={mes.clave}>
                    {activo === i && (
                      <rect
                        x={x0 + 2}
                        y={MARGEN.arriba}
                        width={Math.max(0, banda - 4)}
                        height={altoPlot}
                        rx={RADIO}
                        className="fill-surface-hover"
                      />
                    )}
                    {SERIES.map((serie, s) => {
                      const valor = mes[serie.clave];
                      if (valor === 0) return null;
                      return (
                        <path
                          key={serie.clave}
                          d={barra(inicio + s * (ANCHO_BARRA + SEPARACION), y(valor), ANCHO_BARRA, y(0) - y(valor))}
                          fill={textureFill(id, serie.textura)}
                          className="stroke-surface"
                          strokeWidth={1}
                        />
                      );
                    })}
                    <text
                      x={x0 + banda / 2}
                      y={ALTO - 8}
                      textAnchor="middle"
                      className={`text-caption ${activo === i ? "fill-text" : "fill-text-muted"}`}
                    >
                      {mes.corto}
                    </text>
                    {/* Zona de hover más grande que las barras. */}
                    <rect
                      x={x0}
                      y={0}
                      width={banda}
                      height={ALTO}
                      className="fill-transparent"
                      onMouseEnter={() => setActivo(i)}
                    >
                      <title>{resumen(mes)}</title>
                    </rect>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
        <ChartLegend
          caption="Leads nuevos y ganadas por mes"
          labelHeader="Serie"
          valueHeaders={meses.map((m) => m.corto)}
          items={SERIES.map((serie) => ({
            label: serie.nombre,
            texture: serie.textura,
            values: meses.map((m) => numero(m[serie.clave])),
          }))}
        />
      </div>
    </Card>
  );
}
