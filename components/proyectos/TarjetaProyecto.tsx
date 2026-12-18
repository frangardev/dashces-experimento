"use client";

import Link from "next/link";
import { ProgressBar, formatAmount } from "@dashces/ui";
import { ArrowUpRight, CalendarDays, UserRound } from "lucide-react";
import { AlertaEntrega } from "@/components/proyectos/AlertaEntrega";
import { MenuTarjeta, type OpcionMenu } from "@/components/pipeline/MenuTarjeta";
import { diaMes } from "@/lib/fechas";
import type { FilaProyecto } from "@/lib/proyectos";
import { hrefOportunidad } from "@/lib/rutas";

interface Props {
  fila: FilaProyecto;
  opciones: OpcionMenu[];
  /** Id del texto con las instrucciones para mover con el teclado. */
  ayudaId?: string;
}

export function TarjetaProyecto({ fila: f, opciones, ayudaId }: Props) {
  const p = f.proyecto;

  return (
    <article
      tabIndex={0}
      aria-label={`${p.nombre}, ${f.nombreCliente}`}
      aria-describedby={ayudaId}
      className="relative flex flex-col gap-deal-card-gap rounded-deal-card-radius bg-deal-card-background p-deal-card-padding outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
    >
      <div className="flex items-start gap-1">
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-deal-card-title-typography text-deal-card-title-text">{p.nombre}</h3>
          <p className="truncate text-deal-card-company-typography text-deal-card-company-text">{f.nombreCliente}</p>
        </div>
        <div className="-me-1 -mt-1 shrink-0">
          <MenuTarjeta label={`Acciones de ${p.nombre}`} opciones={opciones} />
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <span className="text-deal-card-amount-typography text-deal-card-amount-text tabular-nums">
          {formatAmount(p.valor)}
        </span>
        <span className="flex items-center gap-1 text-deal-card-due-typography text-deal-card-due-text tabular-nums">
          <CalendarDays aria-hidden className="size-3.5" />
          <span className="sr-only">Entrega: </span>
          {diaMes(p.fechaEntrega)}
        </span>
      </div>

      <ProgressBar label={`Avance de ${p.nombre}`} value={p.avance} valueText={`${p.avance}%`} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-deal-card-due-typography text-deal-card-due-text">
          <UserRound aria-hidden className="size-3.5" />
          <span className="sr-only">Responsable: </span>
          {p.responsable}
        </span>
        {p.oportunidadId && (
          <Link
            href={hrefOportunidad(p.oportunidadId)}
            aria-label={`Abrir la oportunidad de origen de ${p.nombre}`}
            className="flex items-center gap-0.5 text-label-sm text-text-muted hover:text-text hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
          >
            Oportunidad
            <ArrowUpRight aria-hidden className="size-3.5" />
          </Link>
        )}
      </div>

      <AlertaEntrega fila={f} />
    </article>
  );
}
