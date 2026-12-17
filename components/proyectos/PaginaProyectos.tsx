"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Ellipsis, FolderKanban, SearchX, SquareKanban, TriangleAlert } from "lucide-react";
import {
  Avatar,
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
} from "@dashces/ui";
import { HOY, config } from "@/lib/datos";
import { reintentarCarga, restablecerDatos, useCrm, type DatosCrm } from "@/lib/estado";
import { alertaEntrega, diasParaEntrega, moverProyecto } from "@/lib/crm";
import { fechaCorta, vencimientoRelativo } from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import type { EtapaProyecto, Proyecto } from "@/lib/tipos";
import { AccionesProyecto } from "@/components/proyectos/AccionesProyecto";

// ---------- filtros ----------

type Vista = "tablero" | "tabla";

interface Filtros {
  cliente: string;
  responsable: string;
  etapa: string;
}

const SIN_FILTROS: Filtros = { cliente: "", responsable: "", etapa: "" };

const VISTAS: { value: Vista; label: string }[] = [
  { value: "tablero", label: "Tablero" },
  { value: "tabla", label: "Tabla" },
];

const COLUMNAS: KanbanColumn[] = config.etapasProyecto.map((etapa) => ({ id: etapa, title: etapa }));

const ORDEN_ETAPA = new Map(config.etapasProyecto.map((e, i) => [e, i]));

/** "Venció hace 3 días", "Vence hoy", "Vence en 4 días". */
function textoAlerta(p: Proyecto): string {
  const dias = diasParaEntrega(p);
  if (dias < 0) return dias === -1 ? "Venció ayer" : `Venció hace ${-dias} días`;
  if (dias === 0) return "Vence hoy";
  if (dias === 1) return "Vence mañana";
  return `Vence en ${dias} días`;
}

// ---------- página ----------

export function PaginaProyectos() {
  const { estado } = useCrm();

  if (estado.estado === "cargando") {
    return (
      <>
        <PageHeader title="Proyectos" description="Cargando…" />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-5 py-10 text-center text-body text-text-muted">
            Cargando proyectos…
          </p>
        </Card>
      </>
    );
  }

  if (estado.estado === "error") {
    return (
      <>
        <PageHeader title="Proyectos" />
        <Card as="div">
          <div role="alert">
            <EmptyState
              icon={TriangleAlert}
              title="No se pudieron cargar tus proyectos"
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

  return <ContenidoProyectos datos={estado.datos} />;
}

function ContenidoProyectos({ datos }: { datos: DatosCrm }) {
  const router = useRouter();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();

  const [vista, setVista] = useState<Vista>("tablero");
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const [menuId, setMenuId] = useState<string | null>(null);
  const menu = menuId ? (datos.proyectos.find((p) => p.id === menuId) ?? null) : null;

  const filtrar = (campo: keyof Filtros) => (valor: string) => setFiltros((f) => ({ ...f, [campo]: valor }));
  const hayFiltros = Object.values(filtros).some(Boolean);
  const quitarFiltros = () => setFiltros(SIN_FILTROS);

  const empresas = useMemo(() => new Map(datos.empresas.map((e) => [e.id, e.nombre])), [datos.empresas]);
  const cliente = (p: Proyecto) => empresas.get(p.empresaId) ?? "Cliente sin nombre";

  const opciones = useMemo(() => {
    const unicos = (pares: [string, string][]) =>
      [...new Map(pares).entries()]
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.label.localeCompare(b.label, "es"));
    return {
      cliente: unicos(datos.proyectos.map((p) => [p.empresaId, empresas.get(p.empresaId) ?? p.empresaId])),
      responsable: unicos(datos.proyectos.map((p) => [p.responsable, p.responsable])),
      etapa: config.etapasProyecto.map((e) => ({ value: e, label: e })),
    };
  }, [datos.proyectos, empresas]);

  const todos = datos.proyectos;
  const filtrados = todos
    .filter(
      (p) =>
        (!filtros.cliente || p.empresaId === filtros.cliente) &&
        (!filtros.responsable || p.responsable === filtros.responsable) &&
        (!filtros.etapa || p.etapa === filtros.etapa),
    )
    .sort(
      (a, b) =>
        (ORDEN_ETAPA.get(a.etapa) ?? 0) - (ORDEN_ETAPA.get(b.etapa) ?? 0) || a.fechaEntrega.localeCompare(b.fechaEntrega),
    );

  // ---------- indicadores ----------

  const mes = HOY.slice(0, 7);
  const activos = filtrados.filter((p) => p.etapa !== "Entregado");
  const delMes = filtrados.filter((p) => p.fechaEntrega.slice(0, 7) === mes);
  const entregadosDelMes = delMes.filter((p) => p.etapa === "Entregado").length;
  const valorEnCurso = activos.reduce((s, p) => s + p.valor, 0);
  const vencidos = activos.filter((p) => alertaEntrega(p) === "vencida").length;
  const proximos = activos.filter((p) => alertaEntrega(p) === "proxima").length;
  const nombreMes = new Intl.DateTimeFormat("es-MX", { month: "long", timeZone: "UTC" }).format(new Date(`${HOY}T00:00:00Z`));
  const deFiltro = hayFiltros ? " · con filtros" : "";

  // ---------- acciones ----------

  const mover = (id: string, etapa: string) => {
    const p = datos.proyectos.find((x) => x.id === id);
    if (!p || p.etapa === etapa) return;
    const destino = etapa as EtapaProyecto;
    const previo = datos;
    actualizar((d) => moverProyecto(d, id, destino));
    toast({
      title: `Movido a ${destino}`,
      description: destino === "Entregado" ? `${p.nombre} · avance al 100%` : p.nombre,
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
  };

  const abrirMenu = (id: string) => setMenuId(id);

  const abrirOportunidad = (oportunidadId: string) => {
    setMenuId(null);
    router.push(`/oportunidades/${oportunidadId}`);
  };

  // ---------- tablero ----------

  const tarjetas: KanbanDeal[] = filtrados.map((p) => {
    const alerta = alertaEntrega(p);
    return {
      id: p.id,
      stageId: p.etapa,
      title: p.nombre,
      company: `${cliente(p)} · ${p.avance}% de avance`,
      amount: p.valor,
      nextStep: p.etapa === "Entregado" ? "Entregado" : alerta === "proxima" ? `Entregar · ${textoAlerta(p).toLowerCase()}` : "Entregar",
      due: alerta === "vencida" ? vencimientoRelativo(p.fechaEntrega, HOY) : fechaCorta(p.fechaEntrega),
      overdue: alerta === "vencida",
      owner: p.responsable,
    };
  });

  // ---------- tabla ----------

  const columnas: RecordTableColumn<Proyecto>[] = [
    {
      id: "proyecto",
      header: "Proyecto",
      rowHeader: true,
      cell: (p) => <span className="text-body-strong">{p.nombre}</span>,
    },
    { id: "cliente", header: "Cliente", cell: (p) => cliente(p) },
    { id: "etapa", header: "Etapa", cell: (p) => p.etapa },
    {
      id: "entrega",
      header: "Entrega",
      cell: (p) => {
        const alerta = alertaEntrega(p);
        return (
          <span className="flex flex-col">
            {fechaCorta(p.fechaEntrega)}
            {alerta === "vencida" && (
              <span className="flex items-center gap-1 text-caption text-danger">
                <TriangleAlert aria-hidden className="h-icon-sm w-icon-sm" />
                {textoAlerta(p)}
              </span>
            )}
            {alerta === "proxima" && (
              <span className="flex items-center gap-1 text-caption text-text-muted">
                <Clock aria-hidden className="h-icon-sm w-icon-sm" />
                {textoAlerta(p)}
              </span>
            )}
          </span>
        );
      },
    },
    {
      id: "avance",
      header: "Avance",
      align: "end",
      cell: (p) => <span className="tabular-nums">{p.avance}%</span>,
    },
    {
      id: "responsable",
      header: "Responsable",
      cell: (p) => (
        <span className="flex items-center gap-3">
          <Avatar name={p.responsable} decorative />
          {p.responsable}
        </span>
      ),
    },
    { id: "valor", header: "Valor", align: "end", cell: (p) => <span className="tabular-nums">{moneda(p.valor)}</span> },
  ];

  // ---------- render ----------

  const sinProyectos = todos.length === 0;

  return (
    <>
      <PageHeader
        title="Proyectos"
        description="El trabajo que sigue después de ganar una venta, por etapa de entrega."
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Proyectos activos"
          value={activos.length}
          subtitle={`${plural(vencidos, "vencido")} · ${plural(proximos, "vence", "vencen")} en menos de 7 días${deFiltro}`}
        />
        <StatCard
          label="Entregas de este mes"
          value={delMes.length}
          subtitle={`${plural(entregadosDelMes, "entregado")} en ${nombreMes}${deFiltro}`}
        />
        <StatCard
          label="Valor en curso"
          value={moneda(valorEnCurso)}
          subtitle={`en ${plural(activos.length, "proyecto")} sin entregar${deFiltro}`}
        />
      </div>

      {sinProyectos ? (
        <Card as="div">
          <EmptyState
            icon={FolderKanban}
            title="Todavía no tienes proyectos"
            description="Un proyecto aparece aquí cuando ganas una oportunidad: al marcarla como ganada en el Pipeline puedes crear su proyecto con la fecha de entrega."
            action={
              <Button variant="secondary" icon={SquareKanban} onClick={() => router.push("/pipeline")}>
                Ir al Pipeline
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Card as="div">
            <div className="flex flex-wrap items-end justify-between gap-3 px-card-inset-default pt-5 pb-5">
              <div className="flex flex-wrap items-end gap-3">
                <Select
                  label="Cliente"
                  hideLabel
                  options={[{ value: "", label: "Todos los clientes" }, ...opciones.cliente]}
                  value={filtros.cliente}
                  onChange={(ev) => filtrar("cliente")(ev.target.value)}
                />
                <Select
                  label="Responsable"
                  hideLabel
                  options={[{ value: "", label: "Todos los responsables" }, ...opciones.responsable]}
                  value={filtros.responsable}
                  onChange={(ev) => filtrar("responsable")(ev.target.value)}
                />
                <Select
                  label="Etapa"
                  hideLabel
                  options={[{ value: "", label: "Todas las etapas" }, ...opciones.etapa]}
                  value={filtros.etapa}
                  onChange={(ev) => filtrar("etapa")(ev.target.value)}
                />
              </div>
              <SegmentedControl aria-label="Vista" options={VISTAS} value={vista} onValueChange={setVista} />
            </div>
            {hayFiltros && (
              <CardFooter>
                <span role="status">{`Mostrando ${filtrados.length} de ${todos.length} proyectos`}</span>
                <Button variant="ghost" size="sm" onClick={quitarFiltros}>
                  Quitar filtros
                </Button>
              </CardFooter>
            )}
          </Card>

          {vista === "tablero" && (
            <section aria-label="Tablero" className="flex flex-col gap-4">
              {hayFiltros && filtrados.length === 0 && (
                <Card as="div">
                  <EmptyState
                    size="compact"
                    icon={SearchX}
                    title="Ningún proyecto coincide"
                    description="Prueba con otro filtro o quítalos para ver todos tus proyectos."
                    action={
                      <Button variant="ghost" onClick={quitarFiltros}>
                        Quitar filtros
                      </Button>
                    }
                  />
                </Card>
              )}
              <KanbanBoard
                label="Proyectos por etapa"
                columns={COLUMNAS}
                deals={tarjetas}
                onMoveDeal={mover}
                onOpenDeal={abrirMenu}
                emptyColumnLabel={hayFiltros ? "Ninguno coincide con los filtros" : "Sin proyectos en esta etapa"}
                columnMeta={(_, deals) =>
                  `${plural(deals.length, "proyecto")} · ${moneda(deals.reduce((s, d) => s + (d.amount ?? 0), 0))}`
                }
                moveInstructions="Alt + flecha izquierda o derecha para cambiar de etapa. Enter para ver sus acciones."
                moveAnnouncement={(deal, column) => `${deal.title} pasó a ${column.title}.`}
              />
              <p className="text-caption text-text-muted">
                Arrastra una tarjeta para cambiar su etapa. Clic en una tarjeta para moverla o abrir la oportunidad de
                origen. Se marcan las entregas vencidas y las que vencen en menos de 7 días.
              </p>
            </section>
          )}

          {vista === "tabla" && (
            <Card as="div">
              <RecordTable
                caption="Proyectos"
                columns={columnas}
                rows={filtrados}
                getRowId={(p) => p.id}
                getRowLabel={(p) => p.nombre}
                rowAction={{ icon: Ellipsis, label: (p) => `Acciones de ${p.nombre}`, onAction: (p) => setMenuId(p.id) }}
                empty={
                  <EmptyState
                    size="compact"
                    icon={SearchX}
                    title="Ningún proyecto coincide"
                    description="Prueba con otro filtro o quítalos."
                    action={
                      <Button variant="ghost" onClick={quitarFiltros}>
                        Quitar filtros
                      </Button>
                    }
                  />
                }
              />
              {filtrados.length > 0 && (
                <CardFooter>
                  <span>
                    {plural(filtrados.length, "proyecto")} ·{" "}
                    <strong className="text-text">{moneda(filtrados.reduce((s, p) => s + p.valor, 0))}</strong>
                  </span>
                </CardFooter>
              )}
            </Card>
          )}
        </>
      )}

      <AccionesProyecto
        proyecto={menu}
        cliente={menu ? cliente(menu) : ""}
        onCerrar={() => setMenuId(null)}
        onMover={mover}
        onAbrirOportunidad={abrirOportunidad}
      />
    </>
  );
}
