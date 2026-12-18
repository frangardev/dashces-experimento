"use client";

import Link from "next/link";
import { Card, CardFooter, CardHeader, EmptyState, FunnelChart } from "@dashces/ui";
import { ArrowUpRight, Filter } from "lucide-react";
import { numero, porcentaje } from "@/components/metricas/formato";
import type { Embudo, PasoEmbudo } from "@/lib/metricas";
import { HREF_EMPRESAS_CON_CONTACTO, hrefPipeline } from "@/lib/rutas";

const ETIQUETA_CORTA: Record<PasoEmbudo, string> = {
  "Empresas identificadas": "Identificadas",
  "Con contacto": "Con contacto",
  Contactado: "Contactado",
  Conversación: "Conversación",
  Diagnóstico: "Diagnóstico",
  "Propuesta enviada": "Propuesta",
  Ganada: "Ganada",
};

export function hrefPaso(paso: PasoEmbudo): string {
  if (paso === "Empresas identificadas") return "/empresas";
  if (paso === "Con contacto") return HREF_EMPRESAS_CON_CONTACTO;
  return hrefPipeline({ etapa: paso });
}

export function BloqueEmbudo({ embudo }: { embudo: Embudo }) {
  const { filas, mayorCaida } = embudo;
  const inicio = filas[0].cantidad;
  const ganadas = filas[filas.length - 1].cantidad;

  if (inicio === 0) {
    return (
      <Card className="h-full">
        <CardHeader title="Embudo completo" />
        <EmptyState
          icon={Filter}
          title="Sin movimiento en el periodo"
          description="Ninguna empresa se identificó, avanzó de etapa ni se cerró en este periodo. Prueba con un periodo más largo."
        />
      </Card>
    );
  }

  const caida = mayorCaida !== null ? { desde: filas[mayorCaida], hacia: filas[mayorCaida + 1] } : null;

  return (
    <Card className="h-full">
      <CardHeader
        title="Embudo completo"
        value={porcentaje(ganadas / inicio)}
        subtitle={`de las empresas con movimiento en el periodo llegaron a Ganada · ${ganadas} de ${numero(inicio)}`}
      />
      <FunnelChart
        label="Embudo completo: empresas por paso"
        stages={filas.map((f) => ({ label: ETIQUETA_CORTA[f.paso], value: f.cantidad }))}
        highlight={mayorCaida !== null ? mayorCaida + 1 : "none"}
        highlightLabel="mayor caída"
        tableHeaders={{ stage: "Paso", value: "Empresas", rate: "Pasan desde el paso anterior" }}
      />

      <nav aria-label="Abrir un paso del embudo" className="px-5 pb-2">
        <ul className="flex flex-wrap gap-2">
          {filas.map((f, i) => {
            const destacada = mayorCaida !== null && i === mayorCaida + 1;
            return (
              <li key={f.paso}>
                <Link
                  href={hrefPaso(f.paso)}
                  className={`inline-flex items-center gap-1 rounded-pill border px-3 py-1 text-caption hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-focus-ring ${
                    destacada ? "border-accent-border text-text" : "border-border text-text-muted"
                  }`}
                >
                  {f.paso}
                  <span className="tabular-nums text-text">{numero(f.cantidad)}</span>
                  <ArrowUpRight aria-hidden="true" className="size-3.5" />
                  {destacada && <span className="sr-only"> (mayor caída)</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {caida && (
        <CardFooter>
          <span>
            La mayor caída: de <strong className="text-text">{caida.desde.paso}</strong> a{" "}
            <strong className="text-text">{caida.hacia.paso}</strong> pasa{" "}
            <strong className="text-text">{porcentaje(caida.desde.pasaAlSiguiente!)}</strong> ({caida.hacia.cantidad} de{" "}
            {caida.desde.cantidad}).
          </span>
        </CardFooter>
      )}
    </Card>
  );
}
