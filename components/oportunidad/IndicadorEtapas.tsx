"use client";

import { config } from "@/lib/datos";
import { diasPorEtapa, ultimaEtapaAbierta } from "@/lib/oportunidad";
import type { EtapaAbierta, Oportunidad } from "@/lib/tipos";

interface Props {
  oportunidad: Oportunidad;
  hoy: string;
  /** Sin esta función (oportunidad cerrada) el indicador es de solo lectura. */
  onCambiar?: (etapa: EtapaAbierta) => void;
}

function textoDias(dias: number | undefined, actual: boolean): string {
  if (dias === undefined) return "Sin pasar";
  if (dias === 0) return actual ? "Desde hoy" : "Menos de 1 día";
  return dias === 1 ? "1 día" : `${dias} días`;
}

/** Las seis etapas abiertas: la actual marcada y los días en cada una. Un clic cambia de etapa. */
export function IndicadorEtapas({ oportunidad, hoy, onCambiar }: Props) {
  const dias = diasPorEtapa(oportunidad, hoy);
  const abierta = oportunidad.estado === "Abierta";
  const referencia = ultimaEtapaAbierta(oportunidad);
  const indiceActual = referencia ? config.etapas.indexOf(referencia) : -1;

  return (
    <nav aria-label="Etapas de la oportunidad" className="-mx-1 overflow-x-auto px-1 pb-1">
      <ol className="grid min-w-[42rem] grid-cols-6 gap-2">
        {config.etapas.map((etapa, i) => {
          const actual = i === indiceActual;
          const estado = i < indiceActual ? "complete" : actual ? "current" : "upcoming";
          const segmento =
            estado === "current"
              ? abierta
                ? "bg-stage-stepper-segment-current"
                : "bg-text-muted"
              : estado === "complete"
                ? "bg-stage-stepper-segment-complete"
                : "bg-stage-stepper-segment-upcoming";
          const contenido = (
            <>
              <span aria-hidden className={`block h-1.5 w-full rounded-pill ${segmento}`} />
              <span
                className={`mt-2 block truncate ${actual ? "text-label-strong text-text" : "text-label text-text-muted"}`}
              >
                {etapa}
              </span>
              <span className={`block text-caption ${actual ? "text-text" : "text-text-faint"}`}>
                {textoDias(dias.get(etapa), actual && abierta)}
                {actual && !abierta && " · última etapa"}
              </span>
            </>
          );
          const descripcion = `${etapa}, ${actual ? (abierta ? "etapa actual" : "última etapa") : estado === "complete" ? "anterior" : "posterior"}, ${textoDias(dias.get(etapa), actual && abierta).toLowerCase()}`;

          return (
            <li key={etapa} aria-current={actual && abierta ? "step" : undefined}>
              {onCambiar && abierta && !actual ? (
                <button
                  type="button"
                  onClick={() => onCambiar(etapa)}
                  aria-label={`Mover a ${etapa} (${config.probabilidadPorEtapa[etapa]}%). ${descripcion}`}
                  title={`Mover a ${etapa} · ${config.probabilidadPorEtapa[etapa]}%`}
                  className="w-full cursor-pointer rounded-control p-2 text-start transition-colors hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                >
                  {contenido}
                </button>
              ) : (
                <div className="p-2" aria-label={descripcion} role="group">
                  {contenido}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
