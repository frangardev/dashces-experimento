"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderKanban, RefreshCw, SearchX, TriangleAlert, X } from "lucide-react";
import {
  Button,
  Card,
  CardFooter,
  EmptyState,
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
  type SelectOption,
} from "@dashces/ui";
import { config } from "@/lib/datos";
import { reintentarCarga, restablecerDatos, useCRM, type DatosCRM } from "@/lib/estado";
import { enlaceTexto } from "@/lib/estilos";
import { fechaCorta, fechaMedia, monto, plural } from "@/lib/formato";
import {
  DIAS_ALERTA_ENTREGA,
  FILTROS_INICIALES,
  filasProyectos,
  filtrar,
  hayFiltros,
  indicadores,
  moverEtapaProyecto,
  nombreCliente,
  restaurarProyecto,
  type FilaProyecto,
  type FiltrosProyectos,
} from "@/lib/proyectos";
import type { EtapaProyecto } from "@/lib/tipos";

const TITULO = "Proyectos";

type Vista = "tablero" | "tabla";

export function PaginaProyectos() {
  const crm = useCRM();

  if (crm.estado === "cargando") {
    return (
      <>
        <PageHeader title={TITULO} description="Cargando…" />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-card-inset-default py-10 text-label text-text-muted">
            Cargando tus proyectos…
          </p>
        </Card>
      </>
    );
  }

  if (crm.estado === "error") {
    return (
      <>
        <PageHeader title={TITULO} />
        <Card as="div" role="alert">
          <div className="flex flex-col items-start gap-4 px-card-inset-default py-10">
            <div className="flex flex-col gap-1">
              <h2 className="text-body-strong text-text">No se pudieron cargar tus proyectos</h2>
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

  return <Contenido datos={crm.datos} />;
}

// ── Textos ─────────────────────────────────────────────────────────────────

const ETAPAS = config.etapasProyecto;
const COLUMNAS: KanbanColumn[] = ETAPAS.map((etapa) => ({ id: etapa, title: etapa }));
const opcionesEtapa: SelectOption[] = ETAPAS.map((e) => ({ value: e, label: e }));

function opciones(todas: string, valores: readonly SelectOption[]): SelectOption[] {
  return [{ value: "", label: todas }, ...valores];
}

/** "Venció ayer", "Venció hace 3 días", "Vence hoy", "Vence mañana", "Vence en 5 días". */
function textoAlerta(fila: FilaProyecto): string | null {
  const d = fila.diasParaEntrega;
  if (fila.alerta === "vencida") return d === -1 ? "Venció ayer" : `Venció hace ${plural(-d, "día", "días")}`;
  if (fila.alerta === "proxima") {
    if (d === 0) return "Vence hoy";
    if (d === 1) return "Vence mañana";
    return `Vence en ${plural(d, "día", "días")}`;
  }
  return null;
}

/** Tarjeta del tablero: proyecto, cliente, valor, avance, entrega y responsable. */
function aTarjeta(fila: FilaProyecto): KanbanDeal {
  const { proyecto: p, alerta } = fila;
  const aviso = textoAlerta(fila);
  return {
    id: p.id,
    stageId: p.etapa,
    // La alerta va también en el nombre para que la anuncie el lector de pantalla.
    title: aviso ? `${p.nombre} · ${aviso}` : p.nombre,
    company: nombreCliente(fila),
    amount: p.valor,
    nextStep: `Avance ${p.avance}%`,
    // Vencida: la tarjeta antepone "Vencido:" y la marca en danger.
    due: alerta === "vencida" ? fechaCorta(p.fechaEntrega) : `Entrega ${fechaCorta(p.fechaEntrega)}`,
    overdue: alerta === "vencida",
    owner: p.responsable,
  };
}

function metaColumna(_: KanbanColumn, deals: KanbanDeal[]): string {
  const total = deals.reduce((suma, d) => suma + (d.amount ?? 0), 0);
  return `${plural(deals.length, "proyecto", "proyectos")} · ${monto(total)}`;
}

// ── Contenido ──────────────────────────────────────────────────────────────

function Contenido({ datos }: { datos: DatosCRM }) {
  const router = useRouter();
  const { toast } = useToast();
  const [vista, setVista] = useState<Vista>("tablero");
  const [filtros, setFiltros] = useState<FiltrosProyectos>(FILTROS_INICIALES);

  const cambiar = <K extends keyof FiltrosProyectos>(campo: K, valor: FiltrosProyectos[K]) =>
    setFiltros((previos) => ({ ...previos, [campo]: valor }));
  const quitarFiltros = () => setFiltros(FILTROS_INICIALES);

  const todas = filasProyectos(datos);
  const visibles = filtrar(todas, filtros);
  const filtrado = hayFiltros(filtros);
  const ind = indicadores(visibles);

  const clientes = [...new Map(todas.map((f) => [f.proyecto.empresaId, nombreCliente(f)])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1], "es"))
    .map(([value, label]) => ({ value, label }));
  const responsables = [...new Set(todas.map((f) => f.proyecto.responsable))]
    .sort((a, b) => a.localeCompare(b, "es"))
    .map((r) => ({ value: r, label: r }));

  function nombreDe(id: string): string {
    return todas.find((f) => f.proyecto.id === id)?.proyecto.nombre ?? "El proyecto";
  }

  function mover(id: string, etapa: string) {
    const respaldo = moverEtapaProyecto(id, etapa as EtapaProyecto);
    if (!respaldo) return;
    toast({
      title: `${nombreDe(id)} pasó a ${etapa}`,
      description: etapa === "Entregado" ? "Avance: 100%" : undefined,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurarProyecto(respaldo) },
    });
  }

  function abrirOportunidad(id: string) {
    const fila = todas.find((f) => f.proyecto.id === id);
    if (fila?.proyecto.oportunidadId) {
      router.push(`/oportunidades/${fila.proyecto.oportunidadId}`);
    } else {
      toast({
        title: "Este proyecto no tiene oportunidad de origen",
        description: "Se registró sin venir de una oportunidad del pipeline.",
      });
    }
  }

  if (todas.length === 0) {
    return (
      <>
        <PageHeader title={TITULO} description="Sigue el trabajo después de ganar una venta." />
        <Card as="div">
          <EmptyState
            icon={FolderKanban}
            title="Todavía no tienes proyectos"
            description="Un proyecto aparece aquí cuando ganas una oportunidad en el Pipeline: nace en Arranque con el valor final y la fecha de entrega que acordaste."
            action={<Button onClick={() => router.push("/pipeline")}>Ir a Pipeline</Button>}
          />
        </Card>
      </>
    );
  }

  const descripcion = [
    filtrado
      ? `${visibles.length.toLocaleString("es-MX")} de ${plural(todas.length, "proyecto", "proyectos")}`
      : plural(todas.length, "proyecto", "proyectos"),
    ind.alertas ? `${plural(ind.alertas, "entrega", "entregas")} por atender` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const vacioFiltros = (
    <EmptyState
      size="compact"
      icon={SearchX}
      title="Ningún proyecto coincide"
      description="Prueba con otro filtro o quítalos para ver todos tus proyectos."
      action={
        <Button variant="ghost" icon={X} onClick={quitarFiltros}>
          Quitar filtros
        </Button>
      }
    />
  );

  const columnasTablero = filtros.etapa ? COLUMNAS.filter((c) => c.id === filtros.etapa) : COLUMNAS;

  return (
    <>
      <PageHeader title={TITULO} description={descripcion} />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Proyectos activos"
          value={ind.activos.toLocaleString("es-MX")}
          subtitle={
            ind.vencidos
              ? `${plural(ind.vencidos, "entrega vencida", "entregas vencidas")}`
              : ind.alertas
                ? `${plural(ind.alertas, "entrega", "entregas")} en menos de ${DIAS_ALERTA_ENTREGA} días`
                : "sin entregas por vencer"
          }
        />
        <StatCard
          label="Entregas de este mes"
          value={ind.entregasMes.toLocaleString("es-MX")}
          subtitle={`${plural(ind.entregadosMes, "entregado", "entregados")} · ${plural(
            ind.entregasMes - ind.entregadosMes,
            "pendiente",
            "pendientes",
          )}`}
        />
        <StatCard
          label="Valor en curso"
          value={monto(ind.valorEnCurso)}
          subtitle={filtrado ? "con los filtros aplicados" : "suma de proyectos sin entregar"}
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <Select
          label="Cliente"
          hideLabel
          options={opciones("Todos los clientes", clientes)}
          value={filtros.cliente}
          onChange={(e) => cambiar("cliente", e.target.value)}
        />
        <Select
          label="Responsable"
          hideLabel
          options={opciones("Todos los responsables", responsables)}
          value={filtros.responsable}
          onChange={(e) => cambiar("responsable", e.target.value)}
        />
        <Select
          label="Etapa"
          hideLabel
          options={opciones("Todas las etapas", opcionesEtapa)}
          value={filtros.etapa}
          onChange={(e) => cambiar("etapa", e.target.value as EtapaProyecto | "")}
        />
        {filtrado && (
          <Button variant="ghost" icon={X} onClick={quitarFiltros}>
            Quitar filtros
          </Button>
        )}
        <div className="ml-auto">
          <SegmentedControl<Vista>
            aria-label="Vista"
            value={vista}
            onValueChange={setVista}
            options={[
              { value: "tablero", label: "Tablero" },
              { value: "tabla", label: "Tabla" },
            ]}
          />
        </div>
      </div>

      {vista === "tablero" ? (
        visibles.length === 0 ? (
          <Card as="div">{vacioFiltros}</Card>
        ) : (
          <div className="flex flex-col gap-4">
            <KanbanBoard
              label="Proyectos por etapa"
              columns={columnasTablero}
              deals={visibles.map(aTarjeta)}
              onMoveDeal={mover}
              onOpenDeal={abrirOportunidad}
              emptyColumnLabel="Sin proyectos en esta etapa"
              columnMeta={metaColumna}
              moveAnnouncement={(deal, columna) => `${nombreDe(deal.id)} pasó a ${columna.title}.`}
            />
            <p className="text-caption text-text-muted">
              Arrastra una tarjeta para cambiarla de etapa, o con el teclado: Alt + flecha izquierda o derecha. Abre
              una tarjeta para ver la oportunidad de origen. Se avisa cuando la entrega vence en menos de{" "}
              {plural(DIAS_ALERTA_ENTREGA, "día", "días")} o ya venció.
            </p>
          </div>
        )
      ) : (
        <TablaProyectos
          filas={visibles}
          total={todas.length}
          vacio={filtrado ? vacioFiltros : undefined}
          onMover={mover}
        />
      )}
    </>
  );
}

// ── Tabla ──────────────────────────────────────────────────────────────────

interface PropsTabla {
  filas: FilaProyecto[];
  total: number;
  vacio?: ReactNode;
  onMover: (id: string, etapa: string) => void;
}

function Entrega({ fila }: { fila: FilaProyecto }) {
  const aviso = textoAlerta(fila);
  return (
    <span className="block">
      {fechaMedia(fila.proyecto.fechaEntrega)}
      {fila.alerta === "vencida" ? (
        <span className="flex items-center gap-1 text-caption text-danger">
          <TriangleAlert aria-hidden className="size-3" />
          {aviso}
        </span>
      ) : fila.alerta === "proxima" ? (
        <span className="flex items-center gap-1 text-caption text-text">
          <TriangleAlert aria-hidden className="size-3" />
          {aviso}
        </span>
      ) : (
        <span className="block text-caption text-text-muted">
          {fila.proyecto.etapa === "Entregado" ? "Entregado" : `En ${plural(fila.diasParaEntrega, "día", "días")}`}
        </span>
      )}
    </span>
  );
}

function TablaProyectos({ filas, total, vacio, onMover }: PropsTabla) {
  const suma = filas.reduce((s, f) => s + f.proyecto.valor, 0);

  const columnas: RecordTableColumn<FilaProyecto>[] = [
    {
      id: "proyecto",
      header: "Proyecto",
      rowHeader: true,
      cell: (f) => f.proyecto.nombre,
    },
    { id: "cliente", header: "Cliente", cell: (f) => nombreCliente(f) },
    {
      id: "etapa",
      header: "Etapa",
      cell: (f) => (
        <Select
          label={`Etapa de ${f.proyecto.nombre}`}
          hideLabel
          options={opcionesEtapa}
          value={f.proyecto.etapa}
          onChange={(e) => onMover(f.proyecto.id, e.target.value)}
        />
      ),
    },
    { id: "valor", header: "Valor", align: "end", cell: (f) => monto(f.proyecto.valor) },
    { id: "entrega", header: "Entrega", cell: (f) => <Entrega fila={f} /> },
    { id: "avance", header: "Avance", align: "end", cell: (f) => `${f.proyecto.avance}%` },
    {
      id: "responsable",
      header: "Responsable",
      cell: (f) => <span className="text-text-muted">{f.proyecto.responsable}</span>,
    },
    {
      id: "origen",
      header: "Origen",
      cell: (f) =>
        f.proyecto.oportunidadId ? (
          <Link
            href={`/oportunidades/${f.proyecto.oportunidadId}`}
            className={enlaceTexto}
            aria-label={`Abrir la oportunidad de ${f.proyecto.nombre}`}
          >
            Ver oportunidad
          </Link>
        ) : (
          <span className="text-text-muted">Sin oportunidad</span>
        ),
    },
  ];

  return (
    <Card aria-label="Proyectos">
      <RecordTable
        caption="Proyectos"
        rows={filas}
        getRowId={(f) => f.proyecto.id}
        getRowLabel={(f) => f.proyecto.nombre}
        columns={columnas}
        empty={vacio ?? "No hay proyectos que mostrar."}
      />
      <CardFooter>
        <span role="status">
          {filas.length === total
            ? plural(total, "proyecto", "proyectos")
            : `Mostrando ${filas.length.toLocaleString("es-MX")} de ${plural(total, "proyecto", "proyectos")}`}
          {filas.length > 0 ? ` · ${monto(suma)}` : ""}
        </span>
      </CardFooter>
    </Card>
  );
}
