"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowRight,
  CalendarClock,
  CalendarPlus,
  CircleCheck,
  Plus,
  TriangleExclamationPoint,
  UserPlus,
  UserSearch,
} from "lucide-react";
import {
  Button,
  Card,
  CardFooter,
  CardHeader,
  EmptyState,
  PageHeader,
  RecordTable,
  TaskGroup,
  TaskRow,
  formatAmount,
  useToast,
} from "@dashces/ui";
import { useCrm, type DatosCrm } from "@/lib/crm";
import { fechaCorta, fechaTitulo, haceDias, vencimientoRelativo } from "@/lib/fechas";
import {
  ETIQUETA_TIPO_TAREA,
  agruparTareas,
  empresasPorInvestigar,
  oportunidadesSinProximoPaso,
  tipoSugeridoPorEtapa,
  type OportunidadSinPaso,
} from "@/lib/hoy";
import type { Empresa, Tarea } from "@/lib/tipos";
import { usePaneles } from "@/components/paneles/Paneles";
import { EnlaceBoton, claseEnlace } from "@/components/EnlaceBoton";

const ID_SIN_PASO = "sin-proximo-paso";
const EMPRESAS_A_MOSTRAR = 5;

function plural(n: number, singular: string, varios: string): string {
  return `${n} ${n === 1 ? singular : varios}`;
}

export function PaginaHoy() {
  const { carga, hoy, reintentar } = useCrm();
  const { abrir } = usePaneles();
  const titulo = fechaTitulo(hoy);
  const nuevaTarea = (
    <Button icon={Plus} onClick={() => abrir({ tipo: "nuevo", formulario: "tarea" })} disabled={carga.estado !== "listo"}>
      Nueva tarea
    </Button>
  );

  if (carga.estado === "cargando") {
    return (
      <>
        <PageHeader title={titulo} description="Cargando tu día…" actions={nuevaTarea} />
        <Cargando />
      </>
    );
  }

  if (carga.estado === "error") {
    return (
      <>
        <PageHeader title={titulo} actions={nuevaTarea} />
        <Card>
          <EmptyState
            role="alert"
            icon={TriangleExclamationPoint}
            title="No se pudieron cargar tus datos"
            description="Revisa tu conexión y vuelve a intentarlo. Tus cambios guardados en este navegador no se perdieron."
            action={<Button onClick={reintentar}>Reintentar</Button>}
          />
        </Card>
      </>
    );
  }

  return <ContenidoHoy datos={carga.datos} titulo={titulo} accion={nuevaTarea} />;
}

function ContenidoHoy({ datos, titulo, accion }: { datos: DatosCrm; titulo: string; accion: React.ReactNode }) {
  const { hoy } = useCrm();
  const grupos = useMemo(() => agruparTareas(datos.tareas, hoy), [datos.tareas, hoy]);
  const sinPaso = useMemo(() => oportunidadesSinProximoPaso(datos, hoy), [datos, hoy]);
  const porInvestigar = useMemo(() => empresasPorInvestigar(datos), [datos]);

  const resumen = [
    grupos.hoy.length ? plural(grupos.hoy.length, "tarea para hoy", "tareas para hoy") : "Sin tareas para hoy",
    grupos.vencidas.length > 0 && plural(grupos.vencidas.length, "vencida", "vencidas"),
    sinPaso.length > 0 &&
      plural(sinPaso.length, "oportunidad sin próximo paso", "oportunidades sin próximo paso"),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <PageHeader title={titulo} description={resumen} actions={accion} />
      <div className="flex flex-col gap-widget">
        <BloqueTareas datos={datos} grupos={grupos} hayOportunidadesSinPaso={sinPaso.length > 0} />
        <BloqueSinPaso filas={sinPaso} />
        <BloqueEmpresas empresas={porInvestigar} tareas={datos.tareas} />
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Tareas

function BloqueTareas({
  datos,
  grupos,
  hayOportunidadesSinPaso,
}: {
  datos: DatosCrm;
  grupos: ReturnType<typeof agruparTareas>;
  hayOportunidadesSinPaso: boolean;
}) {
  const { hoy, completarTarea, reabrirTarea } = useCrm();
  const { abrir, cerrar } = usePaneles();
  const { toast } = useToast();
  const pendientes = grupos.vencidas.length + grupos.hoy.length + grupos.proximas.length;

  function completar(tarea: Tarea) {
    completarTarea(tarea.id);
    abrir({ tipo: "completar", tareaId: tarea.id });
    toast({
      title: "Tarea completada",
      description: tarea.titulo,
      tone: "success",
      action: {
        label: "Deshacer",
        onClick: () => {
          reabrirTarea(tarea.id);
          cerrar();
        },
      },
    });
  }

  function fila(tarea: Tarea, grupo: "vencidas" | "hoy" | "proximas") {
    const hecha = tarea.estado === "Hecha";
    const empresa = datos.empresas.find((e) => e.id === tarea.empresaId);
    const oportunidad = datos.oportunidades.find((o) => o.id === tarea.oportunidadId);
    const enlace = oportunidad
      ? { href: `/oportunidades/${oportunidad.id}`, etiqueta: `Abrir oportunidad ${oportunidad.nombre}` }
      : { href: `/empresas?empresa=${tarea.empresaId}`, etiqueta: `Abrir empresa ${empresa?.nombre ?? ""}` };

    return (
      <TaskRow
        key={tarea.id}
        title={tarea.titulo}
        status={hecha ? "done" : grupo === "vencidas" ? "overdue" : "pending"}
        due={vencimientoRelativo(tarea.vencimiento, hoy, tarea.hora)}
        dueEmphasis={grupo === "hoy"}
        onDoneChange={(done) => (done ? completar(tarea) : reabrirTarea(tarea.id))}
        meta={
          <>
            {ETIQUETA_TIPO_TAREA[tarea.tipo]} ·{" "}
            <Link href={enlace.href} aria-label={enlace.etiqueta} title={enlace.etiqueta} className={claseEnlace}>
              {empresa?.nombre ?? "Sin empresa"}
            </Link>{" "}
            · <span className={tarea.prioridad === "Alta" ? "text-text" : undefined}>Prioridad {tarea.prioridad.toLowerCase()}</span>
          </>
        }
        action={
          hecha
            ? undefined
            : {
                icon: CalendarClock,
                label: `Posponer “${tarea.titulo}”`,
                onClick: () => abrir({ tipo: "posponer", tareaId: tarea.id }),
              }
        }
      />
    );
  }

  const deHoy = [...grupos.hoy, ...grupos.hechasHoy];

  return (
    <Card inset="compact">
      <CardHeader
        variant="title"
        title="Tareas"
        meta={pendientes ? plural(pendientes, "pendiente", "pendientes") : "Al día"}
      />
      {grupos.vencidas.length > 0 && (
        <TaskGroup label={`Vencidas · ${grupos.vencidas.length}`} tone="overdue">
          {grupos.vencidas.map((t) => fila(t, "vencidas"))}
        </TaskGroup>
      )}
      {grupos.hoy.length > 0 ? (
        <TaskGroup label={`Hoy · ${grupos.hoy.length}`} tone="today">
          {deHoy.map((t) => fila(t, "hoy"))}
        </TaskGroup>
      ) : (
        <>
          <EmptyState
            size="compact"
            icon={CircleCheck}
            title="Sin tareas para hoy"
            description={
              hayOportunidadesSinPaso
                ? "Aprovecha para darle un próximo paso a las oportunidades que no tienen uno."
                : "Todas tus oportunidades abiertas tienen un próximo paso."
            }
            action={
              hayOportunidadesSinPaso ? (
                <EnlaceBoton href={`#${ID_SIN_PASO}`} icon={ArrowRight} iconPosition="end" variant="secondary" size="sm">
                  Ver oportunidades sin próximo paso
                </EnlaceBoton>
              ) : undefined
            }
          />
          {grupos.hechasHoy.length > 0 && (
            <TaskGroup label="Hechas hoy" tone="today">
              {grupos.hechasHoy.map((t) => fila(t, "hoy"))}
            </TaskGroup>
          )}
        </>
      )}
      {grupos.proximas.length > 0 && (
        <TaskGroup label={`Próximos 7 días · ${grupos.proximas.length}`} tone="upcoming">
          {grupos.proximas.map((t) => fila(t, "proximas"))}
        </TaskGroup>
      )}
      {grupos.masAdelante > 0 && (
        <CardFooter>
          <span>{plural(grupos.masAdelante, "tarea más vence después", "tareas más vencen después")} de los próximos 7 días.</span>
        </CardFooter>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Oportunidades sin próximo paso

function BloqueSinPaso({ filas }: { filas: OportunidadSinPaso[] }) {
  const { config } = useCrm();
  const { abrir } = usePaneles();

  return (
    <Card id={ID_SIN_PASO} className="scroll-mt-6">
        <CardHeader
          variant="title"
          title="Oportunidades sin próximo paso"
          meta={filas.length ? `${filas.length} sin tarea pendiente` : undefined}
        />
        <RecordTable<OportunidadSinPaso>
          caption="Oportunidades abiertas sin tarea pendiente"
          rows={filas}
          getRowId={(f) => f.oportunidad.id}
          getRowLabel={(f) => f.oportunidad.nombre}
          empty={
            <EmptyState
              size="compact"
              icon={CircleCheck}
              title="Todas tienen próximo paso"
              description="Cada oportunidad abierta tiene al menos una tarea pendiente."
            />
          }
          columns={[
            {
              id: "oportunidad",
              header: "Oportunidad",
              rowHeader: true,
              cell: (f) => (
                <span className="flex flex-col">
                  <Link href={`/oportunidades/${f.oportunidad.id}`} className={`${claseEnlace} text-text`}>
                    {f.empresa?.nombre ?? f.oportunidad.nombre}
                  </Link>
                  <span className="text-caption text-text-muted">{f.oportunidad.servicio}</span>
                </span>
              ),
            },
            { id: "etapa", header: "Etapa", cell: (f) => f.oportunidad.etapa },
            { id: "valor", header: "Valor", align: "end", cell: (f) => formatAmount(f.oportunidad.valor) },
            {
              id: "actividad",
              header: "Sin actividad",
              align: "end",
              cell: (f) =>
                f.diasSinActividad >= config.diasParaEstancada ? (
                  <strong className="font-semibold text-text">{haceDias(f.diasSinActividad)} · estancada</strong>
                ) : (
                  haceDias(f.diasSinActividad)
                ),
            },
            {
              id: "accion",
              header: "Acción",
              hideHeader: true,
              align: "end",
              cell: (f) => (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={CalendarPlus}
                  aria-label={`Agendar próximo paso para ${f.oportunidad.nombre}`}
                  onClick={() =>
                    abrir({
                      tipo: "nuevo",
                      formulario: "tarea",
                      tarea: {
                        empresaId: f.oportunidad.empresaId,
                        oportunidadId: f.oportunidad.id,
                        tipo: tipoSugeridoPorEtapa(f.oportunidad.etapa),
                      },
                    })
                  }
                >
                  Agendar próximo paso
                </Button>
              ),
            },
          ]}
        />
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Empresas por investigar

function BloqueEmpresas({ empresas, tareas }: { empresas: Empresa[]; tareas: Tarea[] }) {
  const { hoy, crearTarea } = useCrm();
  const { abrir } = usePaneles();
  const { toast } = useToast();
  const visibles = empresas.slice(0, EMPRESAS_A_MOSTRAR);

  function tareaBuscarContacto(empresaId: string): Tarea | undefined {
    return tareas.find((t) => t.empresaId === empresaId && t.estado === "Pendiente" && t.tipo === "buscar contacto");
  }

  function crearBusqueda(empresa: Empresa) {
    const tarea = crearTarea({
      titulo: `Buscar contacto en ${empresa.nombre}`,
      tipo: "buscar contacto",
      vencimiento: hoy,
      prioridad: "Media",
      empresaId: empresa.id,
      oportunidadId: null,
    });
    toast({ title: "Tarea creada", description: `${tarea.titulo} · para hoy`, tone: "success" });
  }

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Empresas por investigar"
        meta={empresas.length ? plural(empresas.length, "identificada sin contacto", "identificadas sin contacto") : undefined}
      />
      <RecordTable<Empresa>
        caption="Empresas identificadas más recientes, sin contacto"
        rows={visibles}
        getRowId={(e) => e.id}
        getRowLabel={(e) => e.nombre}
        empty={
          <EmptyState
            size="compact"
            icon={UserSearch}
            title="No hay empresas por investigar"
            description="Todas tus empresas identificadas ya tienen un contacto."
            action={
              <Button variant="secondary" size="sm" icon={Plus} onClick={() => abrir({ tipo: "nuevo", formulario: "empresa" })}>
                Agregar empresa
              </Button>
            }
          />
        }
        columns={[
          {
            id: "empresa",
            header: "Empresa",
            rowHeader: true,
            cell: (e) => (
              <span className="flex max-w-md flex-col">
                <Link href={`/empresas?empresa=${e.id}`} className={`${claseEnlace} text-text`}>
                  {e.nombre}
                </Link>
                <span className="text-caption text-text-muted">{e.porQueEncaja}</span>
              </span>
            ),
          },
          { id: "industria", header: "Industria", cell: (e) => e.industria },
          { id: "alta", header: "Agregada", cell: (e) => fechaCorta(e.fechaAlta) },
          {
            id: "acciones",
            header: "Acciones",
            hideHeader: true,
            align: "end",
            cell: (e) => {
              const pendiente = tareaBuscarContacto(e.id);
              return (
                <span className="flex flex-wrap items-center justify-end gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={UserPlus}
                    aria-label={`Agregar contacto a ${e.nombre}`}
                    onClick={() => abrir({ tipo: "contacto", empresaId: e.id })}
                  >
                    Agregar contacto
                  </Button>
                  {pendiente ? (
                    <span className="px-2 text-caption text-text-muted">
                      Búsqueda agendada · {vencimientoRelativo(pendiente.vencimiento, hoy)}
                    </span>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={UserSearch}
                      aria-label={`Crear tarea Buscar contacto en ${e.nombre}`}
                      onClick={() => crearBusqueda(e)}
                    >
                      Crear tarea “Buscar contacto”
                    </Button>
                  )}
                </span>
              );
            },
          },
        ]}
      />
      <CardFooter>
        <span>
          {empresas.length > EMPRESAS_A_MOSTRAR
            ? `Las ${EMPRESAS_A_MOSTRAR} más recientes de ${empresas.length}.`
            : "Empresas identificadas a las que les falta un contacto."}
        </span>
        <EnlaceBoton href="/empresas?filtro=sin-contacto" variant="ghost" size="sm" icon={ArrowRight} iconPosition="end">
          Ver empresas sin contacto
        </EnlaceBoton>
      </CardFooter>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Cargando

function Cargando() {
  const barra = "animate-pulse rounded-row bg-surface-sunken";
  return (
    <div className="flex flex-col gap-widget" aria-busy="true" role="status" aria-label="Cargando tareas y oportunidades">
      {[5, 3, 3].map((filas, i) => (
        <Card key={i} as="div" aria-hidden>
          <div className="flex flex-col gap-4 p-5">
            <div className={`${barra} h-5 w-48`} />
            {Array.from({ length: filas }, (_, j) => (
              <div key={j} className="flex items-center gap-4">
                <div className={`${barra} size-6 rounded-full`} />
                <div className={`${barra} h-4 flex-1`} />
                <div className={`${barra} h-4 w-16`} />
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
