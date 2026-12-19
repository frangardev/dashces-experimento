"use client";

// Detalle de oportunidad: todo lo necesario para decidir el siguiente movimiento en una pantalla.
import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  Button,
  Card,
  CardFooter,
  CardHeader,
  EmptyState,
  HeroPanel,
  PageHeader,
  TaskGroup,
  TaskRow,
  useToast,
} from "@dashces/ui";
import { CalendarPlus, CircleX, LoaderCircle, Pencil, SearchX, Trophy } from "lucide-react";
import { config, HOY } from "@/lib/datos";
import { nuevoId, useCrm } from "@/lib/estado";
import {
  completarTarea,
  crearTarea,
  posponerTarea,
  quitarActividad,
  quitarTarea,
  reabrirTarea,
  registrarActividad,
} from "@/lib/acciones";
import { etiquetaTipo, rutaEmpresa, tituloTarea } from "@/lib/consultas";
import { diasEntre, fechaCorta, fechaLarga, fechaRelativa } from "@/lib/fechas";
import { formatoMonto, plural } from "@/lib/formato";
import {
  diasEnEtapa,
  diasSinActividad,
  ganarOportunidad,
  moverEtapa,
  perderOportunidad,
  proximosPasos,
  restaurar,
  type Respaldo,
} from "@/lib/pipeline";
import {
  actividadesDe,
  diasPorEtapa,
  editarOportunidad,
  etapaDeReferencia,
  fechaConAnio,
  fechaMedia,
  guardarNotas,
  type CambiosOportunidad,
} from "@/lib/oportunidad";
import type { EtapaAbierta, MotivoPerdida, Oportunidad, Proyecto, Tarea } from "@/lib/tipos";
import { RESPONSABLE } from "@/components/opciones";
import { usePanelNuevo } from "@/components/panel-nuevo";
import { EnlaceAccion, EnlaceTexto } from "@/components/enlace";
import { PanelGanada, type ResultadoGanada } from "@/components/pipeline/panel-ganada";
import { PanelPerdida } from "@/components/pipeline/panel-perdida";
import { PanelCompletar, type ResultadoCompletar } from "@/components/hoy/panel-completar";
import { PanelPosponer } from "@/components/hoy/panel-posponer";
import { IndicadorEtapas } from "@/components/oportunidad/indicador-etapas";
import { Historial } from "@/components/oportunidad/historial";
import {
  TarjetaContactos,
  TarjetaDatos,
  TarjetaNotas,
  TarjetaPropuesta,
} from "@/components/oportunidad/columna-lateral";
import { PanelEditar } from "@/components/oportunidad/panel-editar";

// ── Estados de la página ─────────────────────────────────────────────────────

function Cargando() {
  return (
    <>
      <PageHeader title="Oportunidad" />
      <Card as="div" aria-busy="true">
        <p role="status" className="flex items-center gap-3 px-5 py-10 text-label text-text-muted">
          <LoaderCircle
            aria-hidden
            strokeWidth={1.5}
            className="size-icon animate-spin motion-reduce:animate-none"
          />
          Cargando la oportunidad…
        </p>
      </Card>
    </>
  );
}

function ErrorCarga({ reintentar, restablecer }: { reintentar: () => void; restablecer: () => void }) {
  return (
    <>
      <PageHeader title="Oportunidad" />
      <Card role="alert">
        <CardHeader variant="title" title="No pudimos cargar la oportunidad" />
        <div className="flex flex-col gap-4 px-5 pb-5">
          <p className="text-label text-text-muted">
            Los datos guardados en este navegador no se pudieron leer. Vuelve a intentarlo o restablece
            los datos de ejemplo; esto borra los cambios que hayas hecho.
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

function NoEncontrada({ id }: { id: string }) {
  return (
    <>
      <PageHeader title="Oportunidad no encontrada" />
      <Card as="div">
        <EmptyState
          icon={SearchX}
          title="Esta oportunidad no existe"
          description={`No hay ninguna oportunidad con el identificador “${id}”. Puede que el enlace esté mal o que se haya borrado de este navegador.`}
          action={<EnlaceAccion href="/pipeline">Ir al Pipeline</EnlaceAccion>}
        />
      </Card>
    </>
  );
}

function Resumen({ items }: { items: { etiqueta: string; valor: ReactNode }[] }) {
  return (
    <Card as="div">
      <dl className="grid gap-5 px-card-inset-default py-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((i) => (
          <div key={i.etiqueta} className="flex min-w-0 flex-col gap-1">
            <dt className="text-label text-text-muted">{i.etiqueta}</dt>
            <dd className="truncate text-title text-text">{i.valor}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

// ── Página ───────────────────────────────────────────────────────────────────

export function PaginaOportunidad({ id }: { id: string }) {
  const { estado, datos, actualizar, reintentar, restablecer } = useCrm();
  const { toast } = useToast();
  const { abrir: abrirPanelNuevo } = usePanelNuevo();

  const [ganando, setGanando] = useState(false);
  const [perdiendo, setPerdiendo] = useState(false);
  const [editando, setEditando] = useState<"general" | "propuesta" | null>(null);
  const [completando, setCompletando] = useState<Tarea | null>(null);
  const [posponiendo, setPosponiendo] = useState<Tarea | null>(null);
  const completandoRef = useRef<Tarea | null>(null);

  const o = datos.oportunidades.find((x) => x.id === id) ?? null;
  const empresa = o ? datos.empresas.find((e) => e.id === o.empresaId) : undefined;
  const nombreEmpresa = empresa?.nombre ?? "Empresa sin nombre";

  const contactosEmpresa = useMemo(
    () => (o ? datos.contactos.filter((c) => c.empresaId === o.empresaId) : []),
    [datos.contactos, o],
  );
  const contactosPorId = useMemo(() => new Map(datos.contactos.map((c) => [c.id, c])), [datos.contactos]);
  const actividades = useMemo(() => actividadesDe(datos, id), [datos, id]);
  const paso = useMemo(() => proximosPasos(datos.tareas).get(id), [datos.tareas, id]);
  const pendientes = useMemo(
    () => datos.tareas.filter((t) => t.estado === "Pendiente" && t.oportunidadId === id).length,
    [datos.tareas, id],
  );

  if (estado === "cargando") return <Cargando />;
  if (estado === "error") return <ErrorCarga reintentar={reintentar} restablecer={restablecer} />;
  if (!o) return <NoEncontrada id={id} />;

  const oportunidad: Oportunidad = o;
  const abierta = oportunidad.estado === "Abierta";
  const etapaActual = etapaDeReferencia(oportunidad);
  const dias = diasPorEtapa(oportunidad, HOY);
  const proyecto = datos.proyectos.find((p) => p.oportunidadId === oportunidad.id);

  // ── Acciones ──────────────────────────────────────────────────────────────

  function deshacer(respaldo: Respaldo) {
    return { label: "Deshacer", onClick: () => actualizar((d) => restaurar(d, respaldo)) };
  }

  function cambiarEtapa(etapa: EtapaAbierta) {
    if (oportunidad.etapa === etapa) return;
    actualizar((d) => moverEtapa(d, oportunidad.id, etapa, HOY));
    toast({
      title: `Pasó a ${etapa}`,
      description: `${nombreEmpresa} · probabilidad ${config.probabilidadPorEtapa[etapa]}%`,
      tone: "success",
      action: deshacer({ oportunidades: [oportunidad] }),
    });
  }

  function ganar(op: Oportunidad, r: ResultadoGanada) {
    const actividadId = nuevoId("act");
    const nuevoProyecto: Proyecto | null = r.entregaProyecto
      ? {
          id: nuevoId("pro"),
          nombre: op.nombre,
          empresaId: op.empresaId,
          oportunidadId: op.id,
          valor: r.valorFinal,
          etapa: "Arranque",
          fechaInicio: HOY,
          fechaEntrega: r.entregaProyecto,
          avance: 0,
          responsable: op.responsable || RESPONSABLE,
        }
      : null;
    actualizar((d) =>
      ganarOportunidad(d, op, {
        valorFinal: r.valorFinal,
        hoy: HOY,
        actividadId,
        proyecto: nuevoProyecto,
        resumen: `Ganada por ${formatoMonto(r.valorFinal)}.${nuevoProyecto ? " Se creó el proyecto." : ""}`,
      }),
    );
    setGanando(false);
    toast({
      title: "Oportunidad ganada",
      description: `${nombreEmpresa} · ${formatoMonto(r.valorFinal)}${nuevoProyecto ? " · Proyecto creado en Arranque" : ""}`,
      tone: "success",
      action: deshacer({
        oportunidades: [op],
        empresas: empresa ? [empresa] : [],
        quitarActividades: [actividadId],
        quitarProyectos: nuevoProyecto ? [nuevoProyecto.id] : [],
      }),
    });
  }

  function perder(op: Oportunidad, motivo: MotivoPerdida, nota: string) {
    const actividadId = nuevoId("act");
    actualizar((d) =>
      perderOportunidad(d, op, {
        motivo,
        hoy: HOY,
        actividadId,
        resumen: nota ? `Perdida: ${motivo}. ${nota}` : `Perdida: ${motivo}.`,
      }),
    );
    setPerdiendo(false);
    toast({
      title: "Oportunidad perdida",
      description: `${nombreEmpresa} · ${motivo}`,
      action: deshacer({
        oportunidades: [op],
        empresas: empresa ? [empresa] : [],
        quitarActividades: [actividadId],
      }),
    });
  }

  function editar(op: Oportunidad, cambios: CambiosOportunidad) {
    actualizar((d) => editarOportunidad(d, op.id, cambios));
    setEditando(null);
    toast({ title: "Cambios guardados", description: cambios.nombre, tone: "success", action: deshacer({ oportunidades: [op] }) });
  }

  function notas(texto: string) {
    actualizar((d) => guardarNotas(d, oportunidad.id, texto));
    toast({ title: "Notas guardadas", tone: "success", action: deshacer({ oportunidades: [oportunidad] }) });
  }

  function completar(tarea: Tarea) {
    actualizar((d) => completarTarea(d, tarea.id, HOY));
    completandoRef.current = tarea;
    setCompletando(tarea);
  }

  function terminarCompletar(resultado: ResultadoCompletar) {
    const tarea = completandoRef.current;
    if (!tarea) return;
    completandoRef.current = null;
    setCompletando(null);

    const idActividad = resultado.actividad ? nuevoId("act") : null;
    const idSiguiente = resultado.siguiente ? nuevoId("tar") : null;

    actualizar((d) => {
      let x = d;
      if (resultado.actividad && idActividad) {
        x = registrarActividad(x, {
          id: idActividad,
          tipo: resultado.actividad.tipo,
          fecha: HOY,
          resumen: resultado.actividad.resumen,
          oportunidadId: oportunidad.id,
          empresaId: tarea.empresaId,
          contactoId: oportunidad.contactoId,
        });
      }
      if (resultado.siguiente && idSiguiente) {
        x = crearTarea(x, {
          id: idSiguiente,
          titulo: resultado.siguiente.titulo,
          tipo: resultado.siguiente.tipo,
          vencimiento: resultado.siguiente.vencimiento,
          hora: null,
          prioridad: tarea.prioridad,
          estado: "Pendiente",
          completadaEl: null,
          oportunidadId: oportunidad.id,
          empresaId: tarea.empresaId,
        });
      }
      return x;
    });

    const extras = [
      idActividad ? "Actividad registrada" : null,
      resultado.siguiente
        ? `Siguiente: ${resultado.siguiente.titulo} · ${fechaCorta(resultado.siguiente.vencimiento)}`
        : null,
    ].filter(Boolean);

    toast({
      title: "Tarea completada",
      description: extras.length > 0 ? extras.join(" · ") : tituloTarea(tarea),
      tone: "success",
      action: {
        label: "Deshacer",
        onClick: () =>
          actualizar((d) => {
            let x = reabrirTarea(d, tarea.id);
            if (idActividad) x = quitarActividad(x, idActividad);
            if (idSiguiente) x = quitarTarea(x, idSiguiente);
            return x;
          }),
      },
    });
  }

  function posponer(tarea: Tarea, fecha: string) {
    const anterior = tarea.vencimiento;
    actualizar((d) => posponerTarea(d, tarea.id, fecha));
    setPosponiendo(null);
    toast({
      title: "Tarea pospuesta",
      description: `${tituloTarea(tarea)} · ${fechaCorta(fecha)}`,
      action: { label: "Deshacer", onClick: () => actualizar((d) => posponerTarea(d, tarea.id, anterior)) },
    });
  }

  function agendar() {
    abrirPanelNuevo("tarea", {
      empresaId: oportunidad.empresaId,
      oportunidadId: oportunidad.id,
      tipoTarea: "seguimiento",
      titulo: `Dar seguimiento a ${nombreEmpresa}`,
    });
  }

  function registrar() {
    abrirPanelNuevo("actividad", { empresaId: oportunidad.empresaId, oportunidadId: oportunidad.id });
  }

  // ── Vista ─────────────────────────────────────────────────────────────────

  const enlaceEmpresa = (
    <EnlaceTexto href={rutaEmpresa(oportunidad.empresaId)}>{nombreEmpresa}</EnlaceTexto>
  );

  const acciones = abierta ? (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" icon={Pencil} onClick={() => setEditando("general")}>
        Editar
      </Button>
      <Button variant="secondary" icon={CircleX} onClick={() => setPerdiendo(true)}>
        Marcar como perdida
      </Button>
      <Button icon={Trophy} onClick={() => setGanando(true)}>
        Marcar como ganada
      </Button>
    </div>
  ) : undefined;

  const diasActual = diasEnEtapa(oportunidad, HOY);
  const sinActividad = diasSinActividad(oportunidad, HOY);
  const notaEtapa = abierta
    ? [
        diasActual === 0 ? "Entró hoy a esta etapa" : `${plural(diasActual, "día", "días")} en esta etapa`,
        sinActividad === 0 ? "actividad hoy" : `${plural(sinActividad, "día", "días")} sin actividad`,
      ].join(" · ")
    : oportunidad.estado === "Ganada"
      ? "Se ganó desde esta etapa"
      : "Se perdió en esta etapa";

  const cierre = oportunidad.fechaCierreEstimada;
  const resumen = abierta
    ? [
        { etiqueta: "Valor", valor: formatoMonto(oportunidad.valor) },
        { etiqueta: "Probabilidad", valor: `${oportunidad.probabilidad}%` },
        {
          etiqueta: "Cierre estimado",
          valor: cierre ? (
            fechaConAnio(cierre)
          ) : (
            <span className="text-text-faint">Sin fecha</span>
          ),
        },
        { etiqueta: "Responsable", valor: oportunidad.responsable || "Sin responsable" },
      ]
    : [
        { etiqueta: oportunidad.estado === "Ganada" ? "Valor final" : "Valor estimado", valor: formatoMonto(oportunidad.valor) },
        { etiqueta: "Resultado", valor: oportunidad.estado },
        {
          etiqueta: "Cerrada",
          valor: oportunidad.fechaCierre ? fechaConAnio(oportunidad.fechaCierre) : <span className="text-text-faint">Sin fecha</span>,
        },
        { etiqueta: "Responsable", valor: oportunidad.responsable || "Sin responsable" },
      ];

  return (
    <>
      <PageHeader
        title={oportunidad.nombre}
        description={
          <>
            {enlaceEmpresa} · {oportunidad.servicio}
            {abierta ? "" : ` · ${oportunidad.estado}`}
          </>
        }
        actions={acciones}
      />

      {!abierta && <Resultado oportunidad={oportunidad} proyecto={proyecto} />}

      <Resumen items={resumen} />

      <IndicadorEtapas
        actual={etapaActual}
        dias={dias}
        nota={notaEtapa}
        alCambiar={abierta ? cambiarEtapa : undefined}
      />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          {abierta && (
            <ProximoPaso
              paso={paso}
              pendientes={pendientes}
              hoy={HOY}
              alCompletar={completar}
              alPosponer={setPosponiendo}
              alAgendar={agendar}
            />
          )}
          <Historial
            actividades={actividades}
            contactos={contactosPorId}
            empresa={nombreEmpresa}
            hoy={HOY}
            alRegistrar={abierta ? registrar : undefined}
          />
        </div>
        <aside className="flex min-w-0 flex-col gap-4" aria-label="Datos de la oportunidad">
          <TarjetaContactos
            contactos={contactosEmpresa}
            principalId={oportunidad.contactoId}
            empresa={nombreEmpresa}
            hrefEmpresa={rutaEmpresa(oportunidad.empresaId)}
          />
          <TarjetaDatos oportunidad={oportunidad} />
          <TarjetaPropuesta
            oportunidad={oportunidad}
            alAgregar={abierta ? () => setEditando("propuesta") : undefined}
          />
          <TarjetaNotas notas={oportunidad.notas ?? ""} alGuardar={abierta ? notas : undefined} />
        </aside>
      </div>

      <PanelEditar
        oportunidad={editando ? oportunidad : null}
        datos={datos}
        enfocarPropuesta={editando === "propuesta"}
        alCerrar={() => setEditando(null)}
        alGuardar={editar}
      />
      <PanelGanada
        oportunidad={ganando && abierta ? oportunidad : null}
        empresa={nombreEmpresa}
        alCerrar={() => setGanando(false)}
        alGuardar={ganar}
      />
      <PanelPerdida
        oportunidad={perdiendo && abierta ? oportunidad : null}
        empresa={nombreEmpresa}
        alCerrar={() => setPerdiendo(false)}
        alGuardar={perder}
      />
      <PanelCompletar tarea={completando} datos={datos} hoy={HOY} alTerminar={terminarCompletar} />
      <PanelPosponer
        tarea={posponiendo}
        hoy={HOY}
        alCerrar={() => setPosponiendo(null)}
        alPosponer={posponer}
      />
    </>
  );
}

// ── Resultado de una oportunidad cerrada ────────────────────────────────────

function Resultado({ oportunidad: o, proyecto }: { oportunidad: Oportunidad; proyecto: Proyecto | undefined }) {
  const ganada = o.estado === "Ganada";
  const fecha = o.fechaCierre ? ` · ${fechaMedia(o.fechaCierre)}` : "";
  return (
    <Card as="div">
      <HeroPanel
        label={`${ganada ? "Ganada" : "Perdida"}${fecha}`}
        headline={ganada ? `Ganada por ${formatoMonto(o.valor)}.` : `Perdida: ${o.motivoPerdida ?? "sin motivo registrado"}.`}
        secondary={
          ganada
            ? proyecto
              ? `El proyecto va en ${proyecto.etapa}. Esta oportunidad queda de solo lectura.`
              : "Esta oportunidad queda de solo lectura."
            : `Se estimaba en ${formatoMonto(o.valor)}. Esta oportunidad queda de solo lectura.`
        }
      />
    </Card>
  );
}

// ── Próximo paso ────────────────────────────────────────────────────────────

function ProximoPaso({
  paso,
  pendientes,
  hoy,
  alCompletar,
  alPosponer,
  alAgendar,
}: {
  paso: Tarea | undefined;
  pendientes: number;
  hoy: string;
  alCompletar: (t: Tarea) => void;
  alPosponer: (t: Tarea) => void;
  alAgendar: () => void;
}) {
  if (!paso) {
    return (
      <Card inset="compact">
        <CardHeader title="Próximo paso" />
        <EmptyState
          size="compact"
          icon={CalendarPlus}
          title="Sin próximo paso"
          description="Una oportunidad sin siguiente tarea se enfría. Agenda qué sigue y cuándo."
          action={
            <Button variant="secondary" icon={CalendarPlus} onClick={alAgendar}>
              Agendar próximo paso
            </Button>
          }
        />
      </Card>
    );
  }

  const vencida = paso.vencimiento < hoy;
  const esHoy = paso.vencimiento === hoy;
  const fecha = fechaRelativa(paso.vencimiento, hoy);
  const due = paso.hora ? `${fecha} · ${paso.hora}` : fecha;
  const atraso = vencida ? diasEntre(paso.vencimiento, hoy) : 0;
  const otras = pendientes - 1;

  return (
    <Card inset="compact">
      <CardHeader title="Próximo paso" />
      <TaskGroup
        label={vencida ? `Vencida hace ${plural(atraso, "día", "días")}` : esHoy ? "Hoy" : fechaLarga(paso.vencimiento)}
        tone={vencida ? "overdue" : esHoy ? "today" : "upcoming"}
      >
        <TaskRow
          title={tituloTarea(paso)}
          meta={`${etiquetaTipo(paso.tipo)} · Prioridad ${paso.prioridad.toLowerCase()}`}
          due={due}
          dueEmphasis={esHoy}
          status={vencida ? "overdue" : "pending"}
          onDoneChange={(hecha) => {
            if (hecha) alCompletar(paso);
          }}
        />
      </TaskGroup>
      <CardFooter>
        <span>{otras > 0 ? `${plural(otras, "tarea pendiente más", "tareas pendientes más")}` : "Es la única tarea pendiente"}</span>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => alPosponer(paso)}>
            Posponer
          </Button>
          <Button variant="secondary" size="sm" onClick={() => alCompletar(paso)}>
            Completar
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
