"use client";

import { Filter } from "lucide-react";
import { Button, Card, CardFooter, CardHeader, EmptyState, FunnelChart } from "@dashces/ui";
import { MIN_MUESTRA, type PasoEmbudo } from "@/lib/metricas";
import { plural } from "@/lib/formato";
import { Enlace, EnlaceAccion } from "@/components/Enlace";
import { porcentaje } from "@/components/metricas/Indicadores";

interface Props {
  pasos: PasoEmbudo[];
  /** Índice del paso con la mayor caída (getLargestDrop). */
  caida: number | null;
  /** Ofrece cambiar a un periodo más largo cuando no alcanzan los datos. */
  onAmpliar?: () => void;
}

export function Embudo({ pasos, caida, onAmpliar }: Props) {
  const inicio = pasos[0].value;
  const ganadas = pasos[pasos.length - 1].value;

  if (inicio < MIN_MUESTRA) {
    return (
      <Card className="lg:col-span-2">
        <CardHeader title="Embudo completo" />
        <EmptyState
          icon={Filter}
          title="Sin datos suficientes para el embudo"
          description={`En este periodo se ${inicio === 1 ? "identificó" : "identificaron"} ${plural(inicio, "empresa")}. El embudo necesita al menos ${MIN_MUESTRA} para calcular qué porcentaje pasa de un paso al siguiente; faltan ${MIN_MUESTRA - inicio}.`}
          action={
            onAmpliar && (
              <Button variant="secondary" onClick={onAmpliar}>
                Ver últimos 3 meses
              </Button>
            )
          }
        />
      </Card>
    );
  }

  const antes = caida !== null && caida > 0 ? pasos[caida - 1] : null;
  const despues = caida !== null ? pasos[caida] : null;

  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="Embudo completo"
        value={porcentaje(ganadas / inicio)}
        subtitle={`de las empresas identificadas en el periodo terminan en venta · ${ganadas} de ${inicio}`}
        actions={<span className="text-caption text-text-muted">% = pasan desde el paso anterior</span>}
      />
      <FunnelChart label="Embudo de ventas por paso" stages={pasos.map(({ label, value }) => ({ label, value }))} />
      <nav aria-label="Abrir un paso del embudo" className="px-5 pb-4">
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-caption text-text-muted">
          {pasos.map((p) => (
            <li key={p.label}>
              <Enlace href={p.href} className="text-caption" aria-label={`Ver ${p.label} (${p.value})`}>
                {p.label}
              </Enlace>{" "}
              <span className="tabular-nums">{p.value}</span>
            </li>
          ))}
        </ul>
      </nav>
      {antes && despues && (
        <CardFooter>
          <p>
            La mayor caída está en <strong className="text-text">{antes.label}</strong>: solo{" "}
            {despues.value} de {antes.value} avanzan a {despues.label} (
            {porcentaje(antes.value > 0 ? despues.value / antes.value : 0)}).
          </p>
          <EnlaceAccion href={antes.href}>Ver {antes.label}</EnlaceAccion>
        </CardFooter>
      )}
    </Card>
  );
}
