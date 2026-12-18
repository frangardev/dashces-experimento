"use client";

import Link from "next/link";
import { Card, CardHeader, formatAmount } from "@dashces/ui";
import { ArrowRight } from "lucide-react";
import { plural } from "@/lib/hoy";

interface Props {
  tareasVencidas: number;
  sinProximoPaso: number;
  valorSinPaso: number;
  abiertas: number;
}

export function BloqueDisciplina({ tareasVencidas, sinProximoPaso, valorSinPaso, abiertas }: Props) {
  const todoAlDia = tareasVencidas === 0 && sinProximoPaso === 0;
  return (
    <Card>
      <CardHeader
        variant="title"
        title="Disciplina de seguimiento"
        meta={todoAlDia ? "Todo al día" : "Estado de hoy, no depende del periodo"}
      />
      <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
        <Dato
          valor={tareasVencidas}
          titulo={tareasVencidas === 1 ? "tarea vencida" : "tareas vencidas"}
          detalle={tareasVencidas ? "Pendientes con fecha anterior a hoy" : "No tienes tareas atrasadas"}
          href="/"
          enlace="Ver en Hoy"
          alerta={tareasVencidas > 0}
        />
        <Dato
          valor={sinProximoPaso}
          titulo={sinProximoPaso === 1 ? "oportunidad sin próximo paso" : "oportunidades sin próximo paso"}
          detalle={
            sinProximoPaso
              ? `${sinProximoPaso} de ${abiertas} abiertas sin tarea pendiente · ${formatAmount(valorSinPaso)}`
              : "Cada oportunidad abierta tiene una tarea pendiente"
          }
          href="/#sin-proximo-paso"
          enlace="Agendar en Hoy"
          alerta={sinProximoPaso > 0}
        />
      </div>
    </Card>
  );
}

function Dato({
  valor,
  titulo,
  detalle,
  href,
  enlace,
  alerta,
}: {
  valor: number;
  titulo: string;
  detalle: string;
  href: string;
  enlace: string;
  alerta: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-panel bg-surface-raised p-4">
      <p className="flex items-baseline gap-2">
        <span className={`text-headline tabular-nums ${alerta ? "text-danger" : "text-text"}`}>{valor}</span>
        <span className="text-body-strong text-text">{titulo}</span>
      </p>
      <p className="text-caption text-text-muted">{detalle}</p>
      <Link
        href={href}
        className="mt-auto inline-flex items-center gap-1 self-start text-label text-text hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
      >
        {enlace}
        <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}
