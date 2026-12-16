"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Building, Plus, SearchX, SquareKanban, TriangleExclamationPoint, X } from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  FilterTabs,
  PageHeader,
  RecordTable,
  SearchInput,
  Select,
  StatCard,
  formatAmount,
  formatCount,
  useToast,
} from "@dashces/ui";
import { useCrm, type DatosCrm } from "@/lib/crm";
import { fechaCorta } from "@/lib/fechas";
import {
  FILTROS_INICIALES,
  RANGOS_VALOR,
  VISTAS,
  filtrar,
  hayFiltrosActivos,
  ordenarCerradas,
  porEtapa,
  porVista,
  tarjetas,
  totales,
  type Filtros,
  type RangoValor,
  type TarjetaOportunidad,
  type Vista,
} from "@/lib/pipeline";
import type { EtapaAbierta } from "@/lib/tipos";
import { usePaneles } from "@/components/paneles/Paneles";
import { EnlaceBoton, claseEnlace } from "@/components/EnlaceBoton";
import { Tablero } from "./Tablero";

function plural(n: number, singular: string, varios: string): string {
  return `${formatCount(n)} ${n === 1 ? singular : varios}`;
}

function distintos(valores: string[]): string[] {
  return [...new Set(valores)].sort((a, b) => a.localeCompare(b, "es-MX"));
}

// ---------------------------------------------------------------------------
// Página: estados de carga

export function PaginaPipeline() {
  const { carga, reintentar } = useCrm();
  const { abrir } = usePaneles();
  const nueva = (
    <Button icon={Plus} onClick={() => abrir({ tipo: "nuevo", formulario: "oportunidad" })} disabled={carga.estado !== "listo"}>
      Nueva oportunidad
    </Button>
  );

  if (carga.estado === "cargando") {
    return (
      <>
        <PageHeader title="Pipeline" description="Cargando oportunidades…" actions={nueva} />
        <Cargando />
      </>
    );
  }

  if (carga.estado === "error") {
    return (
      <>
        <PageHeader title="Pipeline" actions={nueva} />
        <Card>
          <EmptyState
            role="alert"
            icon={TriangleExclamationPoint}
            title="No se pudo cargar tu pipeline"
            description="Revisa tu conexión y vuelve a intentarlo. Tus cambios guardados en este navegador no se perdieron."
            action={<Button onClick={reintentar}>Reintentar</Button>}
          />
        </Card>
      </>
    );
  }

  return <ContenidoPipeline datos={carga.datos} accion={nueva} />;
}

// ---------------------------------------------------------------------------
// Contenido

function ContenidoPipeline({ datos, accion }: { datos: DatosCrm; accion: ReactNode }) {
  const { config, hoy, moverOportunidad, restaurarOportunidad } = useCrm();
  const { abrir } = usePaneles();
  const { toast } = useToast();
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_INICIALES);
  const [vista, setVista] = useState<Vista>("abiertas");

  const todas = useMemo(() => tarjetas(datos, hoy, config.diasParaEstancada), [datos, hoy, config.diasParaEstancada]);
  const filtradas = useMemo(() => filtrar(todas, filtros), [todas, filtros]);
  const abiertasTodas = useMemo(() => porVista(todas, "abiertas"), [todas]);
  const abiertas = useMemo(() => porVista(filtradas, "abiertas"), [filtradas]);
  const columnas = useMemo(() => porEtapa(abiertas, config.etapas), [abiertas, config.etapas]);
  const cerradas = useMemo(() => (vista === "abiertas" ? [] : ordenarCerradas(porVista(filtradas, vista))), [filtradas, vista]);

  const total = totales(abiertasTodas);
  const visible = totales(abiertas);
  const filtrosActivos = hayFiltrosActivos(filtros);
  const estancadas = abiertas.filter((t) => t.estancada).length;
  const sinPaso = abiertas.filter((t) => !t.proximoPaso).length;

  const fuentes = useMemo(() => distintos(datos.oportunidades.map((o) => o.fuente)), [datos.oportunidades]);
  const responsables = useMemo(() => distintos(datos.oportunidades.map((o) => o.responsable)), [datos.oportunidades]);

  const cambiar = <K extends keyof Filtros>(campo: K, valor: Filtros[K]) =>
    setFiltros((actual) => ({ ...actual, [campo]: valor }));
  const quitarFiltros = () => setFiltros(FILTROS_INICIALES);

  function mover(id: string, etapa: EtapaAbierta) {
    const previa = moverOportunidad(id, etapa);
    if (!previa) return;
    const empresa = datos.empresas.find((e) => e.id === previa.oportunidad.empresaId)?.nombre ?? previa.oportunidad.nombre;
    toast({
      title: `${empresa} pasó a ${etapa}`,
      description: `Probabilidad: ${config.probabilidadPorEtapa[etapa]}%`,
      action: { label: "Deshacer", onClick: () => restaurarOportunidad(previa) },
    });
  }

  const conteoVistas: Record<Vista, number> = {
    abiertas: abiertas.length,
    ganadas: porVista(filtradas, "ganadas").length,
    perdidas: porVista(filtradas, "perdidas").length,
  };

  const descripcion =
    total.cantidad === 0
      ? "Sin oportunidades abiertas"
      : [
          plural(total.cantidad, "oportunidad abierta", "oportunidades abiertas"),
          estancadas > 0 && !filtrosActivos && plural(estancadas, "estancada", "estancadas"),
        ]
          .filter(Boolean)
          .join(" · ");

  const deTotal = (actual: string, completo: string) => (filtrosActivos ? `de ${completo} en total` : actual);

  return (
    <>
      <PageHeader title="Pipeline" description={descripcion} actions={accion} />

      <div className="flex flex-col gap-6">
        <section aria-label="Resumen del pipeline" className="grid gap-4 md:grid-cols-3">
          <StatCard
            label={filtrosActivos ? "Valor abierto filtrado" : "Valor abierto"}
            value={formatAmount(visible.valor)}
            subtitle={deTotal("en oportunidades abiertas", formatAmount(total.valor))}
          />
          <StatCard
            label="Valor ponderado"
            value={formatAmount(Math.round(visible.ponderado))}
            subtitle={deTotal("según la probabilidad de cada etapa", formatAmount(Math.round(total.ponderado)))}
          />
          <StatCard
            label="Oportunidades abiertas"
            value={formatCount(visible.cantidad)}
            subtitle={
              filtrosActivos
                ? `de ${formatCount(total.cantidad)} en total`
                : sinPaso > 0
                  ? `${plural(sinPaso, "sin próximo paso", "sin próximo paso")}`
                  : "todas con próximo paso"
            }
          />
        </section>

        <div className="flex flex-col gap-4">
          <div
            role="search"
            aria-label="Filtrar oportunidades"
            className="grid grid-cols-2 items-end gap-3 md:grid-cols-3 xl:grid-cols-[minmax(14rem,2fr)_repeat(4,minmax(9rem,1fr))]"
          >
            <SearchInput
              label="Buscar"
              placeholder="Empresa, oportunidad o contacto"
              value={filtros.texto}
              onValueChange={(v) => cambiar("texto", v)}
              className="col-span-2 md:col-span-3 xl:col-span-1"
            />
            <Select
              label="Servicio"
              options={[{ value: "", label: "Todos" }, ...config.servicios.map((v) => ({ value: v, label: v }))]}
              value={filtros.servicio}
              onChange={(e) => cambiar("servicio", e.target.value)}
            />
            <Select
              label="Fuente"
              options={[{ value: "", label: "Todas" }, ...fuentes.map((v) => ({ value: v, label: v }))]}
              value={filtros.fuente}
              onChange={(e) => cambiar("fuente", e.target.value)}
            />
            <Select
              label="Responsable"
              options={[{ value: "", label: "Todos" }, ...responsables.map((v) => ({ value: v, label: v }))]}
              value={filtros.responsable}
              onChange={(e) => cambiar("responsable", e.target.value)}
            />
            <Select
              label="Valor"
              options={RANGOS_VALOR.map((r) => ({ value: r.value, label: r.label }))}
              value={filtros.rango}
              onChange={(e) => cambiar("rango", e.target.value as RangoValor)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <FilterTabs<Vista>
              aria-label="Ver oportunidades"
              tabs={VISTAS.map((v) => ({ ...v, count: conteoVistas[v.value] }))}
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

        {vista === "abiertas" ? (
          abiertasTodas.length === 0 ? (
            <PipelineVacio onNueva={() => abrir({ tipo: "nuevo", formulario: "oportunidad" })} />
          ) : (
            <>
              {abiertas.length === 0 && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface px-5 py-3 text-body text-text-muted"
                >
                  <span className="flex items-center gap-2">
                    <SearchX aria-hidden className="size-4" />
                    Ninguna oportunidad abierta coincide con los filtros.
                  </span>
                  <Button variant="ghost" size="sm" icon={X} onClick={quitarFiltros}>
                    Quitar filtros
                  </Button>
                </div>
              )}
              <Tablero
                etapas={config.etapas}
                columnas={columnas}
                hoy={hoy}
                diasParaEstancada={config.diasParaEstancada}
                onMover={mover}
                onGanar={(id) => abrir({ tipo: "ganar", oportunidadId: id })}
                onPerder={(id) => abrir({ tipo: "perder", oportunidadId: id })}
                textoVacia={filtrosActivos ? "Ninguna coincide" : "Sin oportunidades"}
              />
            </>
          )
        ) : (
          <Cerradas vista={vista} filas={cerradas} datos={datos} filtrosActivos={filtrosActivos} onQuitarFiltros={quitarFiltros} />
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Ganadas y perdidas

function Cerradas({
  vista,
  filas,
  datos,
  filtrosActivos,
  onQuitarFiltros,
}: {
  vista: Exclude<Vista, "abiertas">;
  filas: TarjetaOportunidad[];
  datos: DatosCrm;
  filtrosActivos: boolean;
  onQuitarFiltros: () => void;
}) {
  const ganadas = vista === "ganadas";
  const suma = filas.reduce((s, t) => s + t.oportunidad.valor, 0);
  const proyectos = new Map(datos.proyectos.filter((p) => p.oportunidadId).map((p) => [p.oportunidadId, p]));

  return (
    <Card inset="compact">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-2 text-body text-text-muted">
        <span>
          {plural(filas.length, ganadas ? "ganada" : "perdida", ganadas ? "ganadas" : "perdidas")}
          {filas.length > 0 && (
            <>
              {" · "}
              <strong className="font-semibold text-text tabular-nums">{formatAmount(suma)}</strong>
            </>
          )}
        </span>
      </div>
      <RecordTable<TarjetaOportunidad>
        caption={ganadas ? "Oportunidades ganadas" : "Oportunidades perdidas"}
        rows={filas}
        getRowId={(t) => t.oportunidad.id}
        empty={
          <EmptyState
            size="compact"
            icon={SearchX}
            title={ganadas ? "Sin oportunidades ganadas" : "Sin oportunidades perdidas"}
            description={filtrosActivos ? "Prueba con otros filtros o quítalos." : "Aquí aparecen las que cierres desde el tablero."}
            action={
              filtrosActivos ? (
                <Button variant="ghost" size="sm" icon={X} onClick={onQuitarFiltros}>
                  Quitar filtros
                </Button>
              ) : undefined
            }
          />
        }
        columns={[
          {
            id: "oportunidad",
            header: "Oportunidad",
            rowHeader: true,
            cell: (t) => (
              <span className="flex min-w-48 flex-col">
                <Link href={`/oportunidades/${t.oportunidad.id}`} className={`${claseEnlace} w-fit font-semibold text-text`}>
                  {t.empresa?.nombre ?? t.oportunidad.nombre}
                </Link>
                <span className="text-caption text-text-muted">{t.oportunidad.servicio}</span>
              </span>
            ),
          },
          {
            id: "valor",
            header: ganadas ? "Valor final" : "Valor",
            align: "end",
            cell: (t) => <span className="tabular-nums">{formatAmount(t.oportunidad.valor)}</span>,
          },
          {
            id: "cierre",
            header: "Cerrada",
            cell: (t) => (t.oportunidad.fechaCierre ? fechaCorta(t.oportunidad.fechaCierre) : "—"),
          },
          ganadas
            ? {
                id: "proyecto",
                header: "Proyecto",
                cell: (t) => {
                  const p = proyectos.get(t.oportunidad.id);
                  return p ? (
                    <span className="flex flex-col">
                      <span>{p.nombre}</span>
                      <span className="text-caption text-text-muted">{p.etapa}</span>
                    </span>
                  ) : (
                    <span className="text-text-muted">Sin proyecto</span>
                  );
                },
              }
            : {
                id: "motivo",
                header: "Motivo",
                cell: (t) => t.oportunidad.motivoPerdida ?? <span className="text-text-muted">—</span>,
              },
          {
            id: "etapa",
            header: "Última etapa",
            cell: (t) => t.oportunidad.historialEtapas.at(-1)?.etapa ?? "—",
          },
          { id: "fuente", header: "Fuente", cell: (t) => t.oportunidad.fuente },
          { id: "responsable", header: "Responsable", cell: (t) => t.oportunidad.responsable },
        ]}
      />
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Vacío y cargando

function PipelineVacio({ onNueva }: { onNueva: () => void }) {
  return (
    <Card>
      <EmptyState
        icon={SquareKanban}
        title="Tu pipeline está vacío"
        description="Crea una oportunidad cuando una empresa muestre interés, o ve a Empresas para elegir a quién contactar primero."
        action={
          <span className="flex flex-wrap justify-center gap-2">
            <Button icon={Plus} onClick={onNueva}>
              Crear la primera oportunidad
            </Button>
            <EnlaceBoton href="/empresas" icon={Building}>
              Ir a Empresas
            </EnlaceBoton>
          </span>
        }
      />
    </Card>
  );
}

function Cargando() {
  const barra = "animate-pulse rounded-row bg-surface-sunken";
  return (
    <div className="flex flex-col gap-6" aria-busy="true" role="status" aria-label="Cargando pipeline">
      <div className="grid gap-4 md:grid-cols-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${barra} h-28`} />
        ))}
      </div>
      <div className={`${barra} h-11 w-full`} aria-hidden />
      <div className="flex gap-kanban-board-gap overflow-hidden" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="flex w-kanban-board-column-width shrink-0 flex-col gap-3 rounded-(--ds-kanban-board-column-radius) bg-kanban-board-column-background p-kanban-board-column-padding"
          >
            <div className={`${barra} h-5 w-32`} />
            <div className={`${barra} h-4 w-20`} />
            {Array.from({ length: 3 - (i % 3) }, (_, j) => (
              <div key={j} className={`${barra} h-36 w-full`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
