"use client";

import { useMemo, useRef } from "react";
import { Button, Card, EmptyState, PageHeader } from "@dashces/ui";
import { CloudOff, Plus, RotateCcw } from "lucide-react";
import { BloqueInvestigar } from "@/components/hoy/BloqueInvestigar";
import { BloqueSinPaso } from "@/components/hoy/BloqueSinPaso";
import { BloqueTareas } from "@/components/hoy/BloqueTareas";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import { fechaLarga } from "@/lib/fechas";
import { agruparTareas, empresasPorInvestigar, oportunidadesSinPaso, plural } from "@/lib/hoy";
import { useCrm } from "@/lib/store";

export function PaginaHoy() {
  const { carga, error, datos, hoy, reintentar, restablecer } = useCrm();
  const { abrir } = usePanelNuevo();
  const refSinPaso = useRef<HTMLElement>(null);

  const grupos = useMemo(() => agruparTareas(datos, hoy), [datos, hoy]);
  const sinPaso = useMemo(() => oportunidadesSinPaso(datos, hoy), [datos, hoy]);
  const porInvestigar = useMemo(() => empresasPorInvestigar(datos), [datos]);

  const fecha = fechaLarga(hoy);
  const nuevaTarea = () => abrir("tarea");
  const accionNuevaTarea = (
    <Button icon={Plus} onClick={nuevaTarea} disabled={carga !== "listo"}>
      Nueva tarea
    </Button>
  );

  if (carga === "error") {
    return (
      <>
        <PageHeader title="Hoy" description={fecha} />
        <Card>
          <EmptyState
            icon={CloudOff}
            title="No se pudieron cargar tus datos"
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
        <PageHeader title="Hoy" description={fecha} actions={accionNuevaTarea} />
        <Esqueleto />
      </>
    );
  }

  const pendientesHoy = grupos.hoy.filter((f) => f.tarea.estado === "Pendiente").length;
  const vencidas = grupos.vencidas.filter((f) => f.tarea.estado === "Pendiente").length;
  const resumen = [
    pendientesHoy ? plural(pendientesHoy, "tarea para hoy", "tareas para hoy") : "Sin tareas para hoy",
    vencidas ? plural(vencidas, "vencida", "vencidas") : null,
    sinPaso.length ? plural(sinPaso.length, "oportunidad sin próximo paso", "oportunidades sin próximo paso") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const verSinPaso = () => {
    refSinPaso.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    refSinPaso.current?.focus({ preventScroll: true });
  };

  return (
    <>
      <PageHeader
        title="Hoy"
        description={
          <>
            <span className="text-text">{fecha}</span> · {resumen}
          </>
        }
        actions={accionNuevaTarea}
      />

      <BloqueTareas grupos={grupos} sinPaso={sinPaso.length} alVerSinPaso={verSinPaso} alNuevaTarea={nuevaTarea} />

      <div className="grid items-start gap-4 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <BloqueSinPaso ref={refSinPaso} filas={sinPaso} />
        </div>
        <div className="min-w-0 xl:col-span-2">
          <BloqueInvestigar empresas={porInvestigar} />
        </div>
      </div>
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
        Cargando tus tareas…
      </p>
      <Card inset="compact" aria-hidden="true">
        <div className="flex flex-col gap-5 p-4">
          <Barra className="w-24" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="size-5 animate-pulse rounded-pill bg-surface-sunken" />
              <div className="flex flex-1 flex-col gap-2">
                <Barra className="w-2/3" />
                <Barra className="w-1/3" />
              </div>
              <Barra className="w-12" />
            </div>
          ))}
        </div>
      </Card>
      <div className="grid gap-4 xl:grid-cols-5" aria-hidden="true">
        <Card className="xl:col-span-3">
          <div className="flex flex-col gap-4 p-4">
            <Barra className="w-56" />
            <Barra />
            <Barra />
            <Barra />
          </div>
        </Card>
        <Card className="xl:col-span-2">
          <div className="flex flex-col gap-4 p-4">
            <Barra className="w-44" />
            <Barra className="w-3/4" />
            <Barra className="w-2/3" />
          </div>
        </Card>
      </div>
    </div>
  );
}
