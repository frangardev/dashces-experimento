"use client";

import Link from "next/link";
import { Filter } from "lucide-react";
import { Button, Card, CardFooter, CardHeader, EmptyState, FunnelChart } from "@dashces/ui";
import { enlaceTexto } from "@/lib/estilos";
import { MINIMO_PARA_TASA, mayorCaida, type PasoEmbudo } from "@/lib/metricas";
import { numero, porcentaje } from "./formato";

interface Props {
  pasos: PasoEmbudo[];
  className?: string;
  onVerOtroPeriodo?: () => void;
}

/** Embudo de las empresas identificadas en el periodo, con la mayor caída destacada. */
export function TarjetaEmbudo({ pasos, className, onVerOtroPeriodo }: Props) {
  const inicio = pasos[0].value;
  const final = pasos[pasos.length - 1].value;
  const caida = mayorCaida(pasos);

  if (inicio < MINIMO_PARA_TASA) {
    return (
      <Card className={className}>
        <CardHeader title="Embudo completo" />
        <EmptyState
          icon={Filter}
          title="Pocas empresas identificadas en este periodo"
          description={`Hay ${numero(inicio)}; el embudo necesita al menos ${MINIMO_PARA_TASA} para calcular qué porcentaje pasa de un paso al siguiente.`}
          action={
            onVerOtroPeriodo && (
              <Button variant="secondary" onClick={onVerOtroPeriodo}>
                Ver últimos 3 meses
              </Button>
            )
          }
        />
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader
        title="Embudo completo"
        value={porcentaje(final / inicio)}
        subtitle={`de las empresas identificadas en el periodo terminan en venta · ${numero(final)} de ${numero(inicio)}`}
        actions={<span className="text-caption text-text-muted">% = pasan desde el paso anterior</span>}
      />
      <FunnelChart
        label="Embudo de ventas del periodo"
        stages={pasos.map(({ label, value }) => ({ label, value }))}
        highlight={caida ?? "none"}
        highlightLabel="mayor caída"
      />
      <nav aria-label="Abrir un paso del embudo" className="px-card-inset-default pb-4">
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-caption text-text-muted">
          {pasos.map((paso) => (
            <li key={paso.label}>
              <Link href={paso.href} className={enlaceTexto}>
                {paso.label} · {numero(paso.value)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <CardFooter>
        <span>
          {caida === null ? (
            "Aún no hay suficientes casos en ningún paso para señalar una caída."
          ) : (
            <>
              La mayor caída está en <strong className="text-text">{pasos[caida].label}</strong>: de{" "}
              {numero(pasos[caida - 1].value)} en {pasos[caida - 1].label} pasan {numero(pasos[caida].value)} (
              {porcentaje(pasos[caida].value / pasos[caida - 1].value)}).
            </>
          )}
        </span>
      </CardFooter>
    </Card>
  );
}
