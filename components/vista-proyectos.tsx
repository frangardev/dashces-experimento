"use client";

// Proyectos: el trabajo que sigue a una venta ganada. Tablero por etapa o tabla,
// con la entrega de cada proyecto a la vista y alerta si vence en menos de 7 días
// o ya venció.

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, FolderKanban, KanbanSquare, SearchX, TriangleAlert } from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  IconButton,
  KanbanBoard,
  PageHeader,
  RecordTable,
  SegmentedControl,
  Select,
  StatCard,
  useToast,
  type KanbanColumn,
  type KanbanDeal,
  type RecordTableColumn,
} from "@dashces/ui";
import { config, HOY } from "@/lib/datos";
import { useCRM, type DatosCRM } from "@/lib/estado";
import { formatoMoneda, rutaOportunidad } from "@/lib/consultas";
import { diasEntre, fechaDiaMes, fechaLarga, plural } from "@/lib/fechas";
import type { EtapaProyecto, Proyecto } from "@/lib/tipos";

// ─── Datos derivados ─────────────────────────────────────────────────────────

/** Días antes de la entrega en que se avisa que está por vencer. */
const DIAS_AVISO = 7;

type Alerta = "vencida" | "por-vencer" | null;

interface Fila {
  p: Proyecto;
  cliente: string;
  /** Días hasta la entrega (negativo si ya pasó). */
  faltan: number;
  alerta: Alerta;
}

function construirFilas(datos: DatosCRM): Fila[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e.nombre]));
  return datos.proyectos
    .map((p) => {
      const faltan = diasEntre(HOY, p.fechaEntrega);
      const activo = p.etapa !== "Entregado";
      const alerta: Alerta = !activo ? null : faltan < 0 ? "vencida" : faltan < DIAS_AVISO ? "por-vencer" : null;
      return { p, cliente: empresas.get(p.empresaId) ?? "Cliente sin nombre", faltan, alerta };
    })
    .sort((a, b) => (a.p.fechaEntrega < b.p.fechaEntrega ? -1 : a.p.fechaEntrega > b.p.fechaEntrega ? 1 : 0));
}

/** "Venció hace 3 días", "Vence hoy", "Vence en 5 días". */
function textoAlerta(f: Fila): string {
  if (f.faltan < 0) return f.faltan === -1 ? "Venció ayer" : `Venció hace ${-f.faltan} días`;
  if (f.faltan === 0) return "Vence hoy";
  if (f.faltan === 1) return "Vence mañana";
  return `Vence en ${f.faltan} días`;
}

// ─── Filtros ─────────────────────────────────────────────────────────────────

type Modo = "tablero" | "tabla";

interface Filtros {
  cliente: string;
  responsable: string;
  etapa: EtapaProyecto | "";
}

const SIN_FILTROS: Filtros = { cliente: "", responsable: "", etapa: "" };

const hayFiltros = (f: Filtros) => Object.values(f).some((v) => v !== "");

function aplicarFiltros(filas: Fila[], f: Filtros): Fila[] {
  return filas.filter(
    ({ p }) =>
      (!f.cliente || p.empresaId === f.cliente) &&
      (!f.responsable || p.responsable === f.responsable) &&
      (!f.etapa || p.etapa === f.etapa),
  );
}

// ─── Vista ───────────────────────────────────────────────────────────────────

export function VistaProyectos() {
  const { datos, carga, reintentar, restablecer } = useCRM();
  const router = useRouter();

  if (carga === "cargando") {
    return (
      <div role="status" aria-label="Cargando los proyectos" className="flex flex-col gap-6">
        <PageHeader title="Proyectos" description="Cargando…" />
        <div className="grid animate-pulse gap-4 md:grid-cols-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-card bg-surface p-12" />
          ))}
        </div>
        <div className="flex animate-pulse gap-4 overflow-hidden" aria-hidden>
          {config.etapasProyecto.map((e) => (
            <div key={e} className="flex w-column shrink-0 flex-col gap-3 rounded-card bg-surface p-3">
              <div className="h-chip w-1/2 rounded-pill bg-surface-sunken" />
              <div className="h-widget rounded-card bg-surface-sunken" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (carga === "error") {
    return (
      <>
        <PageHeader title="Proyectos" />
        <Card>
          <EmptyState
            icon={TriangleAlert}
            title="No se pudieron cargar tus proyectos"
            description="Los cambios guardados en este navegador no se pueden leer. Intenta de nuevo o vuelve a los datos de ejemplo (se pierden los cambios)."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={reintentar}>Reintentar</Button>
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

  if (datos.proyectos.length === 0) {
    return (
      <>
        <PageHeader title="Proyectos" description="Sin proyectos" />
        <Card>
          <EmptyState
            icon={FolderKanban}
            headingLevel={2}
            title="Todavía no tienes proyectos"
            description="Un proyecto aparece aquí cuando ganas una oportunidad: en Pipeline, márcala como ganada y deja activada la opción de crear el proyecto."
            action={
              <Button icon={KanbanSquare} onClick={() => router.push("/pipeline")}>
                Ir a Pipeline
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  return <Contenido datos={datos} />;
}

function Contenido({ datos }: { datos: DatosCRM }) {
  const { moverProyecto, restaurar } = useCRM();
  const { toast } = useToast();
  const router = useRouter();

  const [modo, setModo] = useState<Modo>("tablero");
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);

  const filas = useMemo(() => construirFilas(datos), [datos]);
  const porId = useMemo(() => new Map(filas.map((f) => [f.p.id, f])), [filas]);
  const filtradas = useMemo(() => aplicarFiltros(filas, filtros), [filas, filtros]);
  const filtrando = hayFiltros(filtros);

  // Indicadores (respetan los filtros)
  const activos = filtradas.filter((f) => f.p.etapa !== "Entregado");
  const mes = HOY.slice(0, 7);
  const delMes = filtradas.filter((f) => f.p.fechaEntrega.startsWith(mes));
  const entregadosMes = delMes.filter((f) => f.p.etapa === "Entregado").length;
  const vencidas = activos.filter((f) => f.alerta === "vencida").length;
  const porVencer = activos.filter((f) => f.alerta === "por-vencer").length;
  const valorEnCurso = activos.reduce((s, f) => s + f.p.valor, 0);
  const nombreMes = new Intl.DateTimeFormat("es-MX", { month: "long", timeZone: "UTC" }).format(
    new Date(`${HOY}T00:00:00Z`),
  );

  const clientes = [...new Map(filas.map((f) => [f.p.empresaId, f.cliente]))]
    .sort((a, b) => a[1].localeCompare(b[1], "es"))
    .map(([value, label]) => ({ value, label }));
  const responsables = [...new Set(filas.map((f) => f.p.responsable))].sort((a, b) => a.localeCompare(b, "es"));

  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => setFiltros((f) => ({ ...f, [k]: v }));

  const mover = (id: string, etapa: EtapaProyecto) => {
    const fila = porId.get(id);
    if (!fila || fila.p.etapa === etapa) return;
    const antes = datos;
    moverProyecto(id, etapa);
    toast({
      title: `${fila.p.nombre} pasó a ${etapa}`,
      description: etapa === "Entregado" ? "Avance al 100%" : undefined,
      action: { label: "Deshacer", onClick: () => restaurar(antes) },
    });
  };

  const abrirOrigen = (id: string) => {
    const fila = porId.get(id);
    if (!fila) return;
    if (fila.p.oportunidadId) router.push(rutaOportunidad(fila.p.oportunidadId));
    else toast({ title: "Sin oportunidad de origen", description: `${fila.p.nombre} no viene de una oportunidad del CRM.` });
  };

  return (
    <>
      <PageHeader title="Proyectos" description={`Trabajo vendido al ${fechaLarga(HOY).toLowerCase()}`} />

      <section aria-label="Resumen de proyectos" className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Proyectos activos"
          value={String(activos.length)}
          subtitle={`${plural(vencidas, "entrega vencida", "entregas vencidas")} · ${porVencer} por vencer`}
        />
        <StatCard
          label="Entregas de este mes"
          value={String(delMes.length)}
          subtitle={`${plural(entregadosMes, "entregado", "entregados")} en ${nombreMes}`}
        />
        <StatCard
          label="Valor en curso"
          value={formatoMoneda(valorEnCurso)}
          subtitle={filtrando ? "Proyectos activos, con los filtros aplicados" : "Suma de los proyectos activos"}
        />
      </section>

      <section aria-label="Filtros y vista" className="flex flex-col gap-4">
        <div className="grid items-end gap-3 sm:grid-cols-3">
          <Select
            label="Cliente"
            options={[{ value: "", label: "Todos" }, ...clientes]}
            value={filtros.cliente}
            onChange={(e) => set("cliente", e.target.value)}
          />
          <Select
            label="Responsable"
            options={[{ value: "", label: "Todos" }, ...responsables.map((r) => ({ value: r, label: r }))]}
            value={filtros.responsable}
            onChange={(e) => set("responsable", e.target.value)}
          />
          <Select
            label="Etapa"
            options={[{ value: "", label: "Todas" }, ...config.etapasProyecto.map((e) => ({ value: e, label: e }))]}
            value={filtros.etapa}
            onChange={(e) => set("etapa", e.target.value as EtapaProyecto | "")}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl<Modo>
            aria-label="Vista"
            options={[
              { value: "tablero", label: "Tablero" },
              { value: "tabla", label: "Tabla" },
            ]}
            value={modo}
            onValueChange={setModo}
          />
          {filtrando && (
            <Button variant="ghost" onClick={() => setFiltros(SIN_FILTROS)}>
              Limpiar filtros
            </Button>
          )}
        </div>
      </section>

      {filtradas.length === 0 ? (
        <Card>
          <EmptyState
            icon={SearchX}
            title="Ningún proyecto coincide"
            description="Cambia o quita los filtros para ver el resto de los proyectos."
            action={<Button onClick={() => setFiltros(SIN_FILTROS)}>Limpiar filtros</Button>}
          />
        </Card>
      ) : modo === "tablero" ? (
        <Tablero filas={filtradas} alMover={mover} alAbrir={abrirOrigen} />
      ) : (
        <Tabla filas={filtradas} alMover={mover} alAbrir={abrirOrigen} />
      )}
    </>
  );
}

// ─── Tablero ─────────────────────────────────────────────────────────────────

interface VistaProps {
  filas: Fila[];
  alMover: (id: string, etapa: EtapaProyecto) => void;
  alAbrir: (id: string) => void;
}

function Tablero({ filas, alMover, alAbrir }: VistaProps) {
  const columnas: KanbanColumn[] = config.etapasProyecto.map((e) => ({ id: e, title: e }));
  const tarjetas: KanbanDeal[] = filas.map((f) => ({
    id: f.p.id,
    stageId: f.p.etapa,
    title: f.p.nombre,
    company: `${f.cliente} · Avance ${f.p.avance}%`,
    amount: f.p.valor,
    nextStep:
      f.p.etapa === "Entregado"
        ? "Entregado"
        : f.alerta
          ? `Entrega · ${f.alerta === "por-vencer" ? "Por vencer: " : ""}${textoAlerta(f).toLowerCase()}`
          : "Entrega",
    due: fechaDiaMes(f.p.fechaEntrega),
    overdue: f.alerta === "vencida",
    owner: f.p.responsable,
  }));

  return (
    <section aria-label="Tablero" className="flex flex-col gap-3">
      <p className="text-caption text-text-muted">
        Arrastra una tarjeta a otra etapa (o Alt + flechas con el teclado). Clic en una tarjeta abre la oportunidad de
        origen.
      </p>
      <KanbanBoard
        label="Proyectos por etapa"
        columns={columnas}
        deals={tarjetas}
        onMoveDeal={(id, etapa) => alMover(id, etapa as EtapaProyecto)}
        onOpenDeal={alAbrir}
        emptyColumnLabel="Sin proyectos en esta etapa"
        columnMeta={(_, ds) => `${ds.length} · ${formatoMoneda(ds.reduce((s, d) => s + (d.amount ?? 0), 0))}`}
        moveInstructions="Alt + flecha izquierda o derecha para cambiar de etapa. Enter abre la oportunidad de origen."
        moveAnnouncement={(deal, col) => `${deal.title} pasó a ${col.title}.`}
      />
    </section>
  );
}

// ─── Tabla ───────────────────────────────────────────────────────────────────

function Tabla({ filas, alMover, alAbrir }: VistaProps) {
  const total = filas.reduce((s, f) => s + f.p.valor, 0);

  const columnas: RecordTableColumn<Fila>[] = [
    {
      id: "proyecto",
      header: "Proyecto",
      rowHeader: true,
      cell: (f) => (
        <span className="flex min-w-0 flex-col">
          <span className="text-body-strong">{f.p.nombre}</span>
          <span className="text-caption text-text-muted">{f.cliente}</span>
        </span>
      ),
    },
    {
      id: "etapa",
      header: "Etapa",
      cell: (f) => (
        <Select
          label={`Etapa de ${f.p.nombre}`}
          hideLabel
          options={config.etapasProyecto.map((e) => ({ value: e, label: e }))}
          value={f.p.etapa}
          onChange={(e) => alMover(f.p.id, e.target.value as EtapaProyecto)}
        />
      ),
    },
    {
      id: "valor",
      header: "Valor",
      align: "end",
      cell: (f) => <span className="tabular-nums">{formatoMoneda(f.p.valor)}</span>,
    },
    {
      id: "entrega",
      header: "Entrega",
      cell: (f) => (
        <span className="flex flex-col">
          <span className="whitespace-nowrap">{fechaDiaMes(f.p.fechaEntrega)}</span>
          {f.alerta === "vencida" ? (
            <span className="flex items-center gap-1 text-caption text-danger">
              <TriangleAlert aria-hidden className="h-icon-sm w-icon-sm" />
              {textoAlerta(f)}
            </span>
          ) : f.alerta === "por-vencer" ? (
            <span className="flex items-center gap-1 text-caption text-text">
              <TriangleAlert aria-hidden className="h-icon-sm w-icon-sm" />
              {textoAlerta(f)}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "avance",
      header: "Avance",
      align: "end",
      cell: (f) => <span className="tabular-nums">{f.p.avance}%</span>,
    },
    {
      id: "responsable",
      header: "Responsable",
      cell: (f) => (
        <span className="flex items-center gap-2">
          <Avatar name={f.p.responsable} decorative />
          {f.p.responsable}
        </span>
      ),
    },
    {
      id: "origen",
      header: "Oportunidad",
      cell: (f) =>
        f.p.oportunidadId ? (
          <IconButton
            icon={ArrowUpRight}
            size="sm"
            label={`Abrir la oportunidad de ${f.p.nombre}`}
            onClick={() => alAbrir(f.p.id)}
          />
        ) : (
          <span className="text-text-muted">Sin oportunidad</span>
        ),
    },
  ];

  return (
    <Card>
      <RecordTable
        caption={`Proyectos · ${plural(filas.length, "proyecto", "proyectos")} · ${formatoMoneda(total)}`}
        columns={columnas}
        rows={filas}
        getRowId={(f) => f.p.id}
        getRowLabel={(f) => f.p.nombre}
      />
    </Card>
  );
}
