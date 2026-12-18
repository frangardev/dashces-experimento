"use client";

import { formatAmount } from "@dashces/ui";
import { CalendarClock, CircleAlert, Hourglass } from "lucide-react";
import { MenuTarjeta, type OpcionMenu } from "@/components/pipeline/MenuTarjeta";
import { diasTexto, vencimientoRelativo } from "@/lib/fechas";
import type { TarjetaPipeline } from "@/lib/pipeline";

interface Props {
  tarjeta: TarjetaPipeline;
  hoy: string;
  opciones: OpcionMenu[];
  onAbrir: () => void;
  /** Id del texto con las instrucciones para mover con el teclado. */
  ayudaId?: string;
}

const enfoque =
  "outline-none after:absolute after:inset-0 after:rounded-deal-card-radius focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-focus-ring";

export function TarjetaOportunidad({ tarjeta: t, hoy, opciones, onAbrir, ayudaId }: Props) {
  const o = t.oportunidad;
  const paso = t.proximoPaso;
  const vencido = paso ? paso.vencimiento < hoy : false;
  const cuando = paso ? vencimientoRelativo(paso.vencimiento, hoy, paso.hora) : "";

  return (
    <article className="relative flex flex-col gap-deal-card-gap rounded-deal-card-radius bg-deal-card-background p-deal-card-padding">
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          {/* El botón del título cubre toda la tarjeta: un clic en cualquier parte abre el detalle. */}
          <button
            type="button"
            onClick={onAbrir}
            aria-describedby={ayudaId}
            className={`block max-w-full cursor-pointer truncate text-start text-deal-card-title-typography text-deal-card-title-text ${enfoque}`}
          >
            {t.nombreEmpresa}
          </button>
          <p className="truncate text-deal-card-company-typography text-deal-card-company-text">{o.servicio}</p>
        </div>
        <div className="relative z-10 -me-1 -mt-1 shrink-0">
          <MenuTarjeta label={`Acciones de ${t.nombreEmpresa}`} opciones={opciones} />
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="text-deal-card-amount-typography text-deal-card-amount-text tabular-nums">
          {formatAmount(o.valor)}
        </span>
        <span className="flex items-center gap-1 text-deal-card-due-typography text-deal-card-due-text tabular-nums" title="Días en esta etapa">
          <Hourglass aria-hidden className="size-3.5" />
          <span className="sr-only">En la etapa desde hace </span>
          {t.diasEnEtapa === 0 ? "Entró hoy" : diasTexto(t.diasEnEtapa)}
        </span>
      </div>

      {paso ? (
        <p className="flex items-start gap-1.5 text-deal-card-due-typography text-deal-card-due-text">
          <CalendarClock aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span className="min-w-0">
            <span className="sr-only">Próximo paso: </span>
            <span className="line-clamp-2">{t.proximoPasoTitulo}</span>
            <span className={vencido ? "text-deal-card-due-overdue-text" : "text-text"}>
              {vencido ? `Vencido: ${cuando}` : cuando}
            </span>
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-1.5 text-deal-card-due-typography text-deal-card-due-overdue-text">
          <CircleAlert aria-hidden className="size-3.5 shrink-0" />
          Sin próximo paso
        </p>
      )}

      {t.estancada && (
        <p className="self-start rounded-pill border border-border-strong px-2 py-0.5 text-label-sm-strong text-text">
          Estancada · {diasTexto(t.diasSinActividad)} sin actividad
        </p>
      )}
    </article>
  );
}
