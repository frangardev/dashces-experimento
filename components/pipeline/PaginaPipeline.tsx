"use client";

import { useState, type DragEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleX, Kanban, Plus, RefreshCw, SearchX, X } from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  FilterTabs,
  KanbanBoard,
  PageHeader,
  SearchInput,
  Select,
  StatCard,
  useToast,
  type KanbanColumn,
  type KanbanDeal,
  type SelectOption,
} from "@dashces/ui";
import { usePanelNuevo } from "@/components/nuevo/PanelNuevo";
import { config } from "@/lib/datos";
import { HOY } from "@/lib/crm";
import { reintentarCarga, restablecerDatos, useCRM, type DatosCRM } from "@/lib/estado";
import { monto, plural, vencimientoRelativo } from "@/lib/formato";
import {
  FILTROS_INICIALES,
  RANGOS_VALOR,
  deshacer,
  filasPipeline,
  filtrarPorVista,
  filtrarSinVista,
  hayFiltros,
  marcarGanada,
  marcarPerdida,
  moverEtapa,
  totales,
  type FilaPipeline,
  type FiltrosPipeline,
  type Vista,
} from "@/lib/pipeline";
import type { EtapaAbierta, Fuente, Servicio } from "@/lib/tipos";
import { PanelCerrar, type Cierre, type CierreGuardado, type Resultado } from "./PanelCerrar";
import { TablaCerradas } from "./TablaCerradas";

const TITULO = "Pipeline";

function rutaOportunidad(id: string): `/oportunidades/${string}` {
  return `/oportunidades/${id}`;
}

export function PaginaPipeline() {
  const crm = useCRM();
  const { abrir } = usePanelNuevo();
  const nueva = (
    <Button icon={Plus} onClick={() => abrir("oportunidad")} disabled={crm.estado !== "listo"}>
      Nueva oportunidad
    </Button>
  );

  if (crm.estado === "cargando") {
    return (
      <>
        <PageHeader title={TITULO} description="Cargando…" actions={nueva} />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-card-inset-default py-10 text-label text-text-muted">
            Cargando tu pipeline…
          </p>
        </Card>
      </>
    );
  }

  if (crm.estado === "error") {
    return (
      <>
        <PageHeader title={TITULO} actions={nueva} />
        <Card as="div" role="alert">
          <div className="flex flex-col items-start gap-4 px-card-inset-default py-10">
            <div className="flex flex-col gap-1">
              <h2 className="text-body-strong text-text">No se pudo cargar tu pipeline</h2>
              <p className="text-label text-text-muted">
                {crm.mensaje} Intenta de nuevo o restablece los datos de ejemplo; los cambios guardados en este
                navegador se perderán.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button icon={RefreshCw} onClick={reintentarCarga}>
                Reintentar
              </Button>
              <Button variant="secondary" onClick={restablecerDatos}>
                Restablecer datos
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  return <Contenido datos={crm.datos} nueva={nueva} />;
}

// ── Contenido ──────────────────────────────────────────────────────────────

const COLUMNAS: KanbanColumn[] = config.etapas.map((etapa) => ({ id: etapa, title: etapa }));

function opciones(todas: string, valores: readonly string[], etiqueta: (v: string) => string = (v) => v): SelectOption[] {
  return [{ value: "", label: todas }, ...valores.map((v) => ({ value: v, label: etiqueta(v) }))];
}

const opcionesServicio = opciones("Todos los servicios", config.servicios);
const opcionesFuente = opciones("Todas las fuentes", config.fuentes);
const opcionesValor: SelectOption[] = [
  { value: "", label: "Cualquier valor" },
  ...RANGOS_VALOR.map((r) => ({ value: r.value, label: r.label })),
];

function diasEnEtapa(dias: number): string {
  return `${plural(dias, "día", "días")} en etapa`;
}

/** Tarjeta del tablero: empresa, servicio, días en la etapa, próximo paso y valor. */
function aTarjeta(fila: FilaPipeline): KanbanDeal {
  const { oportunidad: o, empresa, proximoPaso, estancada } = fila;
  const nombre = empresa?.nombre ?? o.nombre;
  return {
    id: o.id,
    stageId: o.etapa,
    // La marca de estancada va en el nombre para que también la anuncie el lector de pantalla.
    title: estancada ? `${nombre} · Estancada` : nombre,
    company: `${o.servicio} · ${diasEnEtapa(fila.diasEnEtapa)}`,
    amount: o.valor,
    nextStep: proximoPaso?.titulo ?? "Sin próximo paso",
    due: proximoPaso ? vencimientoRelativo(proximoPaso.vencimiento, HOY, proximoPaso.hora) : undefined,
    overdue: proximoPaso ? proximoPaso.vencimiento < HOY : false,
  };
}

function metaColumna(_: KanbanColumn, deals: KanbanDeal[]): string {
  const total = deals.reduce((suma, d) => suma + (d.amount ?? 0), 0);
  return `${plural(deals.length, "oportunidad", "oportunidades")} · ${monto(total)}`;
}

function Contenido({ datos, nueva }: { datos: DatosCRM; nueva: ReactNode }) {
  const router = useRouter();
  const { abrir } = usePanelNuevo();
  const { toast } = useToast();
  const [filtros, setFiltros] = useState<FiltrosPipeline>(FILTROS_INICIALES);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [zonaActiva, setZonaActiva] = useState<Resultado | null>(null);
  const [cierre, setCierre] = useState<Cierre | null>(null);

  const cambiar = <K extends keyof FiltrosPipeline>(campo: K, valor: FiltrosPipeline[K]) =>
    setFiltros((previos) => ({ ...previos, [campo]: valor }));
  const quitarFiltros = () => setFiltros({ ...FILTROS_INICIALES, vista: filtros.vista });

  const todas = filasPipeline(datos);
  const abiertasTodas = filtrarPorVista(todas, "abiertas");
  const sinVista = filtrarSinVista(todas, filtros);
  const abiertas = filtrarPorVista(sinVista, "abiertas");
  const visibles = filtrarPorVista(sinVista, filtros.vista);
  const filtrado = hayFiltros(filtros);
  const t = totales(abiertas);
  const responsables = [...new Set(datos.oportunidades.map((o) => o.responsable))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );

  const descripcion = [
    filtrado
      ? `${abiertas.length.toLocaleString("es-MX")} de ${plural(abiertasTodas.length, "oportunidad abierta", "oportunidades abiertas")}`
      : plural(abiertas.length, "oportunidad abierta", "oportunidades abiertas"),
    t.estancadas ? plural(t.estancadas, "estancada", "estancadas") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  function nombreDe(id: string): string {
    const fila = todas.find((f) => f.oportunidad.id === id);
    return fila?.empresa?.nombre ?? fila?.oportunidad.nombre ?? "La oportunidad";
  }

  function mover(id: string, etapa: string) {
    const destino = etapa as EtapaAbierta;
    const respaldo = moverEtapa(id, destino);
    if (!respaldo) return;
    toast({
      title: `${nombreDe(id)} pasó a ${destino}`,
      description: `Probabilidad: ${config.probabilidadPorEtapa[destino]}%`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => deshacer(respaldo) },
    });
  }

  function guardarCierre(guardado: CierreGuardado) {
    const nombre = nombreDe(guardado.oportunidadId);
    setCierre(null);
    if (guardado.resultado === "Ganada") {
      const respaldo = marcarGanada(guardado.oportunidadId, guardado.ganancia);
      if (!respaldo) return;
      toast({
        title: `${nombre}: oportunidad ganada`,
        description: [
          monto(guardado.ganancia.valorFinal),
          guardado.ganancia.proyecto ? "Proyecto creado en Arranque" : null,
        ]
          .filter(Boolean)
          .join(" · "),
        tone: "success",
        action: { label: "Deshacer", onClick: () => deshacer(respaldo) },
      });
    } else {
      const respaldo = marcarPerdida(guardado.oportunidadId, guardado.motivo);
      if (!respaldo) return;
      toast({
        title: `${nombre}: oportunidad perdida`,
        description: guardado.motivo,
        tone: "success",
        action: { label: "Deshacer", onClick: () => deshacer(respaldo) },
      });
    }
  }

  // Zonas Ganada y Perdida: aparecen al pie del tablero mientras se arrastra una tarjeta.
  function alEmpezarArrastre(evento: DragEvent<HTMLDivElement>) {
    const id = (evento.target as HTMLElement).closest("[data-deal-id]")?.getAttribute("data-deal-id");
    // Se muestra en el siguiente ciclo: cambiar el DOM durante dragstart puede cancelar el arrastre.
    if (id) window.setTimeout(() => setArrastrando(id), 0);
  }

  function alTerminarArrastre() {
    setArrastrando(null);
    setZonaActiva(null);
  }

  function soltarEnZona(resultado: Resultado, evento: DragEvent<HTMLDivElement>) {
    evento.preventDefault();
    const id = evento.dataTransfer.getData("text/plain") || arrastrando;
    alTerminarArrastre();
    if (id && abiertasTodas.some((f) => f.oportunidad.id === id)) setCierre({ oportunidadId: id, resultado });
  }

  const vacioFiltros = (
    <EmptyState
      size="compact"
      icon={SearchX}
      title="Ninguna oportunidad coincide"
      description="Prueba con otro filtro o quítalos para ver todo tu pipeline."
      action={
        <Button variant="ghost" icon={X} onClick={quitarFiltros}>
          Quitar filtros
        </Button>
      }
    />
  );

  function tablero() {
    if (abiertasTodas.length === 0) {
      return (
        <Card as="div">
          <EmptyState
            icon={Kanban}
            title="Tu pipeline está vacío"
            description="Abre una oportunidad cuando una empresa con contacto muestre interés. Si todavía no tienes empresas con contacto, empieza por Empresas."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon={Plus} onClick={() => abrir("oportunidad")}>
                  Crear la primera oportunidad
                </Button>
                <Button variant="secondary" onClick={() => router.push("/empresas")}>
                  Ir a Empresas
                </Button>
              </div>
            }
          />
        </Card>
      );
    }
    if (abiertas.length === 0) return <Card as="div">{vacioFiltros}</Card>;
    return (
      <div className="flex flex-col gap-4" onDragStart={alEmpezarArrastre} onDragEnd={alTerminarArrastre}>
        <KanbanBoard
          label="Oportunidades abiertas por etapa"
          columns={COLUMNAS}
          deals={abiertas.map(aTarjeta)}
          onMoveDeal={mover}
          onOpenDeal={(id) => router.push(rutaOportunidad(id))}
          emptyColumnLabel="Sin oportunidades en esta etapa"
          columnMeta={metaColumna}
          moveAnnouncement={(deal, columna) =>
            `${nombreDe(deal.id)} pasó a ${columna.title}. Probabilidad: ${config.probabilidadPorEtapa[columna.title as EtapaAbierta]}%.`
          }
        />
        {arrastrando && (
          <div className="sticky bottom-4 z-10 grid gap-4 sm:grid-cols-2">
            <ZonaCierre
              resultado="Ganada"
              activa={zonaActiva === "Ganada"}
              onActiva={setZonaActiva}
              onSoltar={soltarEnZona}
            />
            <ZonaCierre
              resultado="Perdida"
              activa={zonaActiva === "Perdida"}
              onActiva={setZonaActiva}
              onSoltar={soltarEnZona}
            />
          </div>
        )}
        <p className="text-caption text-text-muted">
          Arrastra una tarjeta para cambiarla de etapa, o con el teclado: Alt + flecha izquierda o derecha. Para
          cerrar una oportunidad, suéltala en Ganada o Perdida, o usa Cerrar oportunidad. Estancada: más de{" "}
          {plural(config.diasParaEstancada, "día", "días")} sin actividad.
        </p>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={TITULO}
        description={descripcion}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => setCierre({ oportunidadId: "", resultado: "Ganada" })}
              disabled={abiertasTodas.length === 0}
            >
              Cerrar oportunidad
            </Button>
            {nueva}
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Valor abierto"
          value={monto(t.abierto)}
          subtitle={filtrado ? "con los filtros aplicados" : "suma de oportunidades abiertas"}
        />
        <StatCard
          label="Valor ponderado"
          value={monto(Math.round(t.ponderado))}
          subtitle="valor por probabilidad de cada etapa"
        />
        <StatCard
          label="Oportunidades abiertas"
          value={abiertas.length.toLocaleString("es-MX")}
          subtitle={t.estancadas ? plural(t.estancadas, "estancada", "estancadas") : "ninguna estancada"}
        />
      </div>

      <div className="flex flex-col gap-4">
        <FilterTabs<Vista>
          aria-label="Abiertas o cerradas"
          value={filtros.vista}
          onValueChange={(valor) => cambiar("vista", valor)}
          tabs={[
            { value: "abiertas", label: "Abiertas", count: abiertas.length },
            { value: "Ganada", label: "Ganadas", count: filtrarPorVista(sinVista, "Ganada").length },
            { value: "Perdida", label: "Perdidas", count: filtrarPorVista(sinVista, "Perdida").length },
          ]}
        />
        {(abiertasTodas.length > 0 || filtros.vista !== "abiertas") && (
          <div className="flex flex-wrap items-end gap-3">
            <SearchInput
              label="Buscar oportunidad"
              placeholder="Buscar por empresa, contacto u oportunidad"
              value={filtros.texto}
              onValueChange={(valor) => cambiar("texto", valor)}
              className="min-w-0 flex-1 basis-full md:basis-0"
            />
            <Select
              label="Servicio"
              hideLabel
              options={opcionesServicio}
              value={filtros.servicio}
              onChange={(e) => cambiar("servicio", e.target.value as Servicio | "")}
            />
            <Select
              label="Fuente"
              hideLabel
              options={opcionesFuente}
              value={filtros.fuente}
              onChange={(e) => cambiar("fuente", e.target.value as Fuente | "")}
            />
            <Select
              label="Responsable"
              hideLabel
              options={opciones("Todos los responsables", responsables)}
              value={filtros.responsable}
              onChange={(e) => cambiar("responsable", e.target.value)}
            />
            <Select
              label="Valor"
              hideLabel
              options={opcionesValor}
              value={filtros.valor}
              onChange={(e) => cambiar("valor", e.target.value)}
            />
            {filtrado && (
              <Button variant="ghost" icon={X} onClick={quitarFiltros}>
                Quitar filtros
              </Button>
            )}
          </div>
        )}
      </div>

      {filtros.vista === "abiertas" ? (
        tablero()
      ) : (
        <TablaCerradas
          vista={filtros.vista}
          filas={visibles}
          total={filtrarPorVista(todas, filtros.vista).length}
          vacio={filtrado ? vacioFiltros : undefined}
          onAbrir={(id) => router.push(rutaOportunidad(id))}
        />
      )}

      <PanelCerrar
        cierre={cierre}
        abiertas={abiertasTodas}
        onCerrar={() => setCierre(null)}
        onGuardar={guardarCierre}
      />
    </>
  );
}

// ── Zona de cierre ─────────────────────────────────────────────────────────

interface PropsZona {
  resultado: Resultado;
  activa: boolean;
  onActiva: (zona: Resultado | null) => void;
  onSoltar: (resultado: Resultado, evento: DragEvent<HTMLDivElement>) => void;
}

function ZonaCierre({ resultado, activa, onActiva, onSoltar }: PropsZona) {
  const Icono = resultado === "Ganada" ? CircleCheck : CircleX;
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        onActiva(resultado);
      }}
      onDragLeave={() => onActiva(null)}
      onDrop={(e) => onSoltar(resultado, e)}
      className={[
        "flex items-center justify-center gap-2 rounded-card border-2 border-dashed px-4 py-8 text-label-strong shadow-overlay",
        "transition-colors duration-(--ds-duration-fast) motion-reduce:transition-none",
        activa ? "border-text bg-surface-hover text-text" : "border-border-strong bg-surface text-text-muted",
      ].join(" ")}
    >
      {/* Sin eventos de puntero en el contenido: así dragleave no se dispara al pasar sobre el ícono. */}
      <Icono aria-hidden className="pointer-events-none size-5" />
      <span className="pointer-events-none">Soltar para marcar como {resultado.toLowerCase()}</span>
    </div>
  );
}
