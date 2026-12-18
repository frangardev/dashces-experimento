"use client";

// Pipeline: tablero kanban de las oportunidades abiertas por etapa, con su valor
// a la vista. Se arrastra entre etapas o a las zonas Ganada y Perdida; las
// cerradas se consultan en su propia pestaña.

import { useMemo, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Building2, CircleX, KanbanSquare, Plus, SearchX, TriangleAlert, Trophy } from "lucide-react";
import {
  Button,
  Card,
  Checkbox,
  Drawer,
  EmptyState,
  FilterTabs,
  Input,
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
import { config, HOY } from "@/lib/datos";
import { useCRM, type DatosCRM } from "@/lib/estado";
import { compararTareas, formatoMoneda, rutaOportunidad, tituloConVerbo } from "@/lib/consultas";
import { diasEntre, fechaDiaMes, fechaLarga, plural, sumarDias, vencimientoRelativo } from "@/lib/fechas";
import { usePanel } from "@/components/panel-nuevo";
import type { EtapaAbierta, Fuente, MotivoPerdida, Oportunidad, Servicio, Tarea } from "@/lib/tipos";

// ─── Datos derivados ─────────────────────────────────────────────────────────

interface Fila {
  opp: Oportunidad;
  empresa: string;
  contacto: string;
  /** Próxima tarea pendiente de la oportunidad (la más próxima). */
  paso: Tarea | null;
  diasEtapa: number;
  estancada: boolean;
  proyecto: string | null;
}

function construirFilas(datos: DatosCRM): Fila[] {
  const empresas = new Map(datos.empresas.map((e) => [e.id, e.nombre]));
  const contactos = new Map(datos.contactos.map((c) => [c.id, c.nombre]));
  const proyectos = new Map(datos.proyectos.filter((p) => p.oportunidadId).map((p) => [p.oportunidadId, p.nombre]));
  const pasos = new Map<string, Tarea>();
  for (const t of [...datos.tareas].filter((t) => t.estado === "Pendiente" && t.oportunidadId).sort(compararTareas)) {
    if (!pasos.has(t.oportunidadId!)) pasos.set(t.oportunidadId!, t);
  }
  return datos.oportunidades.map((opp) => {
    const desde =
      [...opp.historialEtapas].reverse().find((h) => h.etapa === opp.etapa)?.desde ?? opp.fechaCreacion;
    return {
      opp,
      empresa: empresas.get(opp.empresaId) ?? "Empresa sin nombre",
      contacto: contactos.get(opp.contactoId) ?? "",
      paso: pasos.get(opp.id) ?? null,
      diasEtapa: Math.max(0, diasEntre(desde, HOY)),
      estancada: diasEntre(opp.ultimaActividad, HOY) > config.diasParaEstancada,
      proyecto: proyectos.get(opp.id) ?? null,
    };
  });
}

// ─── Filtros ─────────────────────────────────────────────────────────────────

type Vista = "abiertas" | "ganadas" | "perdidas";

interface Filtros {
  servicio: Servicio | "";
  fuente: Fuente | "";
  responsable: string;
  rango: string;
  q: string;
}

const SIN_FILTROS: Filtros = { servicio: "", fuente: "", responsable: "", rango: "", q: "" };

const RANGOS: { value: string; label: string; min: number; max: number }[] = [
  { value: "hasta-50", label: "Hasta $50,000", min: 0, max: 50_000 },
  { value: "50-100", label: "$50,000 a $100,000", min: 50_000, max: 100_000 },
  { value: "100-200", label: "$100,000 a $200,000", min: 100_000, max: 200_000 },
  { value: "mas-200", label: "Más de $200,000", min: 200_000, max: Infinity },
];

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function aplicarFiltros(filas: Fila[], f: Filtros): Fila[] {
  const q = normalizar(f.q.trim());
  const rango = RANGOS.find((r) => r.value === f.rango);
  return filas.filter(({ opp, empresa, contacto, paso }) => {
    if (f.servicio && opp.servicio !== f.servicio) return false;
    if (f.fuente && opp.fuente !== f.fuente) return false;
    if (f.responsable && opp.responsable !== f.responsable) return false;
    if (rango && (opp.valor < rango.min || opp.valor >= rango.max)) return false;
    if (q && ![empresa, contacto, opp.nombre, opp.servicio, paso?.titulo ?? ""].some((c) => normalizar(c).includes(q)))
      return false;
    return true;
  });
}

const hayFiltros = (f: Filtros) => Object.values(f).some((v) => v.trim() !== "");

// ─── Vista ───────────────────────────────────────────────────────────────────

export function VistaPipeline() {
  const { datos, carga, reintentar, restablecer } = useCRM();
  const { abrir } = usePanel();
  const router = useRouter();

  const nueva = (
    <Button icon={Plus} onClick={() => abrir({ tipo: "oportunidad" })}>
      Nueva oportunidad
    </Button>
  );

  if (carga === "cargando") {
    return (
      <div role="status" aria-label="Cargando el pipeline" className="flex flex-col gap-6">
        <PageHeader title="Pipeline" description="Cargando…" />
        <div className="grid animate-pulse gap-4 md:grid-cols-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-card bg-surface p-12" />
          ))}
        </div>
        <div className="flex animate-pulse gap-4 overflow-hidden" aria-hidden>
          {config.etapas.map((e) => (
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
        <PageHeader title="Pipeline" />
        <Card>
          <EmptyState
            icon={TriangleAlert}
            title="No se pudo cargar tu pipeline"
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

  if (datos.oportunidades.length === 0) {
    return (
      <>
        <PageHeader title="Pipeline" description="Sin oportunidades" actions={nueva} />
        <Card>
          <PipelineVacio
            alCrear={() => abrir({ tipo: "oportunidad" })}
            alIrAEmpresas={() => router.push("/empresas")}
          />
        </Card>
      </>
    );
  }

  return <Contenido datos={datos} nueva={nueva} />;
}

function PipelineVacio({ alCrear, alIrAEmpresas }: { alCrear: () => void; alIrAEmpresas: () => void }) {
  return (
    <EmptyState
      icon={KanbanSquare}
      headingLevel={2}
      title="No tienes oportunidades abiertas"
      description="Una oportunidad es una venta posible con una empresa que ya tiene contacto. Créala aquí o ve a Empresas para elegir a quién escribirle primero."
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button icon={Plus} onClick={alCrear}>
            Crear la primera oportunidad
          </Button>
          <Button variant="secondary" icon={Building2} onClick={alIrAEmpresas}>
            Ir a Empresas
          </Button>
        </div>
      }
    />
  );
}

type Cierre = { id: string; modo: "menu" | "ganada" | "perdida" };

function Contenido({ datos, nueva }: { datos: DatosCRM; nueva: ReactNode }) {
  const { moverOportunidad, restaurar } = useCRM();
  const { abrir } = usePanel();
  const { toast } = useToast();
  const router = useRouter();

  const [vista, setVista] = useState<Vista>("abiertas");
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [zona, setZona] = useState<"ganada" | "perdida" | null>(null);
  const [cierre, setCierre] = useState<Cierre | null>(null);
  const [cierreAbierto, setCierreAbierto] = useState(false);
  const [versionCierre, setVersionCierre] = useState(0);

  const filas = useMemo(() => construirFilas(datos), [datos]);
  const porId = useMemo(() => new Map(filas.map((f) => [f.opp.id, f])), [filas]);
  const filtradas = useMemo(() => aplicarFiltros(filas, filtros), [filas, filtros]);

  const abiertas = filtradas.filter((f) => f.opp.estado === "Abierta");
  const ganadas = filtradas.filter((f) => f.opp.estado === "Ganada");
  const perdidas = filtradas.filter((f) => f.opp.estado === "Perdida");
  const totalAbiertas = filas.filter((f) => f.opp.estado === "Abierta").length;
  const filtrando = hayFiltros(filtros);

  const valorAbierto = abiertas.reduce((s, f) => s + f.opp.valor, 0);
  const valorPonderado = abiertas.reduce((s, f) => s + (f.opp.valor * f.opp.probabilidad) / 100, 0);
  const estancadas = abiertas.filter((f) => f.estancada).length;
  const sinPaso = abiertas.filter((f) => !f.paso).length;
  const alcance = filtrando ? "Con los filtros aplicados" : "Todas las abiertas";

  const responsables = [...new Set(filas.map((f) => f.opp.responsable))].sort((a, b) => a.localeCompare(b, "es"));

  const columnas: KanbanColumn[] = config.etapas.map((e) => ({ id: e, title: e }));
  const tarjetas: KanbanDeal[] = [...abiertas]
    .sort((a, b) => b.opp.valor - a.opp.valor)
    .map(({ opp, empresa, paso, diasEtapa, estancada }) => ({
      id: opp.id,
      stageId: opp.etapa,
      title: estancada ? `${opp.servicio} · Estancada` : opp.servicio,
      company: `${empresa} · ${plural(diasEtapa, "día", "días")} en la etapa`,
      amount: opp.valor,
      nextStep: paso ? tituloConVerbo(paso.titulo) : "Sin próximo paso",
      due: paso ? vencimientoRelativo(paso.vencimiento, HOY, paso.hora) : undefined,
      overdue: paso ? paso.vencimiento < HOY : false,
      owner: opp.responsable,
    }));

  const abrirDetalle = (id: string) => router.push(rutaOportunidad(id));

  const abrirCierre = (id: string, modo: Cierre["modo"]) => {
    setVersionCierre((v) => v + 1);
    setCierre({ id, modo });
    setCierreAbierto(true);
  };

  const mover = (id: string, etapa: EtapaAbierta) => {
    const fila = porId.get(id);
    if (!fila || fila.opp.etapa === etapa) return;
    const antes = datos;
    moverOportunidad(id, etapa);
    toast({
      title: `${fila.empresa} pasó a ${etapa}`,
      description: `Probabilidad ${config.probabilidadPorEtapa[etapa]}%`,
      action: { label: "Deshacer", onClick: () => restaurar(antes) },
    });
  };

  // Las tarjetas las arrastra el KanbanBoard; aquí solo se escucha el arrastre
  // para mostrar las zonas Ganada y Perdida y el menú contextual de la tarjeta.
  const idDeTarjeta = (target: EventTarget) =>
    (target as HTMLElement).closest<HTMLElement>("[data-deal-id]")?.dataset.dealId ?? null;

  const soltarEnZona = (modo: "ganada" | "perdida", e: DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || arrastrando;
    setArrastrando(null);
    setZona(null);
    if (id && porId.get(id)?.opp.estado === "Abierta") abrirCierre(id, modo);
  };

  const zonaProps = (modo: "ganada" | "perdida") => ({
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      setZona(modo);
    },
    onDragLeave: () => setZona((z) => (z === modo ? null : z)),
    onDrop: (e: DragEvent) => soltarEnZona(modo, e),
    className: [
      "flex flex-1 items-center justify-center gap-2 rounded-card border-(length:--ds-border-width-control) border-dashed p-6 text-label-strong transition-colors",
      zona === modo ? "border-text bg-surface-hover text-text" : "border-border-strong bg-surface text-text-muted",
    ].join(" "),
  });

  const pestañas = [
    { value: "abiertas" as const, label: "Abiertas", count: abiertas.length },
    { value: "ganadas" as const, label: "Ganadas", count: ganadas.length },
    { value: "perdidas" as const, label: "Perdidas", count: perdidas.length },
  ];

  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => setFiltros((f) => ({ ...f, [k]: v }));

  return (
    <>
      <PageHeader
        title="Pipeline"
        description={`Oportunidades abiertas al ${fechaLarga(HOY).toLowerCase()}`}
        actions={nueva}
      />

      <section aria-label="Resumen del pipeline" className="grid gap-4 md:grid-cols-3">
        <StatCard label="Valor abierto" value={formatoMoneda(valorAbierto)} subtitle={alcance} />
        <StatCard
          label="Valor ponderado"
          value={formatoMoneda(Math.round(valorPonderado))}
          subtitle="Valor por la probabilidad de cada oportunidad"
        />
        <StatCard
          label="Oportunidades abiertas"
          value={String(abiertas.length)}
          subtitle={`${plural(estancadas, "estancada", "estancadas")} · ${sinPaso} sin próximo paso`}
        />
      </section>

      <section aria-label="Filtros" className="flex flex-col gap-4">
        <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SearchInput
            label="Buscar en el pipeline"
            placeholder="Empresa, contacto o próximo paso"
            value={filtros.q}
            onValueChange={(v) => set("q", v)}
          />
          <Select
            label="Servicio"
            options={[{ value: "", label: "Todos" }, ...config.servicios.map((s) => ({ value: s, label: s }))]}
            value={filtros.servicio}
            onChange={(e) => set("servicio", e.target.value as Servicio | "")}
          />
          <Select
            label="Fuente"
            options={[{ value: "", label: "Todas" }, ...config.fuentes.map((s) => ({ value: s, label: s }))]}
            value={filtros.fuente}
            onChange={(e) => set("fuente", e.target.value as Fuente | "")}
          />
          <Select
            label="Responsable"
            options={[{ value: "", label: "Todos" }, ...responsables.map((r) => ({ value: r, label: r }))]}
            value={filtros.responsable}
            onChange={(e) => set("responsable", e.target.value)}
          />
          <Select
            label="Valor"
            options={[{ value: "", label: "Cualquier valor" }, ...RANGOS.map(({ value, label }) => ({ value, label }))]}
            value={filtros.rango}
            onChange={(e) => set("rango", e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterTabs<Vista> aria-label="Oportunidades por estado" tabs={pestañas} value={vista} onValueChange={setVista} />
          {filtrando && (
            <Button variant="ghost" onClick={() => setFiltros(SIN_FILTROS)}>
              Limpiar filtros
            </Button>
          )}
        </div>
      </section>

      {vista === "abiertas" ? (
        totalAbiertas === 0 ? (
          <Card>
            <PipelineVacio
              alCrear={() => abrir({ tipo: "oportunidad" })}
              alIrAEmpresas={() => router.push("/empresas")}
            />
          </Card>
        ) : abiertas.length === 0 ? (
          <Card>
            <EmptyState
              icon={SearchX}
              title="Ninguna oportunidad abierta coincide"
              description="Cambia o quita los filtros para ver el resto del pipeline."
              action={<Button onClick={() => setFiltros(SIN_FILTROS)}>Limpiar filtros</Button>}
            />
          </Card>
        ) : (
          <section aria-label="Tablero" className="flex flex-col gap-3">
            <p className="text-caption text-text-muted">
              Arrastra una tarjeta a otra etapa, o a Ganada o Perdida para cerrarla. Clic derecho en una tarjeta (o
              Mayús + F10) abre su menú.
            </p>
            <div
              onDragStart={(e) => {
                const id = idDeTarjeta(e.target);
                // Se muestra después de que el navegador toma la imagen de arrastre.
                if (id) window.setTimeout(() => setArrastrando(id), 0);
              }}
              onDragEnd={() => {
                setArrastrando(null);
                setZona(null);
              }}
              onContextMenu={(e) => {
                const id = idDeTarjeta(e.target);
                if (!id) return;
                e.preventDefault();
                abrirCierre(id, "menu");
              }}
              className="flex flex-col gap-4"
            >
              <KanbanBoard
                label="Oportunidades abiertas por etapa"
                columns={columnas}
                deals={tarjetas}
                onMoveDeal={(id, etapa) => mover(id, etapa as EtapaAbierta)}
                onOpenDeal={abrirDetalle}
                emptyColumnLabel="Sin oportunidades en esta etapa"
                columnMeta={(_, ds) => `${ds.length} · ${formatoMoneda(ds.reduce((s, d) => s + (d.amount ?? 0), 0))}`}
                moveInstructions="Alt + flecha izquierda o derecha para cambiar de etapa. Mayús + F10 para marcarla como ganada o perdida."
                moveAnnouncement={(deal, col) =>
                  `${porId.get(deal.id)?.empresa ?? deal.company} pasó a ${col.title}, probabilidad ${config.probabilidadPorEtapa[col.id as EtapaAbierta]}%.`
                }
              />
              {arrastrando && (
                <div className="sticky bottom-4 z-10 flex gap-3 rounded-card bg-surface-raised p-2 shadow-overlay">
                  <div {...zonaProps("ganada")}>
                    <Trophy aria-hidden className="h-icon w-icon" /> Ganada
                  </div>
                  <div {...zonaProps("perdida")}>
                    <CircleX aria-hidden className="h-icon w-icon" /> Perdida
                  </div>
                </div>
              )}
            </div>
          </section>
        )
      ) : (
        <Cerradas
          vista={vista}
          filas={vista === "ganadas" ? ganadas : perdidas}
          filtrando={filtrando}
          alAbrir={abrirDetalle}
        />
      )}

      {cierre && porId.get(cierre.id) && (
        <PanelCierre
          key={versionCierre}
          fila={porId.get(cierre.id)!}
          modo={cierre.modo}
          abierto={cierreAbierto}
          alCambiarAbierto={setCierreAbierto}
          alCambiarModo={(modo) => setCierre({ ...cierre, modo })}
          alMover={(etapa) => mover(cierre.id, etapa)}
          alAbrirDetalle={() => abrirDetalle(cierre.id)}
        />
      )}
    </>
  );
}

// ─── Cerradas ────────────────────────────────────────────────────────────────

function Cerradas({
  vista,
  filas,
  filtrando,
  alAbrir,
}: {
  vista: Exclude<Vista, "abiertas">;
  filas: Fila[];
  filtrando: boolean;
  alAbrir: (id: string) => void;
}) {
  const ganadas = vista === "ganadas";
  const ordenadas = [...filas].sort((a, b) => ((a.opp.fechaCierre ?? "") < (b.opp.fechaCierre ?? "") ? 1 : -1));
  const total = filas.reduce((s, f) => s + f.opp.valor, 0);

  const columnas: RecordTableColumn<Fila>[] = [
    {
      id: "oportunidad",
      header: "Oportunidad",
      rowHeader: true,
      cell: (f) => (
        <span className="flex min-w-0 flex-col">
          <span className="text-body-strong">{f.empresa}</span>
          <span className="text-caption text-text-muted">{f.opp.servicio}</span>
        </span>
      ),
    },
    {
      id: "valor",
      header: ganadas ? "Valor final" : "Valor",
      align: "end",
      cell: (f) => <span className="tabular-nums">{formatoMoneda(f.opp.valor)}</span>,
    },
    {
      id: "cierre",
      header: "Cerrada",
      cell: (f) => (
        <span className="whitespace-nowrap text-text-muted">
          {f.opp.fechaCierre ? fechaDiaMes(f.opp.fechaCierre) : "—"}
        </span>
      ),
    },
    ganadas
      ? {
          id: "proyecto",
          header: "Proyecto",
          cell: (f) => <span className={f.proyecto ? "" : "text-text-muted"}>{f.proyecto ?? "Sin proyecto"}</span>,
        }
      : {
          id: "motivo",
          header: "Motivo",
          cell: (f) => f.opp.motivoPerdida ?? <span className="text-text-muted">Sin motivo</span>,
        },
  ];

  return (
    <Card>
      <RecordTable
        caption={`Oportunidades ${ganadas ? "ganadas" : "perdidas"} · ${plural(filas.length, "oportunidad", "oportunidades")} · ${formatoMoneda(total)}`}
        columns={columnas}
        rows={ordenadas}
        getRowId={(f) => f.opp.id}
        getRowLabel={(f) => `${f.opp.servicio} · ${f.empresa}`}
        rowAction={{ icon: ArrowUpRight, label: (f) => `Abrir ${f.opp.servicio} · ${f.empresa}`, onAction: (f) => alAbrir(f.opp.id) }}
        empty={
          filtrando
            ? `Ninguna oportunidad ${ganadas ? "ganada" : "perdida"} coincide con los filtros.`
            : `Todavía no hay oportunidades ${ganadas ? "ganadas" : "perdidas"}.`
        }
      />
    </Card>
  );
}

// ─── Menú de la tarjeta y cierre ─────────────────────────────────────────────

const ID_FORM_CIERRE = "form-cierre-oportunidad";

const TITULO_CIERRE: Record<Cierre["modo"], string> = {
  menu: "Oportunidad",
  ganada: "Marcar como ganada",
  perdida: "Marcar como perdida",
};

function PanelCierre({
  fila,
  modo,
  abierto,
  alCambiarAbierto,
  alCambiarModo,
  alMover,
  alAbrirDetalle,
}: {
  fila: Fila;
  modo: Cierre["modo"];
  abierto: boolean;
  alCambiarAbierto: (abierto: boolean) => void;
  alCambiarModo: (modo: Cierre["modo"]) => void;
  alMover: (etapa: EtapaAbierta) => void;
  alAbrirDetalle: () => void;
}) {
  const { datos, ganarOportunidad, perderOportunidad, restaurar } = useCRM();
  const { toast } = useToast();
  const { opp, empresa, paso, diasEtapa, estancada } = fila;

  const [valorFinal, setValorFinal] = useState(String(opp.valor));
  const [conProyecto, setConProyecto] = useState(true);
  const [nombreProyecto, setNombreProyecto] = useState(`${opp.servicio} · ${empresa}`);
  const [entrega, setEntrega] = useState(sumarDias(HOY, 42));
  const [motivo, setMotivo] = useState<MotivoPerdida | "">("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  const cerrar = () => alCambiarAbierto(false);
  const abierta = opp.estado === "Abierta";

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const antes = datos;
    const err: Record<string, string> = {};
    if (modo === "ganada") {
      const monto = Number(valorFinal);
      if (!valorFinal || !Number.isFinite(monto) || monto <= 0) err.valor = "Escribe el valor final, mayor a cero.";
      if (conProyecto && !nombreProyecto.trim()) err.proyecto = "Escribe el nombre del proyecto.";
      if (conProyecto && !entrega) err.entrega = "Elige la fecha estimada de entrega.";
      setErrores(err);
      if (Object.keys(err).length) return;
      ganarOportunidad(opp.id, {
        valorFinal: monto,
        proyecto: conProyecto ? { nombre: nombreProyecto, fechaEntrega: entrega } : undefined,
      });
      toast({
        title: `Ganada: ${empresa}`,
        description: conProyecto
          ? `${formatoMoneda(monto)} · Proyecto creado en Arranque`
          : `${formatoMoneda(monto)} · ${empresa} ahora es cliente`,
        tone: "success",
        action: { label: "Deshacer", onClick: () => restaurar(antes) },
      });
    } else if (modo === "perdida") {
      if (!motivo) err.motivo = "Elige el motivo. Sirve para entender por qué se pierden las ventas.";
      setErrores(err);
      if (!motivo) return;
      perderOportunidad(opp.id, motivo);
      toast({
        title: `Perdida: ${empresa}`,
        description: motivo,
        action: { label: "Deshacer", onClick: () => restaurar(antes) },
      });
    }
    cerrar();
  };

  const resumen = (
    <span className="flex flex-col">
      <span>
        {opp.servicio} · {empresa}
      </span>
      <span>
        {abierta ? `${opp.etapa} · ${opp.probabilidad}% · ` : `${opp.estado} · `}
        {formatoMoneda(opp.valor)}
      </span>
    </span>
  );

  return (
    <Drawer
      open={abierto}
      onOpenChange={alCambiarAbierto}
      title={TITULO_CIERRE[modo]}
      description={resumen}
      footer={
        modo === "menu" ? undefined : (
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => alCambiarModo("menu")}>
              Volver
            </Button>
            <Button type="submit" form={ID_FORM_CIERRE}>
              {modo === "ganada" ? "Marcar como ganada" : "Marcar como perdida"}
            </Button>
          </div>
        )
      }
    >
      {modo === "menu" ? (
        <div className="flex flex-col gap-5">
          <dl className="grid grid-cols-2 gap-3 text-label">
            <div className="flex flex-col gap-1">
              <dt className="text-text-muted">En la etapa</dt>
              <dd>{plural(diasEtapa, "día", "días")}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-text-muted">Última actividad</dt>
              <dd>
                {fechaDiaMes(opp.ultimaActividad)}
                {estancada && " · Estancada"}
              </dd>
            </div>
            <div className="col-span-2 flex flex-col gap-1">
              <dt className="text-text-muted">Próximo paso</dt>
              <dd>
                {paso ? (
                  <>
                    {tituloConVerbo(paso.titulo)} ·{" "}
                    <span className={paso.vencimiento < HOY ? "text-danger" : ""}>
                      {paso.vencimiento < HOY ? "Vencido: " : ""}
                      {vencimientoRelativo(paso.vencimiento, HOY, paso.hora)}
                    </span>
                  </>
                ) : (
                  "Sin próximo paso"
                )}
              </dd>
            </div>
          </dl>
          {abierta && (
            <Select
              label="Etapa"
              options={config.etapas.map((e) => ({ value: e, label: `${e} · ${config.probabilidadPorEtapa[e]}%` }))}
              value={opp.etapa}
              onChange={(e) => alMover(e.target.value as EtapaAbierta)}
              hint="Al cambiarla se asigna la probabilidad por defecto de la etapa."
            />
          )}
          <div className="flex flex-col gap-2">
            <Button variant="secondary" icon={ArrowUpRight} fullWidth onClick={alAbrirDetalle}>
              Abrir detalle
            </Button>
            {abierta && (
              <>
                <Button variant="secondary" icon={Trophy} fullWidth onClick={() => alCambiarModo("ganada")}>
                  Marcar como ganada
                </Button>
                <Button variant="secondary" icon={CircleX} fullWidth onClick={() => alCambiarModo("perdida")}>
                  Marcar como perdida
                </Button>
              </>
            )}
          </div>
        </div>
      ) : (
        <form id={ID_FORM_CIERRE} noValidate onSubmit={enviar} className="flex flex-col gap-4">
          {modo === "ganada" ? (
            <>
              <Input
                label="Valor final"
                type="number"
                inputMode="numeric"
                min={0}
                hint={`Estimado: ${formatoMoneda(opp.valor)}. Monto sin IVA, en MXN.`}
                value={valorFinal}
                onChange={(e) => setValorFinal(e.target.value)}
                error={errores.valor}
                required
              />
              <Checkbox
                label="Crear el proyecto"
                checked={conProyecto}
                onCheckedChange={setConProyecto}
              />
              {conProyecto && (
                <>
                  <Input
                    label="Nombre del proyecto"
                    value={nombreProyecto}
                    onChange={(e) => setNombreProyecto(e.target.value)}
                    error={errores.proyecto}
                  />
                  <Input
                    label="Entrega estimada"
                    type="date"
                    min={HOY}
                    value={entrega}
                    onChange={(e) => setEntrega(e.target.value)}
                    error={errores.entrega}
                    hint="El proyecto empieza hoy en Arranque."
                  />
                </>
              )}
            </>
          ) : (
            <Select
              label="Motivo"
              placeholder="Elige el motivo"
              options={config.motivosPerdida.map((m) => ({ value: m, label: m }))}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value as MotivoPerdida)}
              error={errores.motivo}
              required
            />
          )}
        </form>
      )}
    </Drawer>
  );
}
