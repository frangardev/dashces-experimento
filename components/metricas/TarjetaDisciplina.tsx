"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardFooter, CardHeader } from "@dashces/ui";
import { enlaceAccion, enlaceTexto } from "@/lib/estilos";
import { numero } from "./formato";

interface Props {
  vencidas: number;
  sinProximoPaso: number;
}

/** Tareas vencidas y oportunidades sin próximo paso hoy, con enlace a Hoy para resolverlas. */
export function TarjetaDisciplina({ vencidas, sinProximoPaso }: Props) {
  const todoAlDia = vencidas === 0 && sinProximoPaso === 0;

  return (
    <Card>
      <CardHeader title="Disciplina de seguimiento" subtitle="al día de hoy" />
      <dl className="grid gap-4 px-card-inset-default pb-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <dt className="text-label text-text-muted">Tareas vencidas</dt>
          <dd className={`text-display tabular-nums ${vencidas ? "text-danger" : "text-text"}`}>{numero(vencidas)}</dd>
          <dd className="text-caption text-text-muted">
            <Link href="/" className={enlaceTexto}>
              Ver tareas en Hoy
            </Link>
          </dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="text-label text-text-muted">Oportunidades sin próximo paso</dt>
          <dd className="text-display tabular-nums text-text">{numero(sinProximoPaso)}</dd>
          <dd className="text-caption text-text-muted">
            <Link href="/#sin-proximo-paso" className={enlaceTexto}>
              Agendar próximos pasos en Hoy
            </Link>
          </dd>
        </div>
      </dl>
      <CardFooter>
        <span>
          {todoAlDia
            ? "Todo al día: sin tareas vencidas y cada oportunidad tiene un próximo paso."
            : "Cada oportunidad abierta debería tener una tarea pendiente."}
        </span>
        <Link href="/" className={enlaceAccion}>
          Ir a Hoy
          <ArrowRight aria-hidden="true" className="size-icon" strokeWidth={1.5} />
        </Link>
      </CardFooter>
    </Card>
  );
}
