"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FolderKanban, SearchX, SquareKanban, TriangleExclamationPoint, X } from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  RecordTable,
  SegmentedControl,
  Select,
  StatCard,
  formatAmount,
  formatCount,
  useToast,
} from "@dashces/ui";
import { useCrm, type DatosCrm } from "@/lib/crm";
import { fechaCorta } from "@/lib/fechas";
import {
  FILTROS_PROYECTOS_INICIALES,
  VISTAS_PROYECTOS,
  filasProyectos,
  filtrarProyectos,
  hayFiltrosProyectos,
  indicadores,
  ordenarProyectos,
  porEtapaProyecto,
  type FilaProyecto,
  type FiltrosProyectos,
  type VistaProyectos,
} from "@/lib/proyectos";
import type { EtapaProyecto } from "@/lib/tipos";
import { EnlaceBoton, claseEnlace } from "@/components/EnlaceBoton";
import { TableroProyectos } from "./TableroProyectos";
import { AlertaEntregaBadge } from "./AlertaEntrega";

function plural(n: number, singular: string, varios: string): string {
  return `${formatCount(n)} ${n === 1 ? singular : varios}`;
}

function distintos(valores: string[]): string[] {
  return [...new Set(valores)].sort((a, b) => a.localeCompare(b, "es-MX"));
}

// ---------------------------------------------------------------------------
// Página: estados de carga

export function PaginaProyectos() {
  const { carga, reintentar } = useCrm();

  if (carga.estado === "cargando") {
    return (
      <>
        <PageHeader title="Proyectos" description="Cargando proyectos…" />
        <Cargando />
      </>
    );
  }

  if (carga.estado === "error") {
    return (
      <>
        <PageHeader title="Proyectos" />
        <Card>
          <EmptyState
            role="alert"
            icon={TriangleExclamationPoint}
            title="No se pudieron cargar tus proyectos"
            description="Revisa tu conexión y vuelve a intentarlo. Tus cambios guardados en este navegador no se perdieron."
            action={<Button onClick={reintentar}>Reintentar</Button>}
          />
        </Card>
      </>
    );
  }

  return <ContenidoProyectos datos={carga.datos} />;
}

// ---------------------------------------------------------------------------
// Contenido

function ContenidoProyectos({ datos }: { datos: DatosCrm }) {
  const { config, hoy, moverProyecto, restaurarProyecto } = useCrm();
  const { toast } = useToast();
  const [filtros, setFiltros] = useState<FiltrosProyectos>(FILTROS_PROYECTOS_INICIALES);
  const [vista, setVista] = useState<VistaProyectos>("tablero");

  const todas = useMemo(() => filasProyectos(datos, hoy), [datos, hoy]);
  const filtradas = useMemo(() => filtrarProyectos(todas, filtros), [todas, filtros]);
  const etapasVisibles = filtros.etapa ? [filtros.etapa] : config.etapasProyecto;
  const columnas = useMemo(() => porEtapaProyecto(filtradas, config.etapasProyecto), [filtradas, config.etapasProyecto]);
  const filas = useMemo(() => ordenarProyectos(filtradas), [filtradas]);

  const total = indicadores(todas, hoy);
  const visible = indicadores(filtradas, hoy);
  const filtrosActivos = hayFiltrosProyectos(filtros);

  const clientes = useMemo(() => {
    const ids = new Set(datos.proyectos.map((p) => p.empresaId));
    return datos.empresas
      .filter((e) => ids.has(e.id))
      .map((e) => ({ value: e.id, label: e.nombre }))
      .sort((a, b) => a.label.localeCompare(b.label, "es-MX"));
  }, [datos.proyectos, datos.empresas]);
  const responsables = useMemo(() => distintos(datos.proyectos.map((p) => p.responsable)), [datos.proyectos]);

  const cambiar = <K extends keyof FiltrosProyectos>(campo: K, valor: FiltrosProyectos[K]) =>
    setFiltros((actual) => ({ ...actual, [campo]: valor }));
  const quitarFiltros = () => setFiltros(FILTROS_PROYECTOS_INICIALES);

  function mover(id: string, etapa: EtapaProyecto) {
    const previo = moverProyecto(id, etapa);
    if (!previo) return;
    toast({
      title: `${previo.nombre} pasó a ${etapa}`,
      description: etapa === "Entregado" ? "Avance: 100%" : undefined,
      action: { label: "Deshacer", onClick: () => restaurarProyecto(previo) },
    });
  }

  const mesActual = new Intl.DateTimeFormat("es-MX", { month: "long", timeZone: "UTC" }).format(new Date(`${hoy}T00:00:00Z`));

  const descripcion =
    todas.length === 0
      ? "Sin proyectos"
      : [
          plural(total.activos, "proyecto activo", "proyectos activos"),
          total.conAlerta > 0 && plural(total.conAlerta, "con entrega en riesgo", "con entrega en riesgo"),
        ]
          .filter(Boolean)
          .join(" · ");

  if (todas.length === 0) {
    return (
      <>
        <PageHeader title="Proyectos" description={descripcion} />
        <ProyectosVacio />
      </>
    );
  }

  const deTotal = (actual: string, completo: string) => (filtrosActivos ? `de ${completo} en total` : actual);

  return (
    <>
      <PageHeader title="Proyectos" description={descripcion} />

      <div className="flex flex-col gap-6">
        <section aria-label="Resumen de proyectos" className="grid gap-4 md:grid-cols-3">
          <StatCard
            label="Proyectos activos"
            value={formatCount(visible.activos)}
            subtitle={
              filtrosActivos
                ? `de ${formatCount(total.activos)} en total`
                : visible.conAlerta > 0
                  ? plural(visible.conAlerta, "con entrega en menos de 7 días o vencida", "con entrega en menos de 7 días o vencida")
                  : "todos con entrega a tiempo"
            }
          />
          <StatCard
            label="Entregas de este mes"
            value={formatCount(visible.entregasMes)}
            subtitle={
              filtrosActivos
                ? `de ${formatCount(total.entregasMes)} en ${mesActual}`
                : visible.entregasMes === 0
                  ? `ninguna en ${mesActual}`
                  : `en ${mesActual} · ${plural(visible.entregadasMes, "ya entregada", "ya entregadas")}`
            }
          />
          <StatCard
            label="Valor en curso"
            value={formatAmount(visible.valorEnCurso)}
            subtitle={deTotal("en proyectos sin entregar", formatAmount(total.valorEnCurso))}
          />
        </section>

        <div className="flex flex-col gap-4">
          <div
            role="search"
            aria-label="Filtrar proyectos"
            className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3 xl:grid-cols-[repeat(3,minmax(10rem,16rem))]"
          >
            <Select
              label="Cliente"
              options={[{ value: "", label: "Todos" }, ...clientes]}
              value={filtros.cliente}
              onChange={(e) => cambiar("cliente", e.target.value)}
            />
            <Select
              label="Responsable"
              options={[{ value: "", label: "Todos" }, ...responsables.map((v) => ({ value: v, label: v }))]}
              value={filtros.responsable}
              onChange={(e) => cambiar("responsable", e.target.value)}
            />
            <Select
              label="Etapa"
              options={[{ value: "", label: "Todas" }, ...config.etapasProyecto.map((v) => ({ value: v, label: v }))]}
              value={filtros.etapa}
              onChange={(e) => cambiar("etapa", e.target.value as EtapaProyecto | "")}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <SegmentedControl<VistaProyectos>
              aria-label="Vista"
              options={VISTAS_PROYECTOS}
              value={vista}
              onValueChange={setVista}
            />
            {filtrosActivos && (
              <Button variant="ghost" size="sm" icon={X} onClick={quitarFiltros}>
                Quitar filtros
              </Button>
            )}
          </div>
        </div>

        {filtradas.length === 0 && vista === "tablero" && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface px-5 py-3 text-body text-text-muted"
          >
            <span className="flex items-center gap-2">
              <SearchX aria-hidden className="size-4" />
              Ningún proyecto coincide con los filtros.
            </span>
            <Button variant="ghost" size="sm" icon={X} onClick={quitarFiltros}>
              Quitar filtros
            </Button>
          </div>
        )}

        {vista === "tablero" ? (
          <TableroProyectos
            etapas={etapasVisibles}
            columnas={columnas}
            onMover={mover}
            textoVacia={filtrosActivos ? "Ninguno coincide" : "Sin proyectos"}
          />
        ) : (
          <TablaProyectos filas={filas} etapas={config.etapasProyecto} onMover={mover} onQuitarFiltros={quitarFiltros} />
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Tabla

function TablaProyectos({
  filas,
  etapas,
  onMover,
  onQuitarFiltros,
}: {
  filas: FilaProyecto[];
  etapas: EtapaProyecto[];
  onMover: (id: string, etapa: EtapaProyecto) => void;
  onQuitarFiltros: () => void;
}) {
  const suma = filas.reduce((s, f) => s + f.proyecto.valor, 0);
  return (
    <Card inset="compact">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-2 text-body text-text-muted">
        <span>
          {plural(filas.length, "proyecto", "proyectos")}
          {filas.length > 0 && (
            <>
              {" · "}
              <strong className="font-semibold text-text tabular-nums">{formatAmount(suma)}</strong>
            </>
          )}
        </span>
      </div>
      <RecordTable<FilaProyecto>
        caption="Proyectos"
        rows={filas}
        getRowId={(f) => f.proyecto.id}
        empty={
          <EmptyState
            size="compact"
            icon={SearchX}
            title="Ningún proyecto coincide"
            description="Prueba con otros filtros o quítalos."
            action={
              <Button variant="ghost" size="sm" icon={X} onClick={onQuitarFiltros}>
                Quitar filtros
              </Button>
            }
          />
        }
        columns={[
          {
            id: "proyecto",
            header: "Proyecto",
            rowHeader: true,
            cell: (f) => <span className="block min-w-48 font-semibold text-text">{f.proyecto.nombre}</span>,
          },
          {
            id: "cliente",
            header: "Cliente",
            cell: (f) => f.cliente?.nombre ?? <span className="text-text-muted">—</span>,
          },
          {
            id: "valor",
            header: "Valor",
            align: "end",
            cell: (f) => <span className="tabular-nums">{formatAmount(f.proyecto.valor)}</span>,
          },
          {
            id: "entrega",
            header: "Entrega",
            cell: (f) => (
              <span className="flex min-w-32 flex-col items-start gap-1">
                <span className="tabular-nums">{fechaCorta(f.proyecto.fechaEntrega)}</span>
                {f.alerta && <AlertaEntregaBadge alerta={f.alerta} />}
              </span>
            ),
          },
          {
            id: "avance",
            header: "Avance",
            cell: (f) => (
              <ProgressBar
                className="min-w-32"
                label={`Avance de ${f.proyecto.nombre}`}
                value={f.proyecto.avance}
                valueText={`${f.proyecto.avance}%`}
              />
            ),
          },
          { id: "responsable", header: "Responsable", cell: (f) => f.proyecto.responsable },
          {
            id: "etapa",
            header: "Etapa",
            cell: (f) => (
              <Select
                label={`Etapa de ${f.proyecto.nombre}`}
                hideLabel
                className="min-w-36"
                options={etapas.map((e) => ({ value: e, label: e }))}
                value={f.proyecto.etapa}
                onChange={(e) => onMover(f.proyecto.id, e.target.value as EtapaProyecto)}
              />
            ),
          },
          {
            id: "origen",
            header: "Oportunidad de origen",
            cell: (f) =>
              f.proyecto.oportunidadId && f.oportunidad ? (
                <Link href={`/oportunidades/${f.proyecto.oportunidadId}`} className={`${claseEnlace} whitespace-nowrap`}>
                  Abrir
                  <span className="sr-only"> la oportunidad de {f.proyecto.nombre}</span>
                </Link>
              ) : (
                <span className="text-text-muted">Sin oportunidad</span>
              ),
          },
        ]}
      />
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Vacío y cargando

function ProyectosVacio() {
  return (
    <Card>
      <EmptyState
        icon={FolderKanban}
        title="Todavía no tienes proyectos"
        description="Los proyectos aparecen aquí cuando ganas una oportunidad: al marcarla como ganada, confirmas el valor final y la fecha de entrega, y el proyecto empieza en Arranque."
        action={
          <EnlaceBoton href="/pipeline" icon={SquareKanban}>
            Ir al Pipeline
          </EnlaceBoton>
        }
      />
    </Card>
  );
}

function Cargando() {
  const barra = "animate-pulse rounded-row bg-surface-sunken";
  return (
    <div className="flex flex-col gap-6" aria-busy="true" role="status" aria-label="Cargando proyectos">
      <div className="grid gap-4 md:grid-cols-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${barra} h-28`} />
        ))}
      </div>
      <div className={`${barra} h-11 w-full max-w-2xl`} aria-hidden />
      <div className="flex gap-kanban-board-gap overflow-hidden" aria-hidden>
        {Array.from({ length: 4 }, (_, i) => (
          <div
            key={i}
            className="flex w-kanban-board-column-width shrink-0 flex-col gap-3 rounded-(--ds-kanban-board-column-radius) bg-kanban-board-column-background p-kanban-board-column-padding"
          >
            <div className={`${barra} h-5 w-32`} />
            <div className={`${barra} h-4 w-20`} />
            {Array.from({ length: 2 - (i % 2) }, (_, j) => (
              <div key={j} className={`${barra} h-40 w-full`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
