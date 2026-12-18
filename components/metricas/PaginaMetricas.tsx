"use client";

import { useMemo, useState } from "react";
import { ChartColumn } from "lucide-react";
import { Button, Card, EmptyState, PageHeader, SegmentedControl } from "@dashces/ui";
import { HOY } from "@/lib/crm";
import { reintentarCarga, restablecerDatos, useCRM, type DatosCRM } from "@/lib/estado";
import { plural } from "@/lib/formato";
import {
  MINIMO_PARA_TASA,
  PERIODOS,
  diagnostico,
  disciplina,
  embudo,
  indicadores,
  motivosDePerdida,
  porFuente,
  rangoCorto,
  rangosDe,
  tendencia,
  tiempoPorEtapa,
  type Periodo,
} from "@/lib/metricas";
import { Indicadores } from "./Indicadores";
import { TarjetaDiagnostico } from "./TarjetaDiagnostico";
import { TarjetaDisciplina } from "./TarjetaDisciplina";
import { TarjetaEmbudo } from "./TarjetaEmbudo";
import { TarjetaFuentes } from "./TarjetaFuentes";
import { TarjetaMotivos } from "./TarjetaMotivos";
import { TarjetaTendencia } from "./TarjetaTendencia";
import { TarjetaTiempos } from "./TarjetaTiempos";

const TITULO = "Métricas";
const NOMBRE_PERIODO: Record<Periodo, string> = {
  mes: "Este mes",
  trimestre: "Últimos 3 meses",
  ano: "Este año",
};

export function PaginaMetricas() {
  const crm = useCRM();
  // Por defecto, 3 meses: un mes suele tener muy pocas oportunidades cerradas para calcular tasas.
  const [periodo, setPeriodo] = useState<Periodo>("trimestre");
  const { actual } = rangosDe(periodo, HOY);
  const descripcion = `${NOMBRE_PERIODO[periodo]} · ${rangoCorto(actual, HOY)} · comparado con el mismo tramo del periodo anterior`;

  const control = (
    <SegmentedControl<Periodo>
      aria-label="Periodo"
      options={PERIODOS}
      value={periodo}
      onValueChange={setPeriodo}
    />
  );

  if (crm.estado === "cargando") {
    return (
      <>
        <PageHeader title={TITULO} description={descripcion} actions={control} />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-card-inset-default py-10 text-label text-text-muted">
            Calculando las métricas del periodo…
          </p>
        </Card>
      </>
    );
  }

  if (crm.estado === "error") {
    return (
      <>
        <PageHeader title={TITULO} description={descripcion} actions={control} />
        <Card as="div" role="alert">
          <div className="flex flex-col items-start gap-4 px-card-inset-default py-10">
            <div className="flex flex-col gap-1">
              <h2 className="text-body-strong text-text">No se pudieron calcular las métricas</h2>
              <p className="text-label text-text-muted">
                {crm.mensaje} Intenta de nuevo o restablece los datos de ejemplo; los cambios guardados en este
                navegador se perderán.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={reintentarCarga}>Reintentar</Button>
              <Button variant="secondary" onClick={restablecerDatos}>
                Restablecer datos
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title={TITULO} description={descripcion} actions={control} />
      <Contenido datos={crm.datos} periodo={periodo} onPeriodo={setPeriodo} />
    </>
  );
}

interface ContenidoProps {
  datos: DatosCRM;
  periodo: Periodo;
  onPeriodo: (periodo: Periodo) => void;
}

function Contenido({ datos, periodo, onPeriodo }: ContenidoProps) {
  const m = useMemo(() => {
    const { actual, anterior } = rangosDe(periodo, HOY);
    const pasos = embudo(datos, actual);
    const tiempos = tiempoPorEtapa(datos, actual, HOY);
    const fuentes = porFuente(datos, actual);
    return {
      referencia: rangoCorto(anterior, HOY),
      actual: indicadores(datos, actual, HOY),
      anterior: indicadores(datos, anterior, HOY),
      pasos,
      tiempos,
      fuentes,
      mensajes: diagnostico(pasos, tiempos, fuentes),
      motivos: motivosDePerdida(datos, actual),
      meses: tendencia(datos, HOY),
      seguimiento: disciplina(datos, HOY),
    };
  }, [datos, periodo]);

  const otroPeriodo: Periodo | null = periodo === "trimestre" ? null : "trimestre";
  const sinActividad =
    m.actual.empresasIdentificadas === 0 && m.actual.leads === 0 && m.actual.ganadas + m.actual.perdidas === 0;

  if (sinActividad) {
    return (
      <>
        <Card>
          <EmptyState
            icon={ChartColumn}
            title="Sin movimiento en este periodo"
            description={`No hay empresas identificadas, oportunidades creadas ni cerradas en este periodo. Para calcular tasas hacen falta al menos ${MINIMO_PARA_TASA} oportunidades cerradas.`}
            action={
              otroPeriodo && (
                <Button variant="secondary" onClick={() => onPeriodo(otroPeriodo)}>
                  Ver últimos 3 meses
                </Button>
              )
            }
          />
        </Card>
        <TarjetaDisciplina {...m.seguimiento} />
      </>
    );
  }

  return (
    <>
      <AvisoDatosInsuficientes
        cerradas={m.actual.cierre.base}
        contactadas={m.actual.respuesta.base}
        onVerOtroPeriodo={otroPeriodo ? () => onPeriodo(otroPeriodo) : undefined}
      />
      <Indicadores actual={m.actual} anterior={m.anterior} referencia={m.referencia} periodo={periodo} />
      <div className="grid gap-4 lg:grid-cols-3">
        <TarjetaEmbudo
          pasos={m.pasos}
          className="lg:col-span-2"
          onVerOtroPeriodo={otroPeriodo ? () => onPeriodo(otroPeriodo) : undefined}
        />
        <TarjetaDiagnostico mensajes={m.mensajes} />
        <TarjetaFuentes filas={m.fuentes} className="lg:col-span-2" />
        <TarjetaTiempos tiempos={m.tiempos} />
        <TarjetaMotivos filas={m.motivos} />
        <TarjetaTendencia meses={m.meses} className="lg:col-span-2" />
      </div>
      <TarjetaDisciplina {...m.seguimiento} />
    </>
  );
}

interface AvisoProps {
  cerradas: number;
  contactadas: number;
  onVerOtroPeriodo?: () => void;
}

/** Explica qué tasas no se pueden calcular todavía y cuántas oportunidades faltan. */
function AvisoDatosInsuficientes({ cerradas, contactadas, onVerOtroPeriodo }: AvisoProps) {
  const faltanCerradas = Math.max(0, MINIMO_PARA_TASA - cerradas);
  const faltanContactadas = Math.max(0, MINIMO_PARA_TASA - contactadas);
  if (!faltanCerradas && !faltanContactadas) return null;

  const partes = [
    faltanCerradas
      ? `la tasa de cierre necesita ${plural(faltanCerradas, "oportunidad cerrada más", "oportunidades cerradas más")} (hay ${cerradas})`
      : null,
    faltanContactadas
      ? `la tasa de respuesta necesita ${plural(faltanContactadas, "oportunidad contactada más", "oportunidades contactadas más")} (hay ${contactadas})`
      : null,
  ].filter(Boolean);

  return (
    <Card as="div" role="status">
      <div className="flex flex-wrap items-center justify-between gap-4 px-card-inset-default py-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-body-strong text-text">Datos insuficientes para algunas tasas</h2>
          <p className="text-label text-text-muted">
            Cada tasa se calcula con al menos {MINIMO_PARA_TASA} oportunidades: {partes.join("; ")}.
            {onVerOtroPeriodo ? " Un periodo más largo reúne más casos." : ""}
          </p>
        </div>
        {onVerOtroPeriodo && (
          <Button variant="secondary" size="sm" onClick={onVerOtroPeriodo}>
            Ver últimos 3 meses
          </Button>
        )}
      </div>
    </Card>
  );
}
