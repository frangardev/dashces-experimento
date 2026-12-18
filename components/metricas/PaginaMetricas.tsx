"use client";

import { useMemo, useState } from "react";
import { Button, Card, EmptyState, PageHeader, SegmentedControl } from "@dashces/ui";
import { ChartColumn, CloudOff, RotateCcw } from "lucide-react";
import { BloqueDiagnostico } from "@/components/metricas/BloqueDiagnostico";
import { BloqueDisciplina } from "@/components/metricas/BloqueDisciplina";
import { BloqueEmbudo } from "@/components/metricas/BloqueEmbudo";
import { BloqueFuentes } from "@/components/metricas/BloqueFuentes";
import { BloqueMotivos } from "@/components/metricas/BloqueMotivos";
import { BloqueTendencia } from "@/components/metricas/BloqueTendencia";
import { BloqueTiempos } from "@/components/metricas/BloqueTiempos";
import { Indicadores } from "@/components/metricas/Indicadores";
import { plural } from "@/lib/hoy";
import {
  MIN_CERRADAS,
  MIN_CONTACTADAS,
  PERIODOS,
  diagnostico,
  disciplina,
  embudo,
  indicadores,
  motivosPerdida,
  porFuente,
  rangoCorto,
  rangosDe,
  tendencia,
  tiempoEnEtapas,
  type Periodo,
} from "@/lib/metricas";
import { useCrm } from "@/lib/store";

const DESCRIPCION = "La salud comercial del periodo y la etapa donde más oportunidades se pierden.";

export function PaginaMetricas() {
  const { carga, error, datos, hoy, reintentar, restablecer } = useCrm();
  const [periodo, setPeriodo] = useState<Periodo>("mes");

  const rangos = useMemo(() => rangosDe(periodo, hoy), [periodo, hoy]);
  const m = useMemo(() => {
    const actual = indicadores(datos, rangos.actual, rangos.mesesMeta, hoy);
    const anterior = indicadores(datos, rangos.anterior, rangos.mesesMeta, hoy);
    const emb = embudo(datos, rangos.actual);
    const tiempos = tiempoEnEtapas(datos, rangos.actual, hoy);
    const fuentes = porFuente(datos, rangos.actual);
    return {
      actual,
      anterior,
      embudo: emb,
      tiempos,
      fuentes,
      mensajes: diagnostico(emb, tiempos, fuentes),
      motivos: motivosPerdida(datos, rangos.actual),
      tendencia: tendencia(datos, hoy),
      disciplina: disciplina(datos, hoy),
    };
  }, [datos, rangos, hoy]);

  const selector = (
    <SegmentedControl<Periodo>
      aria-label="Periodo"
      options={PERIODOS}
      value={periodo}
      onValueChange={setPeriodo}
    />
  );

  if (carga === "error") {
    return (
      <>
        <PageHeader title="Métricas" description={DESCRIPCION} />
        <Card>
          <EmptyState
            icon={CloudOff}
            title="No se pudieron calcular tus métricas"
            description={`${error ?? "Ocurrió un error al leer los datos."} Intenta de nuevo; si sigue fallando, restablece los datos de ejemplo (perderás los cambios hechos en este navegador).`}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon={RotateCcw} onClick={reintentar}>
                  Reintentar
                </Button>
                <Button variant="secondary" onClick={restablecer}>
                  Restablecer datos
                </Button>
              </div>
            }
          />
        </Card>
      </>
    );
  }

  if (carga === "cargando") {
    return (
      <>
        <PageHeader title="Métricas" description={DESCRIPCION} actions={selector} />
        <Esqueleto />
      </>
    );
  }

  const { actual } = m;
  const etiquetaPeriodo = `${rangoCorto(rangos.actual, hoy)} · ${rangos.nombre}`;
  const sinNada =
    actual.empresasIdentificadas === 0 && actual.leads === 0 && actual.cerradas === 0 && m.embudo.filas[0].cantidad === 0;
  const faltanCerradas = Math.max(0, MIN_CERRADAS - actual.cerradas);
  const faltanContactadas = Math.max(0, MIN_CONTACTADAS - actual.contactadas);
  const periodoMayor = periodo === "mes" ? "trimestre" : periodo === "anio" ? "trimestre" : null;

  return (
    <>
      <PageHeader
        title="Métricas"
        description={
          <>
            <span className="text-text">{etiquetaPeriodo}</span> · comparado {rangos.referencia}
          </>
        }
        actions={selector}
      />

      {sinNada ? (
        <Card>
          <EmptyState
            icon={ChartColumn}
            title="Sin datos en este periodo"
            description={`No hay empresas identificadas, oportunidades nuevas ni cierres ${rangos.nombre}. Para calcular tasas hacen falta al menos ${MIN_CERRADAS} oportunidades cerradas y ${MIN_CONTACTADAS} contactadas.`}
            action={
              periodoMayor && (
                <Button variant="secondary" onClick={() => setPeriodo(periodoMayor)}>
                  Ver últimos 3 meses
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <>
          {(faltanCerradas > 0 || faltanContactadas > 0) && (
            <Card as="div" role="status">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <p className="text-body text-text-muted">
                  <strong className="text-text">Pocos datos para calcular tasas.</strong>{" "}
                  {[
                    faltanCerradas > 0 &&
                      `La tasa de cierre necesita ${MIN_CERRADAS} oportunidades cerradas: hay ${actual.cerradas}, faltan ${faltanCerradas}.`,
                    faltanContactadas > 0 &&
                      `La tasa de respuesta necesita ${MIN_CONTACTADAS} oportunidades contactadas: hay ${actual.contactadas}, faltan ${faltanContactadas}.`,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                </p>
                {periodoMayor && (
                  <Button variant="secondary" size="sm" onClick={() => setPeriodo(periodoMayor)}>
                    Ver últimos 3 meses
                  </Button>
                )}
              </div>
            </Card>
          )}

          <Indicadores actual={actual} anterior={m.anterior} referencia={rangos.referencia} />

          <div className="grid items-stretch gap-4 xl:grid-cols-3">
            <div className="min-w-0 xl:col-span-2">
              <BloqueEmbudo embudo={m.embudo} />
            </div>
            <div className="min-w-0">
              <BloqueDiagnostico mensajes={m.mensajes} />
            </div>
          </div>

          <div className="grid items-stretch gap-4 xl:grid-cols-2">
            <div className="min-w-0">
              <BloqueFuentes filas={m.fuentes} />
            </div>
            <div className="min-w-0">
              <BloqueTiempos tiempos={m.tiempos} />
            </div>
          </div>

          <div className="grid items-stretch gap-4 xl:grid-cols-2">
            <div className="min-w-0">
              <BloqueMotivos filas={m.motivos} />
            </div>
            <div className="min-w-0">
              <BloqueTendencia meses={m.tendencia} />
            </div>
          </div>
        </>
      )}

      <BloqueDisciplina {...m.disciplina} />
      <p className="sr-only" aria-live="polite">
        {`Mostrando ${etiquetaPeriodo}: ${plural(actual.leads, "lead nuevo", "leads nuevos")}.`}
      </p>
    </>
  );
}

function Barra({ className = "" }: { className?: string }) {
  return <div className={`h-3 animate-pulse rounded-pill bg-surface-sunken ${className}`} />;
}

function Esqueleto() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <p role="status" className="sr-only">
        Calculando tus métricas…
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <Card key={i} as="div">
            <div className="flex flex-col gap-4 p-4">
              <Barra className="w-24" />
              <div className="h-9 w-28 animate-pulse rounded-control bg-surface-sunken" />
              <Barra className="w-2/3" />
            </div>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3" aria-hidden="true">
        <Card as="div" className="xl:col-span-2">
          <div className="flex flex-col gap-4 p-4">
            <Barra className="w-32" />
            <div className="h-48 animate-pulse rounded-panel bg-surface-sunken" />
          </div>
        </Card>
        <Card as="div">
          <div className="flex flex-col gap-4 p-4">
            <Barra className="w-28" />
            <Barra />
            <Barra />
            <Barra className="w-3/4" />
          </div>
        </Card>
      </div>
    </div>
  );
}
