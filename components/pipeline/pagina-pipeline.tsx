"use client";

// Página Pipeline: tablero kanban de las oportunidades abiertas, con el valor de cada etapa a la vista.
import { useMemo, useState, type DragEvent, type KeyboardEvent, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  CardHeader,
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
} from "@dashces/ui";
import { CircleX, LoaderCircle, Plus, SearchX, SquareKanban, Trophy } from "lucide-react";
import { config, HOY } from "@/lib/datos";
import { nuevoId, useCrm } from "@/lib/estado";
import { agregarContacto, crearEmpresa, crearOportunidad, crearTarea, oportunidadNueva } from "@/lib/acciones";
import { rutaOportunidad, tituloTarea } from "@/lib/consultas";
import { fechaRelativa } from "@/lib/fechas";
import { formatoMonto, plural } from "@/lib/formato";
import {
  diasEnEtapa,
  esEtapaAbierta,
  estaEstancada,
  filtrarOportunidades,
  FILTROS_VACIOS,
  ganarOportunidad,
  hayFiltros,
  moverEtapa,
  perderOportunidad,
  proximosPasos,
  RANGOS_VALOR,
  responsables,
  restaurar,
  totales,
  type FiltrosPipeline,
  type Respaldo,
  type Vista,
} from "@/lib/pipeline";
import type { Empresa, EtapaAbierta, MotivoPerdida, Oportunidad, Proyecto } from "@/lib/tipos";
import { opcionesFuente, opcionesServicio, RESPONSABLE } from "@/components/opciones";
import { usePanelNuevo } from "@/components/panel-nuevo";
import { EnlaceAccion } from "@/components/enlace";
import { PanelAcciones } from "@/components/pipeline/panel-acciones";
import { PanelGanada, type ResultadoGanada } from "@/components/pipeline/panel-ganada";
import { PanelPerdida } from "@/components/pipeline/panel-perdida";
import {
  PanelNuevaOportunidad,
  type DatosNuevaOportunidad,
} from "@/components/pipeline/panel-nueva-oportunidad";
import { TablaCerradas } from "@/components/pipeline/tabla-cerradas";

const COLUMNAS: KanbanColumn[] = config.etapas.map((e) => ({ id: e, title: e }));

const INSTRUCCIONES =
  "Arrastra una tarjeta a otra etapa, o a Ganada o Perdida para cerrarla. Clic derecho (o Mayús + F10) abre su menú.";

function dias(n: number): string {
  return n === 0 ? "Hoy entró a la etapa" : `${plural(n, "día", "días")} en la etapa`;
}

function idDeTarjeta(objetivo: EventTarget): string | null {
  if (!(objetivo instanceof Element)) return null;
  return objetivo.closest("[data-deal-id]")?.getAttribute("data-deal-id") ?? null;
}

function Cargando() {
  return (
    <>
      <PageHeader title="Pipeline" />
      <Card as="div" aria-busy="true">
        <p role="status" className="flex items-center gap-3 px-5 py-10 text-label text-text-muted">
          <LoaderCircle
            aria-hidden
            strokeWidth={1.5}
            className="size-icon animate-spin motion-reduce:animate-none"
          />
          Cargando tu pipeline…
        </p>
      </Card>
    </>
  );
}

export function PaginaPipeline() {
  const { estado, datos, actualizar, reintentar, restablecer } = useCrm();
  const { toast } = useToast();
  const { abrir: abrirPanelNuevo } = usePanelNuevo();
  const router = useRouter();

  const [vista, setVista] = useState<Vista>("abiertas");
  const [filtros, setFiltros] = useState<FiltrosPipeline>(FILTROS_VACIOS);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [zonaActiva, setZonaActiva] = useState<"ganada" | "perdida" | null>(null);

  // Paneles (uno a la vez)
  const [creando, setCreando] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [ganandoId, setGanandoId] = useState<string | null>(null);
  const [perdiendoId, setPerdiendoId] = useState<string | null>(null);

  const empresas = useMemo(() => new Map(datos.empresas.map((e) => [e.id, e])), [datos.empresas]);
  const porId = useMemo(() => new Map(datos.oportunidades.map((o) => [o.id, o])), [datos.oportunidades]);
  const pasos = useMemo(() => proximosPasos(datos.tareas), [datos.tareas]);
  const listaResponsables = useMemo(() => responsables(datos.oportunidades), [datos.oportunidades]);

  const porEstado = useMemo(() => {
    const abiertas: Oportunidad[] = [];
    const ganadas: Oportunidad[] = [];
    const perdidas: Oportunidad[] = [];
    for (const o of datos.oportunidades) {
      if (o.estado === "Abierta" && esEtapaAbierta(o.etapa)) abiertas.push(o);
      else if (o.estado === "Ganada") ganadas.push(o);
      else if (o.estado === "Perdida") perdidas.push(o);
    }
    return { abiertas, ganadas, perdidas };
  }, [datos.oportunidades]);

  const filtradas = useMemo(
    () => ({
      abiertas: filtrarOportunidades(datos, porEstado.abiertas, filtros),
      ganadas: filtrarOportunidades(datos, porEstado.ganadas, filtros),
      perdidas: filtrarOportunidades(datos, porEstado.perdidas, filtros),
    }),
    [datos, porEstado, filtros],
  );

  const resumen = useMemo(() => totales(filtradas.abiertas), [filtradas.abiertas]);

  const tarjetas: KanbanDeal[] = useMemo(
    () =>
      [...filtradas.abiertas]
        .sort((a, b) => b.valor - a.valor)
        .map((o) => {
          const paso = pasos.get(o.id);
          const empresa = empresas.get(o.empresaId)?.nombre ?? "Empresa sin nombre";
          return {
            id: o.id,
            stageId: o.etapa,
            title: estaEstancada(o, HOY) ? `${o.servicio} · Estancada` : o.servicio,
            company: `${empresa} · ${dias(diasEnEtapa(o, HOY))}`,
            amount: o.valor,
            currency: config.moneda,
            nextStep: paso ? tituloTarea(paso) : "Sin próximo paso",
            due: paso ? fechaRelativa(paso.vencimiento, HOY) : undefined,
            overdue: paso ? paso.vencimiento < HOY : false,
            owner: o.responsable || undefined,
          };
        }),
    [filtradas.abiertas, pasos, empresas],
  );

  if (estado === "cargando") return <Cargando />;

  if (estado === "error") {
    return (
      <>
        <PageHeader title="Pipeline" />
        <Card role="alert">
          <CardHeader variant="title" title="No pudimos cargar tu pipeline" />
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

  // ── Acciones ──────────────────────────────────────────────────────────────

  const nombreEmpresa = (o: Oportunidad | undefined | null) =>
    (o && empresas.get(o.empresaId)?.nombre) ?? "";

  function deshacer(respaldo: Respaldo) {
    return { label: "Deshacer", onClick: () => actualizar((d) => restaurar(d, respaldo)) };
  }

  function abrirDetalle(o: Oportunidad) {
    setMenuId(null);
    router.push(rutaOportunidad(o.id));
  }

  function mover(id: string, destino: string) {
    const o = porId.get(id);
    if (!o || !esEtapaAbierta(destino) || o.etapa === destino) return;
    actualizar((d) => moverEtapa(d, id, destino, HOY));
    setMenuId(null);
    toast({
      title: `Pasó a ${destino}`,
      description: `${nombreEmpresa(o)} · probabilidad ${config.probabilidadPorEtapa[destino]}%`,
      tone: "success",
      action: deshacer({ oportunidades: [o] }),
    });
  }

  function pedirCierre(id: string, tipo: "ganada" | "perdida") {
    setMenuId(null);
    if (tipo === "ganada") setGanandoId(id);
    else setPerdiendoId(id);
  }

  function ganar(o: Oportunidad, r: ResultadoGanada) {
    const actividadId = nuevoId("act");
    const proyecto: Proyecto | null = r.entregaProyecto
      ? {
          id: nuevoId("pro"),
          nombre: o.nombre,
          empresaId: o.empresaId,
          oportunidadId: o.id,
          valor: r.valorFinal,
          etapa: "Arranque",
          fechaInicio: HOY,
          fechaEntrega: r.entregaProyecto,
          avance: 0,
          responsable: o.responsable || RESPONSABLE,
        }
      : null;
    const empresa = empresas.get(o.empresaId);
    actualizar((d) =>
      ganarOportunidad(d, o, {
        valorFinal: r.valorFinal,
        hoy: HOY,
        actividadId,
        proyecto,
        resumen: `Ganada por ${formatoMonto(r.valorFinal)}.${proyecto ? " Se creó el proyecto." : ""}`,
      }),
    );
    setGanandoId(null);
    toast({
      title: "Oportunidad ganada",
      description: `${nombreEmpresa(o)} · ${formatoMonto(r.valorFinal)}${proyecto ? " · Proyecto creado en Arranque" : ""}`,
      tone: "success",
      action: deshacer({
        oportunidades: [o],
        empresas: empresa ? [empresa] : [],
        quitarActividades: [actividadId],
        quitarProyectos: proyecto ? [proyecto.id] : [],
      }),
    });
  }

  function perder(o: Oportunidad, motivo: MotivoPerdida, nota: string) {
    const actividadId = nuevoId("act");
    const empresa = empresas.get(o.empresaId);
    actualizar((d) =>
      perderOportunidad(d, o, {
        motivo,
        hoy: HOY,
        actividadId,
        resumen: nota ? `Perdida: ${motivo}. ${nota}` : `Perdida: ${motivo}.`,
      }),
    );
    setPerdiendoId(null);
    toast({
      title: "Oportunidad perdida",
      description: `${nombreEmpresa(o)} · ${motivo}`,
      action: deshacer({
        oportunidades: [o],
        empresas: empresa ? [empresa] : [],
        quitarActividades: [actividadId],
      }),
    });
  }

  function crear(n: DatosNuevaOportunidad) {
    const existente = "id" in n.empresa;
    let empresa: Empresa | undefined;
    if ("id" in n.empresa) {
      empresa = empresas.get(n.empresa.id);
    } else {
      empresa = {
        id: nuevoId("emp"),
        nombre: n.empresa.nombre,
        sitioWeb: n.empresa.sitioWeb,
        industria: "",
        tamano: "",
        pais: "MX",
        fuente: n.fuente,
        estado: "Identificada",
        porQueEncaja: "",
        senalDeCompra: null,
        fechaAlta: HOY,
        responsable: RESPONSABLE,
        ultimaActividad: HOY,
      };
    }
    if (!empresa) return;
    const empresaFinal = empresa;

    const contactoId = "id" in n.contacto ? n.contacto.id : nuevoId("con");
    const contactoNuevo =
      "id" in n.contacto
        ? null
        : {
            id: contactoId,
            empresaId: empresaFinal.id,
            nombre: n.contacto.nombre,
            puesto: n.contacto.puesto,
            correo: n.contacto.correo,
            telefono: "",
            linkedin: "",
            notas: "",
          };

    const opp: Oportunidad = {
      ...oportunidadNueva({
        id: nuevoId("opp"),
        empresa: empresaFinal,
        contactoId,
        servicio: n.servicio,
        valor: n.valor,
        etapa: n.etapa,
        probabilidad: config.probabilidadPorEtapa[n.etapa],
        hoy: HOY,
        responsable: RESPONSABLE,
      }),
      fuente: n.fuente,
      fechaCierreEstimada: n.fechaCierreEstimada,
    };
    const tareaId = nuevoId("tar");
    const respaldo: Respaldo = {
      empresas: existente ? [empresaFinal] : [],
      quitarEmpresas: existente ? [] : [empresaFinal.id],
      quitarContactos: contactoNuevo ? [contactoNuevo.id] : [],
      quitarOportunidades: [opp.id],
      quitarTareas: [tareaId],
    };

    actualizar((d) => {
      let x = existente ? d : crearEmpresa(d, empresaFinal);
      if (contactoNuevo) x = agregarContacto(x, contactoNuevo);
      x = crearOportunidad(x, opp);
      return crearTarea(x, {
        id: tareaId,
        titulo: n.paso.titulo,
        tipo: n.paso.tipo,
        vencimiento: n.paso.vencimiento,
        hora: null,
        prioridad: "Media",
        estado: "Pendiente",
        completadaEl: null,
        oportunidadId: opp.id,
        empresaId: empresaFinal.id,
      });
    });
    setCreando(false);
    const oculta = filtrarOportunidades(datos, [opp], filtros).length === 0 && hayFiltros(filtros);
    toast({
      title: "Oportunidad creada",
      description: `${empresaFinal.nombre} · ${n.etapa}${oculta ? ". Los filtros actuales la ocultan." : ""}`,
      tone: "success",
      action: deshacer(respaldo),
    });
  }

  // ── Arrastre y menú de las tarjetas ───────────────────────────────────────

  function alEmpezarArrastre(e: DragEvent<HTMLDivElement>) {
    setArrastrando(idDeTarjeta(e.target));
  }

  function alTerminarArrastre() {
    setArrastrando(null);
    setZonaActiva(null);
  }

  function soltarEnZona(e: DragEvent<HTMLDivElement>, tipo: "ganada" | "perdida") {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || arrastrando;
    alTerminarArrastre();
    if (id && porId.get(id)?.estado === "Abierta") pedirCierre(id, tipo);
  }

  function sobreZona(e: DragEvent<HTMLDivElement>, tipo: "ganada" | "perdida") {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (zonaActiva !== tipo) setZonaActiva(tipo);
  }

  function abrirMenu(e: MouseEvent<HTMLDivElement>) {
    const id = idDeTarjeta(e.target);
    if (!id) return;
    e.preventDefault();
    setMenuId(id);
  }

  function teclaMenu(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10")) return;
    const id = idDeTarjeta(e.target);
    if (!id) return;
    e.preventDefault();
    setMenuId(id);
  }

  function cambiarFiltro<K extends keyof FiltrosPipeline>(campo: K, valor: FiltrosPipeline[K]) {
    setFiltros((f) => ({ ...f, [campo]: valor }));
  }

  // ── Vista ─────────────────────────────────────────────────────────────────

  const menu = menuId ? (porId.get(menuId) ?? null) : null;
  const ganando = ganandoId ? (porId.get(ganandoId) ?? null) : null;
  const perdiendo = perdiendoId ? (porId.get(perdiendoId) ?? null) : null;
  const conFiltros = hayFiltros(filtros);
  const sinPaso = filtradas.abiertas.filter((o) => !pasos.has(o.id)).length;
  const estancadas = filtradas.abiertas.filter((o) => estaEstancada(o, HOY)).length;

  const botonNueva = (
    <Button icon={Plus} onClick={() => setCreando(true)}>
      Nueva oportunidad
    </Button>
  );

  const paneles = (
    <>
      <PanelNuevaOportunidad
        abierto={creando}
        datos={datos}
        alCerrar={() => setCreando(false)}
        alGuardar={crear}
      />
      <PanelAcciones
        oportunidad={menu}
        empresa={nombreEmpresa(menu)}
        proximoPaso={menu ? pasos.get(menu.id) : undefined}
        alCerrar={() => setMenuId(null)}
        alAbrir={abrirDetalle}
        alMover={(o, etapa: EtapaAbierta) => mover(o.id, etapa)}
        alAgendar={(o) => {
          setMenuId(null);
          abrirPanelNuevo("tarea", { empresaId: o.empresaId, oportunidadId: o.id, tipoTarea: "seguimiento" });
        }}
        alGanar={(o) => pedirCierre(o.id, "ganada")}
        alPerder={(o) => pedirCierre(o.id, "perdida")}
      />
      <PanelGanada
        oportunidad={ganando}
        empresa={nombreEmpresa(ganando)}
        alCerrar={() => setGanandoId(null)}
        alGuardar={ganar}
      />
      <PanelPerdida
        oportunidad={perdiendo}
        empresa={nombreEmpresa(perdiendo)}
        alCerrar={() => setPerdiendoId(null)}
        alGuardar={perder}
      />
    </>
  );

  // Pipeline vacío: no hay ninguna oportunidad abierta ni cerrada.
  if (datos.oportunidades.length === 0) {
    return (
      <>
        <PageHeader title="Pipeline" description="0 oportunidades" actions={botonNueva} />
        <Card as="div">
          <EmptyState
            icon={SquareKanban}
            title="Tu pipeline está vacío"
            description="Crea tu primera oportunidad para una empresa con la que ya hablaste, o ve a Empresas para elegir a quién escribirle."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon={Plus} onClick={() => setCreando(true)}>
                  Crear la primera oportunidad
                </Button>
                <EnlaceAccion href="/empresas">Ir a Empresas</EnlaceAccion>
              </div>
            }
          />
        </Card>
        {paneles}
      </>
    );
  }

  const quitarFiltros = (
    <Button variant="ghost" onClick={() => setFiltros(FILTROS_VACIOS)}>
      Quitar filtros
    </Button>
  );

  const vacioFiltrado = (
    <EmptyState
      size="compact"
      icon={SearchX}
      title="Ninguna oportunidad coincide"
      description="Prueba con otro filtro o búsqueda."
      action={quitarFiltros}
    />
  );

  return (
    <>
      <PageHeader
        title="Pipeline"
        description={`Oportunidades abiertas por etapa${conFiltros ? " · con filtros" : ""}`}
        actions={botonNueva}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Valor abierto"
          value={formatoMonto(resumen.abierto)}
          subtitle={`en ${plural(resumen.cantidad, "oportunidad", "oportunidades")}`}
        />
        <StatCard
          label="Valor ponderado"
          value={formatoMonto(resumen.ponderado)}
          subtitle="según la probabilidad de cada etapa"
        />
        <StatCard
          label="Oportunidades abiertas"
          value={String(resumen.cantidad)}
          subtitle={[
            plural(estancadas, "estancada", "estancadas"),
            plural(sinPaso, "sin próximo paso", "sin próximo paso"),
          ].join(" · ")}
        />
      </div>

      <Card as="div">
        <div className="flex flex-col gap-4 px-card-inset-default pt-5 pb-5">
          <FilterTabs<Vista>
            aria-label="Ver oportunidades"
            tabs={[
              { value: "abiertas", label: "Abiertas", count: filtradas.abiertas.length },
              { value: "ganadas", label: "Ganadas", count: filtradas.ganadas.length },
              { value: "perdidas", label: "Perdidas", count: filtradas.perdidas.length },
            ]}
            value={vista}
            onValueChange={setVista}
          />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <div className="sm:col-span-2">
              <SearchInput
                label="Buscar oportunidades"
                placeholder="Buscar empresa, contacto o servicio"
                value={filtros.texto}
                onValueChange={(v) => cambiarFiltro("texto", v)}
              />
            </div>
            <Select
              label="Servicio"
              hideLabel
              value={filtros.servicio}
              onChange={(e) => cambiarFiltro("servicio", e.target.value)}
              options={[{ value: "", label: "Todos los servicios" }, ...opcionesServicio]}
            />
            <Select
              label="Fuente"
              hideLabel
              value={filtros.fuente}
              onChange={(e) => cambiarFiltro("fuente", e.target.value)}
              options={[{ value: "", label: "Todas las fuentes" }, ...opcionesFuente]}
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
              label="Rango de valor"
              hideLabel
              value={filtros.rango}
              onChange={(e) => cambiarFiltro("rango", e.target.value)}
              options={[
                { value: "", label: "Cualquier valor" },
                ...RANGOS_VALOR.map((r) => ({ value: r.id, label: r.label })),
              ]}
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p role="status" className="text-label text-text-muted">
              {vista === "abiertas"
                ? `Mostrando ${filtradas.abiertas.length} de ${plural(porEstado.abiertas.length, "oportunidad abierta", "oportunidades abiertas")}`
                : vista === "ganadas"
                  ? `Mostrando ${filtradas.ganadas.length} de ${plural(porEstado.ganadas.length, "ganada", "ganadas")}`
                  : `Mostrando ${filtradas.perdidas.length} de ${plural(porEstado.perdidas.length, "perdida", "perdidas")}`}
            </p>
            {conFiltros && (
              <Button variant="ghost" size="sm" onClick={() => setFiltros(FILTROS_VACIOS)}>
                Quitar filtros
              </Button>
            )}
          </div>
        </div>
        {vista !== "abiertas" && (
          <TablaCerradas
            tipo={vista}
            filas={[...filtradas[vista]].sort((a, b) =>
              (b.fechaCierre ?? "").localeCompare(a.fechaCierre ?? ""),
            )}
            empresas={empresas}
            proyectos={datos.proyectos}
            hoy={HOY}
            alAbrir={abrirDetalle}
            vacio={
              conFiltros ? (
                vacioFiltrado
              ) : (
                <EmptyState
                  size="compact"
                  title={vista === "ganadas" ? "Todavía no hay ganadas" : "Ninguna oportunidad perdida"}
                  description="Aparecen aquí cuando cierras una oportunidad desde el tablero."
                />
              )
            }
          />
        )}
      </Card>

      {vista === "abiertas" &&
        (porEstado.abiertas.length === 0 ? (
          <Card as="div">
            <EmptyState
              icon={SquareKanban}
              title="No tienes oportunidades abiertas"
              description="Crea una oportunidad nueva o ve a Empresas para elegir a quién escribirle."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button icon={Plus} onClick={() => setCreando(true)}>
                    Crear oportunidad
                  </Button>
                  <EnlaceAccion href="/empresas">Ir a Empresas</EnlaceAccion>
                </div>
              }
            />
          </Card>
        ) : filtradas.abiertas.length === 0 ? (
          <Card as="div">{vacioFiltrado}</Card>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-label text-text-muted">{INSTRUCCIONES}</p>
            <div
              onDragStart={alEmpezarArrastre}
              onDragEnd={alTerminarArrastre}
              onContextMenu={abrirMenu}
              onKeyDown={teclaMenu}
            >
              <KanbanBoard
                label="Oportunidades abiertas por etapa"
                columns={COLUMNAS}
                deals={tarjetas}
                onMoveDeal={mover}
                onOpenDeal={(id) => {
                  const o = porId.get(id);
                  if (o) abrirDetalle(o);
                }}
                emptyColumnLabel="Sin oportunidades en esta etapa"
                columnMeta={(_, deals) =>
                  `${plural(deals.length, "oportunidad", "oportunidades")} · ${formatoMonto(
                    deals.reduce((s, d) => s + (d.amount ?? 0), 0),
                  )}`
                }
                moveInstructions="Alt + flecha izquierda o derecha para cambiar de etapa. Mayús + F10 abre el menú para cerrarla."
                moveAnnouncement={(deal, columna) =>
                  `${nombreEmpresa(porId.get(deal.id))} pasó a ${columna.title}, probabilidad ${
                    esEtapaAbierta(columna.id) ? config.probabilidadPorEtapa[columna.id] : 0
                  }%.`
                }
              />
            </div>
            {arrastrando && (
              <div className="sticky bottom-4 z-10 grid grid-cols-2 gap-4" aria-hidden>
                <ZonaCierre
                  icono={Trophy}
                  titulo="Ganada"
                  ayuda="Suelta aquí para confirmar el valor final"
                  activa={zonaActiva === "ganada"}
                  alPasar={(e) => sobreZona(e, "ganada")}
                  alSalir={() => setZonaActiva(null)}
                  alSoltar={(e) => soltarEnZona(e, "ganada")}
                />
                <ZonaCierre
                  icono={CircleX}
                  titulo="Perdida"
                  ayuda="Suelta aquí para elegir el motivo"
                  activa={zonaActiva === "perdida"}
                  alPasar={(e) => sobreZona(e, "perdida")}
                  alSalir={() => setZonaActiva(null)}
                  alSoltar={(e) => soltarEnZona(e, "perdida")}
                />
              </div>
            )}
          </div>
        ))}

      {paneles}
    </>
  );
}

interface PropsZona {
  icono: typeof Trophy;
  titulo: string;
  ayuda: string;
  activa: boolean;
  alPasar: (e: DragEvent<HTMLDivElement>) => void;
  alSalir: () => void;
  alSoltar: (e: DragEvent<HTMLDivElement>) => void;
}

/** Zona al pie del tablero para cerrar una oportunidad arrastrándola. Solo aparece al arrastrar. */
function ZonaCierre({ icono: Icono, titulo, ayuda, activa, alPasar, alSalir, alSoltar }: PropsZona) {
  return (
    <div
      onDragOver={alPasar}
      onDragEnter={alPasar}
      onDragLeave={alSalir}
      onDrop={alSoltar}
      className={`flex items-center gap-3 rounded-card border-2 border-dashed p-5 shadow-overlay transition-colors ${
        activa ? "border-text bg-surface-hover" : "border-border-strong bg-surface"
      }`}
    >
      {/* Sin eventos en los hijos: así dragleave no se dispara al pasar sobre el texto. */}
      <Icono aria-hidden strokeWidth={1.5} className="pointer-events-none size-icon shrink-0 text-text" />
      <span className="pointer-events-none flex flex-col">
        <span className="text-label-strong text-text">{titulo}</span>
        <span className="text-label text-text-muted">{ayuda}</span>
      </span>
    </div>
  );
}
