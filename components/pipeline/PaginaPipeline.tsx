"use client";

import { useMemo, useState, type DragEvent, type MouseEvent as ReactMouseEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, CircleX, Handshake, Plus, SearchX, SquareKanban, Trophy, TriangleAlert } from "lucide-react";
import {
  Button,
  Card,
  CardFooter,
  EmptyState,
  FilterTabs,
  KanbanBoard,
  PageHeader,
  RecordTable,
  SearchInput,
  Select,
  StatCard,
  useToast,
  type KanbanColumn,
  type KanbanDeal,
  type RecordTableColumn,
} from "@dashces/ui";
import { HOY, config } from "@/lib/datos";
import { reintentarCarga, restablecerDatos, useCrm, type DatosCrm } from "@/lib/estado";
import {
  diasEnEtapa,
  diasSinActividad,
  estaEstancada,
  moverOportunidad,
  ordenarTareas,
  tituloConVerbo,
} from "@/lib/crm";
import { fechaCorta, vencimientoRelativo } from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import type { EtapaAbierta, Oportunidad, Tarea } from "@/lib/tipos";
import { Enlace } from "@/components/Enlace";
import { usePanelNuevo } from "@/components/PanelNuevo";
import { CerrarOportunidad, type Cierre, type Resultado } from "@/components/pipeline/CerrarOportunidad";
import { AccionesTarjeta } from "@/components/pipeline/AccionesTarjeta";

// ---------- filtros ----------

type Vista = "abiertas" | "ganadas" | "perdidas";

interface Filtros {
  texto: string;
  servicio: string;
  fuente: string;
  responsable: string;
  rango: string;
}

const SIN_FILTROS: Filtros = { texto: "", servicio: "", fuente: "", responsable: "", rango: "" };

const RANGOS: { value: string; label: string; min: number; max: number }[] = [
  { value: "hasta-30", label: "Hasta $30,000", min: 0, max: 30_000 },
  { value: "30-100", label: "$30,001 a $100,000", min: 30_001, max: 100_000 },
  { value: "100-150", label: "$100,001 a $150,000", min: 100_001, max: 150_000 },
  { value: "mas-150", label: "Más de $150,000", min: 150_001, max: Infinity },
];

const COLUMNAS: KanbanColumn[] = config.etapas.map((etapa) => ({ id: etapa, title: etapa }));

function sinAcentos(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function hayFiltrosActivos(f: Filtros): boolean {
  return Object.values(f).some((v) => v.trim());
}

// ---------- página ----------

export function PaginaPipeline() {
  const { estado } = useCrm();
  const { abrir } = usePanelNuevo();

  const nueva = (
    <Button icon={Plus} onClick={() => abrir("oportunidad")} disabled={estado.estado !== "listo"}>
      Nueva oportunidad
    </Button>
  );

  if (estado.estado === "cargando") {
    return (
      <>
        <PageHeader title="Pipeline" description="Cargando…" actions={nueva} />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-5 py-10 text-center text-body text-text-muted">
            Cargando oportunidades…
          </p>
        </Card>
      </>
    );
  }

  if (estado.estado === "error") {
    return (
      <>
        <PageHeader title="Pipeline" />
        <Card as="div">
          <div role="alert">
            <EmptyState
              icon={TriangleAlert}
              title="No se pudo cargar tu pipeline"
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

  return <ContenidoPipeline datos={estado.datos} />;
}

function ContenidoPipeline({ datos }: { datos: DatosCrm }) {
  const router = useRouter();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();

  const [vista, setVista] = useState<Vista>("abiertas");
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const [arrastrando, setArrastrando] = useState(false);
  const [zonaSobre, setZonaSobre] = useState<Resultado | null>(null);
  const [cierre, setCierre] = useState<Cierre | null>(null);
  const [menu, setMenu] = useState<Oportunidad | null>(null);

  const filtrar = (campo: keyof Filtros) => (valor: string) => setFiltros((f) => ({ ...f, [campo]: valor }));
  const hayFiltros = hayFiltrosActivos(filtros);

  // Índices para no recorrer todo en cada tarjeta.
  const indices = useMemo(() => {
    const empresas = new Map(datos.empresas.map((e) => [e.id, e.nombre]));
    const contactos = new Map(datos.contactos.map((c) => [c.id, c.nombre]));
    const paso = new Map<string, Tarea>();
    for (const t of datos.tareas.filter((x) => x.estado === "Pendiente" && x.oportunidadId).sort(ordenarTareas)) {
      if (!paso.has(t.oportunidadId!)) paso.set(t.oportunidadId!, t);
    }
    return { empresas, contactos, paso };
  }, [datos]);

  const opciones = useMemo(() => {
    const unicos = (valores: string[]) => [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
    return {
      servicio: config.servicios.map((s) => ({ value: s, label: s })),
      fuente: config.fuentes.map((f) => ({ value: f, label: f })),
      responsable: unicos(datos.oportunidades.map((o) => o.responsable)).map((r) => ({ value: r, label: r })),
    };
  }, [datos.oportunidades]);

  const pasaFiltros = (o: Oportunidad): boolean => {
    const rango = RANGOS.find((r) => r.value === filtros.rango);
    const texto = sinAcentos(filtros.texto.trim());
    return (
      (!texto ||
        [o.nombre, indices.empresas.get(o.empresaId) ?? "", indices.contactos.get(o.contactoId) ?? ""].some((v) =>
          sinAcentos(v).includes(texto),
        )) &&
      (!filtros.servicio || o.servicio === filtros.servicio) &&
      (!filtros.fuente || o.fuente === filtros.fuente) &&
      (!filtros.responsable || o.responsable === filtros.responsable) &&
      (!rango || (o.valor >= rango.min && o.valor <= rango.max))
    );
  };

  const abiertasTodas = datos.oportunidades.filter((o) => o.estado === "Abierta");
  const filtradas = datos.oportunidades.filter(pasaFiltros);
  const abiertas = filtradas.filter((o) => o.estado === "Abierta");
  const ganadas = filtradas.filter((o) => o.estado === "Ganada");
  const perdidas = filtradas.filter((o) => o.estado === "Perdida");

  const valorAbierto = abiertas.reduce((s, o) => s + o.valor, 0);
  const ponderado = abiertas.reduce((s, o) => s + (o.valor * o.probabilidad) / 100, 0);
  const estancadas = abiertas.filter((o) => estaEstancada(o)).length;
  const sinPaso = abiertas.filter((o) => !indices.paso.has(o.id)).length;
  const deFiltro = hayFiltros ? ` · con filtros, de ${abiertasTodas.length}` : "";

  const pipelineVacio = abiertasTodas.length === 0;

  // ---------- tablero ----------

  const tarjetas: KanbanDeal[] = abiertas.map((o) => {
    const empresa = indices.empresas.get(o.empresaId) ?? "Empresa sin nombre";
    const paso = indices.paso.get(o.id);
    const dias = diasEnEtapa(o);
    return {
      id: o.id,
      stageId: o.etapa,
      title: estaEstancada(o) ? `${empresa} · Estancada` : empresa,
      company: `${o.servicio} · ${dias} d en etapa`,
      amount: o.valor,
      nextStep: paso ? tituloConVerbo(paso.titulo) : "Sin próximo paso",
      due: paso ? vencimientoRelativo(paso.vencimiento, HOY) : undefined,
      overdue: paso ? paso.vencimiento < HOY : false,
      owner: o.responsable,
    };
  });

  const mover = (id: string, etapa: string) => {
    const o = datos.oportunidades.find((x) => x.id === id);
    if (!o || o.estado !== "Abierta" || o.etapa === etapa) return;
    const destino = etapa as EtapaAbierta;
    const previo = datos;
    actualizar((d) => moverOportunidad(d, id, destino));
    toast({
      title: `Movida a ${destino}`,
      description: `${indices.empresas.get(o.empresaId) ?? o.nombre} · probabilidad ${config.probabilidadPorEtapa[destino]}%`,
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
  };

  const abrirDetalle = (id: string) => router.push(`/oportunidades/${id}`);

  const pedirCierre = (id: string, resultado: Resultado) => {
    const o = datos.oportunidades.find((x) => x.id === id && x.estado === "Abierta");
    if (o) setCierre({ oportunidad: o, resultado });
  };

  // Menú de la tarjeta: clic derecho, tecla de menú o Shift + F10 sobre una tarjeta.
  const abrirMenu = (ev: ReactMouseEvent<HTMLDivElement>) => {
    const tarjeta = (ev.target as HTMLElement).closest<HTMLElement>("[data-deal-id]");
    const o = tarjeta && datos.oportunidades.find((x) => x.id === tarjeta.dataset.dealId);
    if (!o) return;
    ev.preventDefault();
    setMenu(o);
  };

  const soltarEnZona = (resultado: Resultado) => (ev: DragEvent<HTMLDivElement>) => {
    ev.preventDefault();
    const id = ev.dataTransfer.getData("text/plain");
    setArrastrando(false);
    setZonaSobre(null);
    if (id) pedirCierre(id, resultado);
  };

  const zona = (resultado: Resultado) => {
    const sobre = zonaSobre === resultado;
    const Icono = resultado === "Ganada" ? Trophy : CircleX;
    return (
      <div
        onDragOver={(ev) => {
          ev.preventDefault();
          ev.dataTransfer.dropEffect = "move";
          setZonaSobre(resultado);
        }}
        onDragLeave={() => setZonaSobre((z) => (z === resultado ? null : z))}
        onDrop={soltarEnZona(resultado)}
        className={`flex items-center justify-center gap-3 rounded-card border-2 border-dashed p-6 text-label-strong transition-colors ${
          sobre ? "border-text bg-surface-hover text-text" : "border-border-strong bg-surface text-text-muted"
        }`}
      >
        <Icono aria-hidden className="h-icon w-icon" />
        {resultado === "Ganada" ? "Soltar aquí para marcar como ganada" : "Soltar aquí para marcar como perdida"}
      </div>
    );
  };

  // ---------- cerradas ----------

  const columnasCerradas: RecordTableColumn<Oportunidad>[] = [
    {
      id: "oportunidad",
      header: "Oportunidad",
      rowHeader: true,
      cell: (o) => (
        <span className="flex flex-col">
          <Enlace href={`/oportunidades/${o.id}`} className="text-body-strong">
            {indices.empresas.get(o.empresaId) ?? o.nombre}
          </Enlace>
          <span className="text-caption text-text-muted">{o.servicio}</span>
        </span>
      ),
    },
    { id: "fuente", header: "Fuente", cell: (o) => o.fuente },
    {
      id: "detalle",
      header: vista === "ganadas" ? "Proyecto" : "Motivo",
      cell: (o) => {
        if (vista === "perdidas") return o.motivoPerdida ?? <span className="text-text-muted">—</span>;
        const proyecto = datos.proyectos.find((p) => p.oportunidadId === o.id);
        return proyecto ? (
          <span className="flex flex-col">
            {proyecto.etapa}
            <span className="text-caption text-text-muted">Entrega {fechaCorta(proyecto.fechaEntrega)}</span>
          </span>
        ) : (
          <span className="text-text-muted">Sin proyecto</span>
        );
      },
    },
    {
      id: "cierre",
      header: "Cerrada",
      cell: (o) => <span className="text-text-muted">{o.fechaCierre ? fechaCorta(o.fechaCierre) : "—"}</span>,
    },
    { id: "valor", header: "Valor", align: "end", cell: (o) => <span className="tabular-nums">{moneda(o.valor)}</span> },
  ];

  const cerradas = (vista === "ganadas" ? ganadas : perdidas).sort((a, b) =>
    (b.fechaCierre ?? "").localeCompare(a.fechaCierre ?? ""),
  );

  const pestanas = [
    { value: "abiertas" as const, label: "Abiertas", count: abiertas.length },
    { value: "ganadas" as const, label: "Ganadas", count: ganadas.length },
    { value: "perdidas" as const, label: "Perdidas", count: perdidas.length },
  ];

  const quitarFiltros = () => setFiltros(SIN_FILTROS);

  return (
    <>
      <PageHeader
        title="Pipeline"
        description="Oportunidades abiertas por etapa. Arrastra una tarjeta para cambiar su etapa o cerrarla."
        actions={
          <Button icon={Plus} onClick={() => abrir("oportunidad")}>
            Nueva oportunidad
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Valor abierto" value={moneda(valorAbierto)} subtitle={`en ${plural(abiertas.length, "oportunidad", "oportunidades")}${deFiltro}`} />
        <StatCard label="Valor ponderado" value={moneda(Math.round(ponderado))} subtitle="según la probabilidad de cada etapa" />
        <StatCard
          label="Oportunidades abiertas"
          value={abiertas.length}
          subtitle={`${plural(estancadas, "estancada")} · ${sinPaso} sin próximo paso`}
        />
      </div>

      <Card as="div">
        <div className="flex flex-col gap-4 px-card-inset-default pt-5 pb-5">
          <FilterTabs aria-label="Qué oportunidades ver" tabs={pestanas} value={vista} onValueChange={setVista} />
          {!(pipelineVacio && vista === "abiertas") && (
            <div className="flex flex-wrap items-end gap-3">
              <SearchInput
                label="Buscar por empresa, contacto u oportunidad"
                placeholder="Buscar empresa, contacto u oportunidad"
                value={filtros.texto}
                onValueChange={filtrar("texto")}
                className="min-w-0 flex-1"
              />
              <Select label="Servicio" hideLabel options={[{ value: "", label: "Todos los servicios" }, ...opciones.servicio]} value={filtros.servicio} onChange={(ev) => filtrar("servicio")(ev.target.value)} />
              <Select label="Fuente" hideLabel options={[{ value: "", label: "Todas las fuentes" }, ...opciones.fuente]} value={filtros.fuente} onChange={(ev) => filtrar("fuente")(ev.target.value)} />
              <Select label="Responsable" hideLabel options={[{ value: "", label: "Todos los responsables" }, ...opciones.responsable]} value={filtros.responsable} onChange={(ev) => filtrar("responsable")(ev.target.value)} />
              <Select label="Rango de valor" hideLabel options={[{ value: "", label: "Cualquier valor" }, ...RANGOS.map((r) => ({ value: r.value, label: r.label }))]} value={filtros.rango} onChange={(ev) => filtrar("rango")(ev.target.value)} />
            </div>
          )}
        </div>
        {hayFiltros && (
          <CardFooter>
            <span role="status">
              {vista === "abiertas"
                ? `Mostrando ${abiertas.length} de ${abiertasTodas.length} abiertas`
                : `Mostrando ${cerradas.length} ${vista}`}
            </span>
            <Button variant="ghost" size="sm" onClick={quitarFiltros}>
              Quitar filtros
            </Button>
          </CardFooter>
        )}
      </Card>

      {vista === "abiertas" && pipelineVacio && (
        <Card as="div">
          <EmptyState
            icon={SquareKanban}
            title="Tu pipeline está vacío"
            description="No tienes oportunidades abiertas. Crea una para una empresa con la que ya hablaste, o ve a Empresas para elegir a quién contactar."
            action={
              <span className="flex flex-wrap justify-center gap-2">
                <Button variant="secondary" icon={Building2} onClick={() => router.push("/empresas")}>
                  Ir a Empresas
                </Button>
                <Button icon={Plus} onClick={() => abrir("oportunidad")}>
                  Crear la primera oportunidad
                </Button>
              </span>
            }
          />
        </Card>
      )}

      {vista === "abiertas" && !pipelineVacio && (
        <section aria-label="Tablero" className="flex flex-col gap-4">
          {hayFiltros && abiertas.length === 0 && (
            <Card as="div">
              <EmptyState
                size="compact"
                icon={SearchX}
                title="Ninguna oportunidad abierta coincide"
                description="Prueba con otro filtro o quítalos para ver todo tu pipeline."
                action={
                  <Button variant="ghost" onClick={quitarFiltros}>
                    Quitar filtros
                  </Button>
                }
              />
            </Card>
          )}
          <KanbanBoard
            label="Oportunidades abiertas por etapa"
            columns={COLUMNAS}
            deals={tarjetas}
            onMoveDeal={mover}
            onOpenDeal={abrirDetalle}
            emptyColumnLabel={hayFiltros ? "Ninguna coincide con los filtros" : "Sin oportunidades en esta etapa"}
            columnMeta={(_, deals) =>
              `${plural(deals.length, "oportunidad", "oportunidades")} · ${moneda(deals.reduce((s, d) => s + (d.amount ?? 0), 0))}`
            }
            moveInstructions="Alt + flecha izquierda o derecha para cambiar de etapa. Shift + F10 para marcarla como ganada o perdida."
            moveAnnouncement={(deal, column) =>
              `${deal.title} pasó a ${column.title}, con probabilidad de ${config.probabilidadPorEtapa[column.id as EtapaAbierta]}%.`
            }
            onDragStart={() => setArrastrando(true)}
            onDragEnd={() => {
              setArrastrando(false);
              setZonaSobre(null);
            }}
            onContextMenu={abrirMenu}
          />
          <p className="text-caption text-text-muted">
            Clic en una tarjeta para abrir su detalle. Clic derecho para marcarla como ganada o perdida. Estancada: más de{" "}
            {config.diasParaEstancada} días sin actividad.
          </p>
          {arrastrando && (
            <div className="sticky bottom-4 grid gap-4 rounded-card bg-canvas shadow-overlay md:grid-cols-2">
              {zona("Ganada")}
              {zona("Perdida")}
            </div>
          )}
        </section>
      )}

      {vista !== "abiertas" && (
        <Card as="div">
          <RecordTable
            caption={vista === "ganadas" ? "Oportunidades ganadas" : "Oportunidades perdidas"}
            columns={columnasCerradas}
            rows={cerradas}
            getRowId={(o) => o.id}
            getRowLabel={(o) => o.nombre}
            empty={
              <EmptyState
                size="compact"
                icon={hayFiltros ? SearchX : vista === "ganadas" ? Handshake : CircleX}
                title={
                  hayFiltros
                    ? "Ninguna oportunidad coincide"
                    : vista === "ganadas"
                      ? "Todavía no hay oportunidades ganadas"
                      : "No hay oportunidades perdidas"
                }
                description={
                  hayFiltros
                    ? "Prueba con otro filtro o quítalos."
                    : "Aparecen aquí cuando cierras una oportunidad desde el tablero."
                }
                action={
                  hayFiltros ? (
                    <Button variant="ghost" onClick={quitarFiltros}>
                      Quitar filtros
                    </Button>
                  ) : (
                    <Button variant="ghost" icon={ArrowRight} iconPosition="end" onClick={() => setVista("abiertas")}>
                      Ver abiertas
                    </Button>
                  )
                }
              />
            }
          />
          {cerradas.length > 0 && (
            <CardFooter>
              <span>
                {plural(cerradas.length, vista === "ganadas" ? "ganada" : "perdida")} ·{" "}
                <strong className="text-text">{moneda(cerradas.reduce((s, o) => s + o.valor, 0))}</strong>
              </span>
            </CardFooter>
          )}
        </Card>
      )}

      <AccionesTarjeta
        oportunidad={menu}
        empresa={menu ? (indices.empresas.get(menu.empresaId) ?? "") : ""}
        sinActividad={menu ? diasSinActividad(menu) : 0}
        onCerrar={() => setMenu(null)}
        onAbrir={(id) => {
          setMenu(null);
          abrirDetalle(id);
        }}
        onResultado={(id, resultado) => {
          setMenu(null);
          pedirCierre(id, resultado);
        }}
        onMover={(id, etapa) => {
          setMenu(null);
          mover(id, etapa);
        }}
      />
      <CerrarOportunidad cierre={cierre} onCerrar={() => setCierre(null)} />
    </>
  );
}
