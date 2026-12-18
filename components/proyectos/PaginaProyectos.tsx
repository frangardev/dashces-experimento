"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  SegmentedControl,
  Select,
  StatCard,
  formatAmount,
  useToast,
} from "@dashces/ui";
import { CloudOff, Columns3, FolderKanban, RotateCcw, SearchX } from "lucide-react";
import { TablaProyectos } from "@/components/proyectos/TablaProyectos";
import { TableroProyectos } from "@/components/proyectos/TableroProyectos";
import { config } from "@/lib/datos";
import { plural } from "@/lib/hoy";
import {
  esEtapaProyecto,
  filasProyectos,
  filtrarProyectos,
  indicadores,
  type FilaProyecto,
  type FiltrosProyectos,
} from "@/lib/proyectos";
import { hrefOportunidad } from "@/lib/rutas";
import { useCrm } from "@/lib/store";
import type { EtapaProyecto } from "@/lib/tipos";

type Vista = "tablero" | "tabla";

const DESCRIPCION = "El trabajo después de ganar una venta: en qué etapa va cada proyecto y qué entregas se acercan.";

const fmtMes = new Intl.DateTimeFormat("es-MX", { month: "long", timeZone: "UTC" });

export function PaginaProyectos() {
  const { carga, error, datos, hoy, reintentar, restablecer, moverEtapaProyecto, restaurarProyecto } = useCrm();
  const { toast } = useToast();
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();

  // Vista y filtros viven en la URL para poder compartirlos y volver a ellos.
  const vista: Vista = params.get("vista") === "tabla" ? "tabla" : "tablero";
  const paramEtapa = params.get("etapa");
  const filtros: FiltrosProyectos = {
    cliente: params.get("cliente") ?? "",
    responsable: params.get("responsable") ?? "",
    etapa: esEtapaProyecto(paramEtapa) ? paramEtapa : "",
  };

  const todas = useMemo(() => filasProyectos(datos, hoy), [datos, hoy]);
  const filtradas = filtrarProyectos(todas, filtros);
  const resumen = indicadores(todas, hoy);
  const hayFiltros = Object.values(filtros).some(Boolean);

  const clientes = useMemo(() => {
    const vistos = new Map<string, string>();
    for (const f of todas) vistos.set(f.proyecto.empresaId, f.nombreCliente);
    return [...vistos].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, "es"));
  }, [todas]);

  const responsables = useMemo(
    () => [...new Set(todas.map((f) => f.proyecto.responsable))].sort((a, b) => a.localeCompare(b, "es")),
    [todas],
  );

  const fijarParams = (cambios: Record<string, string | null>) => {
    const siguiente = new URLSearchParams(params.toString());
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    const query = siguiente.toString();
    router.replace(query ? `${ruta}?${query}` : ruta, { scroll: false });
  };

  const quitarFiltros = () => fijarParams({ cliente: null, responsable: null, etapa: null });

  const mover = (f: FilaProyecto, etapa: EtapaProyecto) => {
    if (f.proyecto.etapa === etapa) return;
    const previo = f.proyecto;
    moverEtapaProyecto(previo.id, etapa);
    toast({
      title: `${previo.nombre} pasó a ${etapa}`,
      description: etapa === "Entregado" && previo.avance < 100 ? "Avance actualizado a 100%" : undefined,
      tone: etapa === "Entregado" ? "success" : undefined,
      action: { label: "Deshacer", onClick: () => restaurarProyecto(previo) },
    });
  };

  const abrirOportunidad = (f: FilaProyecto) => {
    if (f.proyecto.oportunidadId) router.push(hrefOportunidad(f.proyecto.oportunidadId));
  };

  if (carga === "error") {
    return (
      <>
        <PageHeader title="Proyectos" description={DESCRIPCION} />
        <Card>
          <EmptyState
            icon={CloudOff}
            title="No se pudieron cargar tus proyectos"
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
        <PageHeader title="Proyectos" description={DESCRIPCION} />
        <Esqueleto />
      </>
    );
  }

  if (todas.length === 0) {
    return (
      <>
        <PageHeader title="Proyectos" description={DESCRIPCION} />
        <Card>
          <EmptyState
            icon={FolderKanban}
            headingLevel={2}
            title="Todavía no tienes proyectos"
            description="Los proyectos aparecen aquí cuando ganas una oportunidad: al marcarla como Ganada en el Pipeline, eliges la fecha de entrega y el proyecto arranca en la etapa Arranque."
            action={
              <Button icon={Columns3} onClick={() => router.push("/pipeline")}>
                Ir al Pipeline
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  const mes = fmtMes.format(new Date(`${hoy}T00:00:00Z`));

  const vacioFiltros = (
    <EmptyState
      size="compact"
      icon={SearchX}
      title="Ningún proyecto coincide"
      description="Prueba con otros filtros."
      action={
        <Button variant="secondary" size="sm" onClick={quitarFiltros}>
          Quitar filtros
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader title="Proyectos" description={DESCRIPCION} />

      <section aria-label="Resumen de proyectos" className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Proyectos activos"
          value={String(resumen.activos)}
          subtitle={
            resumen.conAlerta > 0
              ? `${resumen.conAlerta} con entrega vencida o a menos de 7 días`
              : "en Arranque, En curso o Revisión"
          }
        />
        <StatCard
          label="Entregas de este mes"
          value={String(resumen.entregasMes)}
          subtitle={
            resumen.entregasMes > 0
              ? `${resumen.entregadasMes} de ${resumen.entregasMes} ya ${resumen.entregadasMes === 1 ? "entregada" : "entregadas"} en ${mes}`
              : `ninguna con fecha en ${mes}`
          }
        />
        <StatCard
          label="Valor en curso"
          value={formatAmount(resumen.valorEnCurso)}
          subtitle="suma de proyectos activos"
          highlight
        />
      </section>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div role="search" aria-label="Filtrar proyectos" className="flex flex-wrap items-end gap-2">
            <Select
              label="Cliente"
              hideLabel
              placeholder="Todos los clientes"
              options={clientes}
              value={filtros.cliente}
              onChange={(e) => fijarParams({ cliente: e.target.value || null })}
            />
            <Select
              label="Responsable"
              hideLabel
              placeholder="Todos los responsables"
              options={responsables.map((v) => ({ value: v, label: v }))}
              value={filtros.responsable}
              onChange={(e) => fijarParams({ responsable: e.target.value || null })}
            />
            <Select
              label="Etapa"
              hideLabel
              placeholder="Todas las etapas"
              options={config.etapasProyecto.map((v) => ({ value: v, label: v }))}
              value={filtros.etapa}
              onChange={(e) => fijarParams({ etapa: e.target.value || null })}
            />
            {hayFiltros && (
              <Button variant="ghost" onClick={quitarFiltros}>
                Quitar filtros
              </Button>
            )}
          </div>
          <SegmentedControl<Vista>
            aria-label="Vista"
            options={[
              { value: "tablero", label: "Tablero" },
              { value: "tabla", label: "Tabla" },
            ]}
            value={vista}
            onValueChange={(v) => fijarParams({ vista: v === "tabla" ? "tabla" : null })}
          />
        </div>

        <p className="sr-only" role="status">
          {`${plural(filtradas.length, "proyecto", "proyectos")} en ${vista === "tablero" ? "el tablero" : "la tabla"}`}
        </p>

        {vista === "tablero" ? (
          <>
            {filtradas.length === 0 && <Card inset="compact">{vacioFiltros}</Card>}
            <TableroProyectos filas={filtradas} onMover={mover} onAbrirOportunidad={abrirOportunidad} />
          </>
        ) : (
          <Card inset="compact">
            <TablaProyectos filas={filtradas} vacio={vacioFiltros} onMover={mover} />
          </Card>
        )}
      </div>
    </>
  );
}

function Esqueleto() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <p role="status" className="sr-only">
        Cargando tus proyectos…
      </p>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-card bg-surface-sunken" />
          ))}
        </div>
        <div className="h-11 animate-pulse rounded-pill bg-surface-sunken" />
        <div className="flex gap-kanban-board-gap overflow-hidden">
          {config.etapasProyecto.map((etapa, i) => (
            <div
              key={etapa}
              className="flex w-kanban-board-column-width shrink-0 flex-col gap-kanban-board-column-gap rounded-(--ds-kanban-board-column-radius) bg-kanban-board-column-background p-kanban-board-column-padding"
            >
              <div className="h-10 animate-pulse rounded-row bg-surface-sunken" />
              {Array.from({ length: 2 - (i % 2) }, (_, j) => (
                <div key={j} className="h-40 animate-pulse rounded-deal-card-radius bg-surface-sunken" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
