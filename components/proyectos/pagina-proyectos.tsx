"use client";

// Página Proyectos: el trabajo después de ganar una venta, por etapa (tablero) o en tabla.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  KanbanBoard,
  PageHeader,
  SegmentedControl,
  Select,
  StatCard,
  useToast,
  type KanbanColumn,
  type KanbanDeal,
} from "@dashces/ui";
import { FolderKanban, LoaderCircle, SearchX } from "lucide-react";
import { config, HOY } from "@/lib/datos";
import { useCrm } from "@/lib/estado";
import { rutaOportunidad } from "@/lib/consultas";
import { formatoMonto, plural } from "@/lib/formato";
import {
  alertaDe,
  esEtapaProyecto,
  fechaEntrega,
  filtrarPorEtapa,
  filtrarPorPersona,
  FILTROS_VACIOS,
  hayFiltros,
  indicadores,
  moverProyecto,
  ordenar,
  responsablesDe,
  restaurarProyecto,
  textoAlerta,
  type FiltrosProyectos,
  type VistaProyectos,
} from "@/lib/proyectos";
import type { Proyecto } from "@/lib/tipos";
import { EnlaceAccion } from "@/components/enlace";
import { TablaProyectos } from "@/components/proyectos/tabla-proyectos";

const COLUMNAS: KanbanColumn[] = config.etapasProyecto.map((e) => ({ id: e, title: e }));

const OPCIONES_VISTA = [
  { value: "tablero" as const, label: "Tablero" },
  { value: "tabla" as const, label: "Tabla" },
];

const INSTRUCCIONES =
  "Arrastra una tarjeta a otra etapa para moverla. Clic en la tarjeta abre la oportunidad de origen.";

/** Quita " · Cliente" del nombre cuando ya se muestra el cliente debajo. */
function sinCliente(nombre: string, cliente: string): string {
  const sufijo = ` · ${cliente}`;
  return cliente && nombre.endsWith(sufijo) ? nombre.slice(0, -sufijo.length) : nombre;
}

function Cargando() {
  return (
    <>
      <PageHeader title="Proyectos" />
      <Card as="div" aria-busy="true">
        <p role="status" className="flex items-center gap-3 px-5 py-10 text-label text-text-muted">
          <LoaderCircle
            aria-hidden
            strokeWidth={1.5}
            className="size-icon animate-spin motion-reduce:animate-none"
          />
          Cargando tus proyectos…
        </p>
      </Card>
    </>
  );
}

export function PaginaProyectos() {
  const { estado, datos, actualizar, reintentar, restablecer } = useCrm();
  const { toast } = useToast();
  const router = useRouter();

  const [vista, setVista] = useState<VistaProyectos>("tablero");
  const [filtros, setFiltros] = useState<FiltrosProyectos>(FILTROS_VACIOS);

  const empresas = useMemo(() => new Map(datos.empresas.map((e) => [e.id, e])), [datos.empresas]);
  const porId = useMemo(() => new Map(datos.proyectos.map((p) => [p.id, p])), [datos.proyectos]);

  const cliente = (p: Proyecto) => empresas.get(p.empresaId)?.nombre ?? "Cliente sin nombre";

  const opcionesCliente = useMemo(() => {
    const ids = [...new Set(datos.proyectos.map((p) => p.empresaId))];
    return ids
      .map((id) => ({ value: id, label: empresas.get(id)?.nombre ?? "Cliente sin nombre" }))
      .sort((a, b) => a.label.localeCompare(b.label, config.locale));
  }, [datos.proyectos, empresas]);

  const listaResponsables = useMemo(() => responsablesDe(datos.proyectos), [datos.proyectos]);

  const dePersona = useMemo(() => filtrarPorPersona(datos.proyectos, filtros), [datos.proyectos, filtros]);
  const visibles = useMemo(() => ordenar(filtrarPorEtapa(dePersona, filtros)), [dePersona, filtros]);
  const resumen = useMemo(() => indicadores(dePersona, HOY), [dePersona]);

  const tarjetas: KanbanDeal[] = useMemo(
    () =>
      visibles.map((p) => {
        const nombreCliente = empresas.get(p.empresaId)?.nombre ?? "Cliente sin nombre";
        const alerta = alertaDe(p, HOY);
        const entregado = p.etapa === "Entregado";
        return {
          id: p.id,
          stageId: p.etapa,
          title: sinCliente(p.nombre, nombreCliente),
          company: nombreCliente,
          amount: p.valor,
          currency: config.moneda,
          nextStep: entregado ? "Entregado" : `${p.avance}% de avance`,
          due: alerta
            ? alerta.tipo === "vencida"
              ? fechaEntrega(p.fechaEntrega, HOY)
              : `${textoAlerta(alerta)} · ${fechaEntrega(p.fechaEntrega, HOY)}`
            : `Entrega ${fechaEntrega(p.fechaEntrega, HOY)}`,
          overdue: alerta?.tipo === "vencida",
          owner: p.responsable || undefined,
        };
      }),
    [visibles, empresas],
  );

  if (estado === "cargando") return <Cargando />;

  if (estado === "error") {
    return (
      <>
        <PageHeader title="Proyectos" />
        <Card role="alert">
          <CardHeader variant="title" title="No pudimos cargar tus proyectos" />
          <div className="flex flex-col gap-4 px-5 pb-5">
            <p className="text-label text-text-muted">
              Los datos guardados en este navegador no se pudieron leer. Vuelve a intentarlo o
              restablece los datos de ejemplo; esto borra los cambios que hayas hecho.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={reintentar}>Reintentar</Button>
              <Button variant="secondary" onClick={restablecer}>
                Restablecer datos
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  // Sin proyectos: nacen al ganar una oportunidad.
  if (datos.proyectos.length === 0) {
    return (
      <>
        <PageHeader title="Proyectos" description="0 proyectos" />
        <Card as="div">
          <EmptyState
            icon={FolderKanban}
            title="Todavía no hay proyectos"
            description="Un proyecto aparece aquí cuando ganas una oportunidad: al marcarla como Ganada en Pipeline eliges la fecha de entrega y el proyecto empieza en Arranque."
            action={<EnlaceAccion href="/pipeline">Ir a Pipeline</EnlaceAccion>}
          />
        </Card>
      </>
    );
  }

  // ── Acciones ──────────────────────────────────────────────────────────────

  function mover(id: string, destino: string) {
    const p = porId.get(id);
    if (!p || !esEtapaProyecto(destino) || p.etapa === destino) return;
    actualizar((d) => moverProyecto(d, id, destino));
    toast({
      title: `Pasó a ${destino}`,
      description: `${cliente(p)}${destino === "Entregado" ? " · avance al 100%" : ""}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => actualizar((d) => restaurarProyecto(d, p)) },
    });
  }

  function abrirOrigen(id: string) {
    const p = porId.get(id);
    if (!p) return;
    if (p.oportunidadId) {
      router.push(rutaOportunidad(p.oportunidadId));
    } else {
      toast({
        title: "Este proyecto no tiene oportunidad de origen",
        description: `${p.nombre} se registró sin pasar por el pipeline.`,
      });
    }
  }

  function cambiarFiltro<K extends keyof FiltrosProyectos>(campo: K, valor: FiltrosProyectos[K]) {
    setFiltros((f) => ({ ...f, [campo]: valor }));
  }

  // ── Vista ─────────────────────────────────────────────────────────────────

  const conFiltros = hayFiltros(filtros);

  const quitarFiltros = (
    <Button variant="ghost" onClick={() => setFiltros(FILTROS_VACIOS)}>
      Quitar filtros
    </Button>
  );

  const vacioFiltrado = (
    <EmptyState
      size="compact"
      icon={SearchX}
      title="Ningún proyecto coincide"
      description="Prueba con otro cliente, responsable o etapa."
      action={quitarFiltros}
    />
  );

  const alertas = [
    resumen.vencidos > 0 ? plural(resumen.vencidos, "vencido", "vencidos") : null,
    resumen.proximos > 0
      ? `${plural(resumen.proximos, "vence", "vencen")} en menos de 7 días`
      : null,
  ].filter(Boolean);

  return (
    <>
      <PageHeader
        title="Proyectos"
        description={`El trabajo después de ganar una venta${conFiltros ? " · con filtros" : ""}`}
        actions={
          <SegmentedControl<VistaProyectos>
            aria-label="Vista"
            options={OPCIONES_VISTA}
            value={vista}
            onValueChange={setVista}
          />
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Proyectos activos"
          value={String(resumen.activos)}
          subtitle={alertas.length > 0 ? alertas.join(" · ") : "ninguna entrega en riesgo"}
        />
        <StatCard
          label="Entregas de este mes"
          value={String(resumen.entregasMes)}
          subtitle={`${plural(resumen.entregadosMes, "entregado", "entregados")} · ${plural(
            resumen.entregasMes - resumen.entregadosMes,
            "pendiente",
            "pendientes",
          )}`}
        />
        <StatCard
          label="Valor en curso"
          value={formatoMonto(resumen.valorEnCurso)}
          subtitle={`en ${plural(resumen.activos, "proyecto activo", "proyectos activos")}`}
        />
      </div>

      <Card as="div">
        <div className="flex flex-col gap-4 px-card-inset-default pt-5 pb-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              label="Cliente"
              hideLabel
              value={filtros.cliente}
              onChange={(e) => cambiarFiltro("cliente", e.target.value)}
              options={[{ value: "", label: "Todos los clientes" }, ...opcionesCliente]}
            />
            <Select
              label="Responsable"
              hideLabel
              value={filtros.responsable}
              onChange={(e) => cambiarFiltro("responsable", e.target.value)}
              options={[
                { value: "", label: "Todos los responsables" },
                ...listaResponsables.map((r) => ({ value: r, label: r })),
              ]}
            />
            <Select
              label="Etapa"
              hideLabel
              value={filtros.etapa}
              onChange={(e) => cambiarFiltro("etapa", e.target.value)}
              options={[
                { value: "", label: "Todas las etapas" },
                ...config.etapasProyecto.map((e) => ({ value: e, label: e })),
              ]}
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p role="status" className="text-label text-text-muted">
              Mostrando {visibles.length} de {plural(datos.proyectos.length, "proyecto", "proyectos")}
            </p>
            {conFiltros && (
              <Button variant="ghost" size="sm" onClick={() => setFiltros(FILTROS_VACIOS)}>
                Quitar filtros
              </Button>
            )}
          </div>
        </div>
        {vista === "tabla" && (
          <TablaProyectos
            filas={visibles}
            cliente={cliente}
            hoy={HOY}
            alMover={mover}
            vacio={vacioFiltrado}
          />
        )}
      </Card>

      {vista === "tablero" &&
        (visibles.length === 0 ? (
          <Card as="div">{vacioFiltrado}</Card>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-label text-text-muted">{INSTRUCCIONES}</p>
            <KanbanBoard
              label="Proyectos por etapa"
              columns={COLUMNAS}
              deals={tarjetas}
              onMoveDeal={mover}
              onOpenDeal={abrirOrigen}
              emptyColumnLabel="Sin proyectos en esta etapa"
              columnMeta={(_, deals) =>
                `${plural(deals.length, "proyecto", "proyectos")} · ${formatoMonto(
                  deals.reduce((s, d) => s + (d.amount ?? 0), 0),
                )}`
              }
              moveInstructions="Alt + flecha izquierda o derecha para cambiar de etapa. Enter abre la oportunidad de origen."
              moveAnnouncement={(deal, columna) => `${deal.title} de ${deal.company} pasó a ${columna.title}.`}
            />
          </div>
        ))}
    </>
  );
}
