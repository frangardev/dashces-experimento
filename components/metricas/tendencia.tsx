"use client";

import { useState } from "react";
import type { MesTendencia } from "@/lib/metricas";

// Colores de serie categóricos (slots 1 y 2 de la paleta validada).
const SERIES = [
  { clave: "leads", etiqueta: "Leads nuevos", color: "#257de0" },
  { clave: "ganadas", etiqueta: "Oportunidades ganadas", color: "#f47230" },
] as const;

const fmtMes = new Intl.DateTimeFormat("es-MX", { month: "short", timeZone: "UTC" });
const fmtMesLargo = new Intl.DateTimeFormat("es-MX", { month: "long", year: "numeric", timeZone: "UTC" });

function etiquetaMes(mes: string, i: number): string {
  const d = new Date(`${mes}-01T00:00:00Z`);
  const corto = fmtMes.format(d).replace(".", "");
  // Año solo en el primer mes y en enero, para no repetirlo.
  return i === 0 || mes.endsWith("-01") ? `${corto} ${mes.slice(2, 4)}` : corto;
}

function mesLargo(mes: string): string {
  const s = fmtMesLargo.format(new Date(`${mes}-01T00:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Tope del eje: múltiplo "redondo" mayor o igual al máximo. */
function topeEje(max: number): number {
  if (max <= 4) return 4;
  const paso = max <= 10 ? 2 : max <= 20 ? 5 : 10;
  return Math.ceil(max / paso) * paso;
}

export function Tendencia({ meses }: { meses: MesTendencia[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const [verTabla, setVerTabla] = useState(false);
  const tope = topeEje(Math.max(...meses.map((m) => Math.max(m.leads, m.ganadas))));
  const marcas = [0, tope / 2, tope];

  return (
    <section aria-labelledby="titulo-tendencia" className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-5 py-3">
        <div>
          <h2 id="titulo-tendencia" className="text-base font-semibold text-slate-900">
            Tendencia
          </h2>
          <p className="text-xs text-slate-500">Leads nuevos y oportunidades ganadas por mes, últimos 6 meses.</p>
        </div>
        <button type="button" className="boton-texto" aria-pressed={verTabla} onClick={() => setVerTabla((v) => !v)}>
          {verTabla ? "Ver gráfica" : "Ver tabla"}
        </button>
      </div>

      <div className="px-5 py-4">
        <ul className="mb-3 flex flex-wrap gap-4 text-xs text-slate-600">
          {SERIES.map((s) => (
            <li key={s.clave} className="flex items-center gap-1.5">
              <span aria-hidden className="size-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
              {s.etiqueta}
            </li>
          ))}
        </ul>

        {verTabla ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-2 font-medium">Mes</th>
                {SERIES.map((s) => (
                  <th key={s.clave} className="py-2 text-right font-medium">
                    {s.etiqueta}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {meses.map((m) => (
                <tr key={m.mes}>
                  <td className="py-1.5 text-slate-800">{mesLargo(m.mes)}</td>
                  <td className="py-1.5 text-right tabular-nums">{m.leads}</td>
                  <td className="py-1.5 text-right tabular-nums">{m.ganadas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="grid grid-cols-[2rem_1fr] gap-2">
            {/* Eje y */}
            <div className="relative h-44 text-right text-[11px] tabular-nums text-slate-500" aria-hidden>
              {marcas.map((v) => (
                <span key={v} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(v / tope) * 100}%` }}>
                  {v}
                </span>
              ))}
            </div>
            <div>
              <div className="relative h-44" role="img" aria-label={resumenAccesible(meses)}>
                {marcas.map((v) => (
                  <div
                    key={v}
                    aria-hidden
                    className={`absolute inset-x-0 border-t ${v === 0 ? "border-slate-300" : "border-slate-100"}`}
                    style={{ bottom: `${(v / tope) * 100}%` }}
                  />
                ))}
                <div className="absolute inset-0 grid grid-cols-6">
                  {meses.map((m, i) => (
                    <div
                      key={m.mes}
                      className={`relative flex items-end justify-center gap-0.5 ${activo === i ? "bg-slate-50" : ""}`}
                      onMouseEnter={() => setActivo(i)}
                      onMouseLeave={() => setActivo(null)}
                    >
                      {SERIES.map((s) => (
                        <div
                          key={s.clave}
                          className="w-[28%] max-w-6 rounded-t"
                          style={{ height: `${(m[s.clave] / tope) * 100}%`, backgroundColor: s.color }}
                        />
                      ))}
                      {activo === i && (
                        <div
                          role="tooltip"
                          className="pointer-events-none absolute bottom-full z-10 mb-1 w-max rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"
                        >
                          <p className="mb-1 font-semibold text-slate-900">{mesLargo(m.mes)}</p>
                          {SERIES.map((s) => (
                            <p key={s.clave} className="flex items-center gap-1.5 text-slate-700">
                              <span aria-hidden className="size-2 rounded-sm" style={{ backgroundColor: s.color }} />
                              {s.etiqueta}: <span className="font-medium tabular-nums text-slate-900">{m[s.clave]}</span>
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-1 grid grid-cols-6 text-center text-[11px] text-slate-500" aria-hidden>
                {meses.map((m, i) => (
                  <span key={m.mes}>{etiquetaMes(m.mes, i)}</span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function resumenAccesible(meses: MesTendencia[]): string {
  return meses.map((m) => `${mesLargo(m.mes)}: ${m.leads} leads, ${m.ganadas} ganadas`).join("; ");
}
