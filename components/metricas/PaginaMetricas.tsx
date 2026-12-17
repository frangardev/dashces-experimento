"use client";

import { useMemo, useState, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { Button, Card, EmptyState, PageHeader, SegmentedControl, getLargestDrop, type SegmentedOption } from "@dashces/ui";
import { reintentarCarga, restablecerDatos, useCrm, type DatosCrm } from "@/lib/estado";
import {
  diagnostico,
  disciplina,
  embudo,
  indicadores,
  motivosPerdida,
  porFuente,
  rangos,
  tendencia,
  textoRango,
  tiempoPorEtapa,
  type Periodo,
} from "@/lib/metricas";
import { Indicadores } from "@/components/metricas/Indicadores";
import { Embudo } from "@/components/metricas/Embudo";
import { Diagnostico } from "@/components/metricas/Diagnostico";
import { PorFuente } from "@/components/metricas/PorFuente";
import { TiempoEnEtapa } from "@/components/metricas/TiempoEnEtapa";
import { MotivosPerdida } from "@/components/metricas/MotivosPerdida";
import { Tendencia } from "@/components/metricas/Tendencia";
import { Disciplina } from "@/components/metricas/Disciplina";

const PERIODOS: SegmentedOption<Periodo>[] = [
  { value: "mes", label: "Este mes" },
  { value: "3m", label: "Últimos 3 meses" },
  { value: "anio", label: "Este año" },
];

export function PaginaMetricas() {
  const { estado } = useCrm();
  const [periodo, setPeriodo] = useState<Periodo>("mes");
  const r = rangos(periodo);

  const selector = (
    <SegmentedControl
      aria-label="Periodo"
      options={PERIODOS}
      value={periodo}
      onValueChange={setPeriodo}
    />
  );
  const descripcion = `${textoRango(r.actual)} · comparado con ${textoRango(r.anterior)}`;

  if (estado.estado === "cargando") {
    return (
      <>
        <PageHeader title="Métricas" description={descripcion} actions={selector} />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-5 py-10 text-center text-body text-text-muted">
            Calculando tus métricas…
          </p>
        </Card>
      </>
    );
  }

  if (estado.estado === "error") {
    return (
      <>
        <PageHeader title="Métricas" description={descripcion} />
        <Card as="div">
          <div role="alert">
            <EmptyState
              icon={TriangleAlert}
              title="No se pudieron cargar tus datos"
              description="Los datos guardados en este navegador no se pudieron leer. Vuelve a intentarlo; si sigue fallando, restablece los datos originales (se pierden los cambios que hiciste aquí)."
              action={
                <span className="flex flex-wrap justify-center gap-2">
                  <Button variant="secondary" onClick={restablecerDatos}>
                    Restablecer datos
                  </Button>
                  <Button onClick={reintentarCarga}>Reintentar</Button>
                </span>
              }
            />
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Métricas" description={descripcion} actions={selector} />
      <ContenidoMetricas
        datos={estado.datos}
        periodo={periodo}
        onAmpliar={periodo === "3m" ? undefined : () => setPeriodo("3m")}
      />
    </>
  );
}

function ContenidoMetricas({
  datos,
  periodo,
  onAmpliar,
}: {
  datos: DatosCrm;
  periodo: Periodo;
  onAmpliar?: () => void;
}): ReactNode {
  const m = useMemo(() => {
    const r = rangos(periodo);
    const pasos = embudo(datos, r.actual);
    const caida = getLargestDrop(pasos);
    const tiempos = tiempoPorEtapa(datos, r.actual);
    const fuentes = porFuente(datos, r.actual);
    return {
      r,
      actual: indicadores(datos, r.actual),
      anterior: indicadores(datos, r.anterior),
      pasos,
      caida,
      tiempos,
      fuentes,
      mensajes: diagnostico(pasos, tiempos, fuentes, caida),
      motivos: motivosPerdida(datos, r.actual),
      tendencia: tendencia(datos),
      disciplina: disciplina(datos),
    };
  }, [datos, periodo]);

  return (
    <>
      <Indicadores actual={m.actual} anterior={m.anterior} meses={m.r.meses} referencia={m.r.referencia} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Embudo pasos={m.pasos} caida={m.caida} onAmpliar={onAmpliar} />
        <Diagnostico mensajes={m.mensajes} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <PorFuente filas={m.fuentes} />
        <TiempoEnEtapa tiempos={m.tiempos} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <MotivosPerdida filas={m.motivos} />
        <Tendencia meses={m.tendencia} />
      </div>
      <Disciplina vencidas={m.disciplina.vencidas} sinPaso={m.disciplina.sinPaso} />
    </>
  );
}
