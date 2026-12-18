"use client";

// Detalle de una oportunidad: todo lo necesario para decidir el siguiente movimiento.
// Encabezado con acciones, etapas, próximo paso, historial y columna lateral.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  CalendarClock,
  CalendarPlus,
  CircleX,
  ExternalLink,
  FileText,
  KanbanSquare,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  SearchX,
  Send,
  StickyNote,
  TriangleAlert,
  Trophy,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  CardFooter,
  CardHeader,
  Checkbox,
  Drawer,
  EmptyState,
  FilterTabs,
  HeroPanel,
  Input,
  PageHeader,
  Select,
  StageStepper,
  TaskGroup,
  TaskRow,
  Textarea,
  Timeline,
  useToast,
  type TimelineItem,
} from "@dashces/ui";
import { config, HOY } from "@/lib/datos";
import { useCRM, type DatosCRM } from "@/lib/estado";
import { compararTareas, ETIQUETA_TIPO_TAREA, formatoMoneda, rutaEmpresa, tituloConVerbo } from "@/lib/consultas";
import { diasEntre, fechaDiaMes, fechaLarga, plural, proximoLunes, sumarDias, vencimientoRelativo } from "@/lib/fechas";
import { usePanel } from "@/components/panel-nuevo";
import type {
  Actividad,
  Contacto,
  Empresa,
  EtapaAbierta,
  Fuente,
  MotivoPerdida,
  Oportunidad,
  Servicio,
  Tarea,
  TipoActividad,
} from "@/lib/tipos";

// ─── Utilidades ──────────────────────────────────────────────────────────────

const ICONO_ACTIVIDAD: Record<TipoActividad, LucideIcon> = {
  llamada: Phone,
  correo: Mail,
  whatsapp: MessageCircle,
  "mensaje de linkedin": Send,
  reunión: Users,
  nota: StickyNote,
};

const ETIQUETA_ACTIVIDAD: Record<TipoActividad, string> = {
  llamada: "Llamadas",
  correo: "Correos",
  whatsapp: "WhatsApp",
  "mensaje de linkedin": "LinkedIn",
  reunión: "Reuniones",
  nota: "Notas",
};

function tituloActividad(tipo: TipoActividad, contacto?: string): string {
  const con = contacto ? ` con ${contacto}` : "";
  const a = contacto ? ` a ${contacto}` : "";
  switch (tipo) {
    case "llamada":
      return `Llamada${con}`;
    case "correo":
      return `Correo${a}`;
    case "whatsapp":
      return `WhatsApp${con}`;
    case "mensaje de linkedin":
      return `Mensaje de LinkedIn${a}`;
    case "reunión":
      return `Reunión${con}`;
    case "nota":
      return "Nota";
  }
}

/** "Hoy", "Ayer", "Hace 3 días" o "Lun 4 ene". */
function haceCuanto(iso: string): string {
  const d = diasEntre(iso, HOY);
  if (d === 0) return "Hoy";
  if (d === 1) return "Ayer";
  if (d > 1 && d < 7) return `Hace ${d} días`;
  return fechaDiaMes(iso);
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const opciones = <T extends string>(valores: readonly T[]) => valores.map((v) => ({ value: v, label: mayuscula(v) }));

/** Días que la oportunidad pasó en cada etapa (suma si volvió a una etapa). */
function diasPorEtapa(opp: Oportunidad): Map<EtapaAbierta, number> {
  const fin = opp.fechaCierre ?? HOY;
  const dias = new Map<EtapaAbierta, number>();
  opp.historialEtapas.forEach((cambio, i) => {
    const hasta = opp.historialEtapas[i + 1]?.desde ?? fin;
    dias.set(cambio.etapa, (dias.get(cambio.etapa) ?? 0) + Math.max(0, diasEntre(cambio.desde, hasta)));
  });
  return dias;
}

/** Última etapa abierta en la que estuvo (para oportunidades cerradas). */
function ultimaEtapaAbierta(opp: Oportunidad): EtapaAbierta | null {
  if (opp.estado === "Abierta") return opp.etapa as EtapaAbierta;
  return opp.historialEtapas.at(-1)?.etapa ?? null;
}

function textoDias(n: number | undefined): string {
  if (n === undefined) return "—";
  if (n === 0) return "Menos de 1 día";
  return plural(n, "día", "días");
}

// ─── Vista ───────────────────────────────────────────────────────────────────

export function VistaOportunidad({ id }: { id: string }) {
  const { datos, carga, reintentar, restablecer } = useCRM();
  const router = useRouter();

  if (carga === "cargando") return <CargandoOportunidad />;

  if (carga === "error") {
    return (
      <>
        <PageHeader title="Oportunidad" />
        <Card>
          <EmptyState
            icon={TriangleAlert}
            headingLevel={2}
            title="No se pudo cargar la oportunidad"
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

  const opp = datos.oportunidades.find((o) => o.id === id);
  if (!opp) {
    return (
      <>
        <PageHeader title="Oportunidad no encontrada" />
        <Card>
          <EmptyState
            icon={SearchX}
            headingLevel={2}
            title="Esta oportunidad no existe"
            description={`No hay ninguna oportunidad con el identificador “${id}”. Puede que el enlace esté mal escrito o que se haya creado en otro navegador.`}
            action={
              <Button icon={KanbanSquare} onClick={() => router.push("/pipeline")}>
                Ir al Pipeline
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  return <Detalle key={opp.id} opp={opp} datos={datos} />;
}

export function CargandoOportunidad() {
  return (
    <div role="status" aria-label="Cargando la oportunidad" className="flex flex-col gap-6">
      <PageHeader title="Oportunidad" description="Cargando…" />
      <div className="flex animate-pulse flex-col gap-4" aria-hidden>
        <div className="rounded-card bg-surface p-12" />
        <div className="rounded-card bg-surface p-8" />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-4 lg:col-span-2">
            <div className="h-widget rounded-card bg-surface" />
          </div>
          <div className="flex flex-col gap-4">
            <div className="rounded-card bg-surface p-12" />
            <div className="rounded-card bg-surface p-12" />
          </div>
        </div>
      </div>
    </div>
  );
}

type Panel = "ganada" | "perdida" | "editar" | "actividad" | "posponer" | null;

function Detalle({ opp, datos }: { opp: Oportunidad; datos: DatosCRM }) {
  const { moverOportunidad, restaurar } = useCRM();
  const { toast } = useToast();
  const [panel, setPanel] = useState<Panel>(null);
  const [abierto, setAbierto] = useState(false);
  const [version, setVersion] = useState(0);

  const empresa = datos.empresas.find((e) => e.id === opp.empresaId);
  const contactos = datos.contactos.filter((c) => c.empresaId === opp.empresaId);
  const abierta = opp.estado === "Abierta";
  const pendientes = datos.tareas
    .filter((t) => t.oportunidadId === opp.id && t.estado === "Pendiente")
    .sort(compararTareas);
  const paso = pendientes[0];

  const abrir = (p: Exclude<Panel, null>) => {
    setPanel(p);
    setVersion((v) => v + 1);
    setAbierto(true);
  };
  const cerrar = () => setAbierto(false);

  const mover = (etapa: EtapaAbierta) => {
    if (!abierta || etapa === opp.etapa) return;
    const antes = datos;
    moverOportunidad(opp.id, etapa);
    toast({
      title: `Movida a ${etapa}`,
      description: `Probabilidad: ${config.probabilidadPorEtapa[etapa]}%`,
      action: { label: "Deshacer", onClick: () => restaurar(antes) },
    });
  };

  const nombreEmpresa = empresa?.nombre ?? "Empresa sin registro";

  return (
    <>
      <PageHeader
        title={opp.nombre}
        description={
          <span className="flex flex-wrap items-center gap-x-2">
            {empresa ? (
              <Link href={rutaEmpresa(empresa.id)} className="text-text underline hover:text-text-muted">
                {empresa.nombre}
              </Link>
            ) : (
              nombreEmpresa
            )}
            <span aria-hidden>·</span>
            <span>{abierta ? opp.etapa : opp.estado}</span>
          </span>
        }
        actions={
          abierta ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={Pencil} onClick={() => abrir("editar")}>
                Editar
              </Button>
              <Button variant="secondary" icon={CircleX} onClick={() => abrir("perdida")}>
                Marcar como perdida
              </Button>
              <Button icon={Trophy} onClick={() => abrir("ganada")}>
                Marcar como ganada
              </Button>
            </div>
          ) : undefined
        }
      />

      <Resumen opp={opp} datos={datos} />

      <TarjetaEtapas opp={opp} alMover={mover} />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          {abierta && (
            <TarjetaProximoPaso
              opp={opp}
              paso={paso}
              otros={pendientes.length - 1}
              nombreEmpresa={nombreEmpresa}
              alPosponer={() => abrir("posponer")}
            />
          )}
          <TarjetaHistorial
            opp={opp}
            actividades={datos.actividades}
            contactos={datos.contactos}
            alRegistrar={abierta ? () => abrir("actividad") : undefined}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <TarjetaContactos opp={opp} contactos={contactos} empresa={empresa} />
          <TarjetaDatos opp={opp} />
          <TarjetaPropuesta opp={opp} alEditar={() => abrir("editar")} />
          <TarjetaNotas key={opp.notas ?? ""} opp={opp} />
        </div>
      </div>

      {panel === "ganada" || panel === "perdida" ? (
        <PanelCierre
          key={version}
          modo={panel}
          opp={opp}
          nombreEmpresa={nombreEmpresa}
          abierto={abierto}
          alCambiarAbierto={setAbierto}
        />
      ) : panel === "editar" ? (
        <PanelEditar key={version} opp={opp} contactos={contactos} abierto={abierto} alCambiarAbierto={setAbierto} />
      ) : panel === "actividad" ? (
        <PanelActividad
          key={version}
          opp={opp}
          contactos={contactos}
          abierto={abierto}
          alCambiarAbierto={setAbierto}
        />
      ) : panel === "posponer" && paso ? (
        <PanelPosponer key={version} tarea={paso} abierto={abierto} alCambiarAbierto={setAbierto} alTerminar={cerrar} />
      ) : null}
    </>
  );
}

// ─── Resumen (valor, probabilidad, cierre, responsable) ─────────────────────

function Dato({ etiqueta, children, nota }: { etiqueta: string; children: ReactNode; nota?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-label text-text-muted">{etiqueta}</dt>
      <dd className="text-title tabular-nums">{children}</dd>
      {nota && <dd className="text-caption text-text-muted">{nota}</dd>}
    </div>
  );
}

function Resumen({ opp, datos }: { opp: Oportunidad; datos: DatosCRM }) {
  const abierta = opp.estado === "Abierta";

  if (!abierta) {
    const ganada = opp.estado === "Ganada";
    const proyecto = ganada ? datos.proyectos.find((p) => p.oportunidadId === opp.id) : undefined;
    const etapa = ultimaEtapaAbierta(opp);
    const cierre = opp.fechaCierre ? fechaLarga(opp.fechaCierre) : "Sin fecha";
    return (
      <Card as="div">
        <HeroPanel
          label="Resultado · Solo lectura"
          headline={ganada ? `Ganada por ${formatoMoneda(opp.valor)}.` : `Perdida: ${opp.motivoPerdida ?? "sin motivo"}.`}
          secondary={
            ganada
              ? `Cerrada el ${cierre}.${proyecto ? ` Proyecto: ${proyecto.nombre} (${proyecto.etapa}).` : ""}`
              : `Cerrada el ${cierre}${etapa ? ` en ${etapa}` : ""}. Valor estimado: ${formatoMoneda(opp.valor)}.`
          }
        />
        <dl className="grid grid-cols-2 gap-4 p-5 md:grid-cols-4">
          <Dato etiqueta={ganada ? "Valor final" : "Valor estimado"}>{formatoMoneda(opp.valor)}</Dato>
          <Dato etiqueta="Resultado">{opp.estado}</Dato>
          <Dato etiqueta="Fecha de cierre">{opp.fechaCierre ? fechaDiaMes(opp.fechaCierre) : "—"}</Dato>
          <Dato etiqueta="Responsable">{opp.responsable}</Dato>
        </dl>
      </Card>
    );
  }

  const ponderado = Math.round((opp.valor * opp.probabilidad) / 100);
  const porDefecto = config.probabilidadPorEtapa[opp.etapa as EtapaAbierta];
  const dCierre = opp.fechaCierreEstimada ? diasEntre(HOY, opp.fechaCierreEstimada) : null;

  return (
    <Card as="div">
      <dl className="grid grid-cols-2 gap-4 p-5 md:grid-cols-4">
        <Dato etiqueta="Valor">{formatoMoneda(opp.valor)}</Dato>
        <Dato
          etiqueta="Probabilidad"
          nota={`Ponderado: ${formatoMoneda(ponderado)}${opp.probabilidad !== porDefecto ? ` · Etapa: ${porDefecto}%` : ""}`}
        >
          {opp.probabilidad}%
        </Dato>
        <Dato
          etiqueta="Cierre estimado"
          nota={
            dCierre === null ? undefined : dCierre < 0 ? (
              <span className="text-danger">Vencido hace {plural(-dCierre, "día", "días")}</span>
            ) : dCierre === 0 ? (
              "Hoy"
            ) : (
              `En ${plural(dCierre, "día", "días")}`
            )
          }
        >
          {opp.fechaCierreEstimada ? fechaDiaMes(opp.fechaCierreEstimada) : "Sin fecha"}
        </Dato>
        <div className="flex min-w-0 flex-col gap-1">
          <dt className="text-label text-text-muted">Responsable</dt>
          <dd className="flex items-center gap-2 text-title">
            <Avatar name={opp.responsable} decorative />
            {opp.responsable}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

// ─── Etapas ──────────────────────────────────────────────────────────────────

function TarjetaEtapas({ opp, alMover }: { opp: Oportunidad; alMover: (etapa: EtapaAbierta) => void }) {
  const abierta = opp.estado === "Abierta";
  const dias = diasPorEtapa(opp);
  const actual = ultimaEtapaAbierta(opp);
  const stages = config.etapas.map((e) => ({ id: e, label: e }));
  const diasActual = actual ? dias.get(actual) : undefined;

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Etapas"
        meta={
          abierta && actual
            ? `${textoDias(diasActual)} en ${actual}`
            : `${opp.estado}${actual ? ` desde ${actual}` : ""}`
        }
      />
      <div className="flex flex-col gap-4 px-5 pb-5">
        <StageStepper stages={stages} current={actual ?? ""} compact />
        {abierta ? (
          <>
            <div role="group" aria-label="Mover a otra etapa" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {config.etapas.map((e) => {
                const esActual = e === opp.etapa;
                return (
                  <Button
                    key={e}
                    size="sm"
                    variant={esActual ? "secondary" : "ghost"}
                    aria-current={esActual ? "step" : undefined}
                    disabled={esActual}
                    title={esActual ? "Etapa actual" : `Mover a ${e} (${config.probabilidadPorEtapa[e]}%)`}
                    onClick={() => alMover(e)}
                  >
                    <span className="flex flex-col items-center">
                      <span className="text-label-sm-strong">{e}</span>
                      <span className="text-caption text-text-muted">{textoDias(dias.get(e))}</span>
                    </span>
                  </Button>
                );
              })}
            </div>
            <p className="text-caption text-text-muted">
              Haz clic en una etapa para mover la oportunidad. La probabilidad cambia a la de la etapa.
            </p>
          </>
        ) : (
          <ul aria-label="Días en cada etapa" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {config.etapas.map((e) => (
              <li key={e} className="flex flex-col items-center rounded-row bg-surface-sunken px-2 py-2">
                <span className="text-label-sm-strong">{e}</span>
                <span className="text-caption text-text-muted">{textoDias(dias.get(e))}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

// ─── Próximo paso ────────────────────────────────────────────────────────────

function TarjetaProximoPaso({
  opp,
  paso,
  otros,
  nombreEmpresa,
  alPosponer,
}: {
  opp: Oportunidad;
  paso: Tarea | undefined;
  otros: number;
  nombreEmpresa: string;
  alPosponer: () => void;
}) {
  const { completarTarea, reabrirTarea } = useCRM();
  const { abrir } = usePanel();
  const { toast } = useToast();

  const agendar = () =>
    abrir({ tipo: "tarea", oportunidadId: opp.id, empresaId: opp.empresaId, titulo: `Dar seguimiento a ${nombreEmpresa}` });

  if (!paso) {
    return (
      <Card>
        <CardHeader variant="title" title="Próximo paso" />
        <EmptyState
          size="compact"
          icon={CalendarPlus}
          title="Sin próximo paso"
          description="Sin una tarea agendada, la oportunidad se enfría. Decide qué sigue y cuándo."
          action={
            <Button icon={CalendarPlus} onClick={agendar}>
              Agendar próximo paso
            </Button>
          }
        />
      </Card>
    );
  }

  const vencida = paso.vencimiento < HOY;
  const esHoy = paso.vencimiento === HOY;
  const titulo = tituloConVerbo(paso.titulo);

  const completar = () => {
    completarTarea(paso.id);
    toast({
      title: "Paso completado",
      description: otros > 0 ? titulo : `${titulo} · Agenda el siguiente paso`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => reabrirTarea(paso.id) },
    });
  };

  return (
    <Card inset="compact">
      <CardHeader variant="title" title="Próximo paso" />
      <TaskGroup
        label={vencida ? "Vencido" : esHoy ? "Hoy" : fechaLarga(paso.vencimiento)}
        tone={vencida ? "overdue" : esHoy ? "today" : "upcoming"}
      >
        <TaskRow
          title={titulo}
          meta={`${ETIQUETA_TIPO_TAREA[paso.tipo]} · Prioridad ${paso.prioridad.toLowerCase()}`}
          due={vencimientoRelativo(paso.vencimiento, HOY, paso.hora)}
          dueEmphasis={esHoy}
          status={vencida ? "overdue" : "pending"}
          onDoneChange={(hecha) => hecha && completar()}
          action={{ icon: CalendarClock, label: `Posponer: ${titulo}`, onClick: alPosponer }}
        />
      </TaskGroup>
      <CardFooter>
        <span>{otros > 0 ? `${plural(otros, "paso pendiente más", "pasos pendientes más")}` : "Es el único paso pendiente"}</span>
        <span className="flex gap-1">
          <Button variant="ghost" size="sm" icon={CalendarClock} onClick={alPosponer}>
            Posponer
          </Button>
          <Button variant="ghost" size="sm" onClick={completar}>
            Completar
          </Button>
        </span>
      </CardFooter>
    </Card>
  );
}

// ─── Historial ───────────────────────────────────────────────────────────────

function TarjetaHistorial({
  opp,
  actividades,
  contactos,
  alRegistrar,
}: {
  opp: Oportunidad;
  actividades: Actividad[];
  contactos: Contacto[];
  alRegistrar?: () => void;
}) {
  const [filtro, setFiltro] = useState<TipoActividad | "todas">("todas");

  const propias = useMemo(
    () =>
      actividades
        .filter((a) => a.oportunidadId === opp.id)
        .sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0)),
    [actividades, opp.id],
  );
  const nombreContacto = useMemo(() => new Map(contactos.map((c) => [c.id, c.nombre])), [contactos]);

  const conteo = new Map<TipoActividad, number>();
  for (const a of propias) conteo.set(a.tipo, (conteo.get(a.tipo) ?? 0) + 1);
  const tabs = [
    { value: "todas" as const, label: "Todas", count: propias.length },
    ...config.tiposActividad
      .filter((t) => conteo.has(t))
      .map((t) => ({ value: t, label: ETIQUETA_ACTIVIDAD[t], count: conteo.get(t) })),
  ];
  const activo = filtro !== "todas" && !conteo.has(filtro) ? "todas" : filtro;
  const visibles = activo === "todas" ? propias : propias.filter((a) => a.tipo === activo);

  const items: TimelineItem[] = visibles.map((a) => ({
    id: a.id,
    icon: ICONO_ACTIVIDAD[a.tipo],
    title: tituloActividad(a.tipo, nombreContacto.get(a.contactoId)),
    description: a.resumen,
    time: haceCuanto(a.fecha),
    dateTime: a.fecha,
  }));

  const registrar = alRegistrar && (
    <Button variant="secondary" size="sm" icon={Plus} onClick={alRegistrar}>
      Registrar actividad
    </Button>
  );

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Historial de actividades"
        meta={plural(propias.length, "actividad", "actividades")}
        actions={propias.length > 0 ? registrar : undefined}
      />
      {propias.length === 0 ? (
        <EmptyState
          size="compact"
          icon={MessageCircle}
          title="Sin actividades todavía"
          description={
            alRegistrar
              ? "Registra cada llamada, correo o reunión para saber qué se habló antes del siguiente contacto."
              : "No se registró ninguna actividad para esta oportunidad."
          }
          action={registrar}
        />
      ) : (
        <div className="flex flex-col gap-4 px-5 pb-5">
          {tabs.length > 2 && (
            <FilterTabs<TipoActividad | "todas">
              aria-label="Filtrar actividades por tipo"
              tabs={tabs}
              value={activo}
              onValueChange={setFiltro}
            />
          )}
          <Timeline label={`Actividades de ${opp.nombre}`} items={items} />
        </div>
      )}
    </Card>
  );
}

// ─── Columna lateral ─────────────────────────────────────────────────────────

function Canal({ href, icon: Icon, children, externo }: { href: string; icon: LucideIcon; children: ReactNode; externo?: boolean }) {
  return (
    <a
      href={href}
      target={externo ? "_blank" : undefined}
      rel={externo ? "noreferrer" : undefined}
      className="flex min-w-0 items-center gap-2 text-label text-text-muted hover:text-text focus-visible:text-text"
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="truncate">{children}</span>
    </a>
  );
}

function TarjetaContactos({ opp, contactos, empresa }: { opp: Oportunidad; contactos: Contacto[]; empresa?: Empresa }) {
  const { abrir } = usePanel();
  const ordenados = [...contactos].sort((a, b) => (a.id === opp.contactoId ? -1 : b.id === opp.contactoId ? 1 : 0));
  const agregar =
    empresa && opp.estado === "Abierta" ? (
      <Button variant="ghost" size="sm" icon={UserPlus} onClick={() => abrir({ tipo: "contacto", empresaId: empresa.id })}>
        Agregar
      </Button>
    ) : undefined;

  return (
    <Card>
      <CardHeader variant="title" title="Contactos" meta={String(contactos.length)} actions={agregar} />
      <div className="px-5 pb-5">
        {ordenados.length === 0 ? (
          <p className="text-label text-text-muted">{empresa?.nombre ?? "La empresa"} no tiene contactos registrados.</p>
        ) : (
          <ul className="flex flex-col gap-5">
            {ordenados.map((c) => (
              <li key={c.id} className="flex flex-col gap-2">
                <span className="flex items-center gap-3">
                  <Avatar name={c.nombre} decorative />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-body-strong">{c.nombre}</span>
                    <span className="truncate text-caption text-text-muted">
                      {[c.puesto, c.id === opp.contactoId ? "Contacto principal" : ""].filter(Boolean).join(" · ") ||
                        "Sin puesto"}
                    </span>
                  </span>
                </span>
                <span className="flex flex-col gap-1 pl-10">
                  {c.correo && (
                    <Canal href={`mailto:${c.correo}`} icon={Mail}>
                      {c.correo}
                    </Canal>
                  )}
                  {c.telefono && (
                    <Canal href={`tel:${c.telefono.replace(/\s+/g, "")}`} icon={Phone}>
                      {c.telefono}
                    </Canal>
                  )}
                  {c.linkedin && (
                    <Canal href={c.linkedin.startsWith("http") ? c.linkedin : `https://${c.linkedin}`} icon={ExternalLink} externo>
                      LinkedIn
                    </Canal>
                  )}
                  {!c.correo && !c.telefono && !c.linkedin && (
                    <span className="text-caption text-text-muted">Sin canales registrados</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function ListaDatos({ filas }: { filas: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 px-5 pb-5 text-label">
      {filas.map(([etiqueta, valor]) => (
        <div key={etiqueta} className="contents">
          <dt className="text-text-muted">{etiqueta}</dt>
          <dd className="min-w-0 break-words">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

function TarjetaDatos({ opp }: { opp: Oportunidad }) {
  return (
    <Card>
      <CardHeader variant="title" title="Datos" />
      <ListaDatos
        filas={[
          ["Servicio", opp.servicio],
          ["Fuente", opp.fuente],
          ["Creada", fechaDiaMes(opp.fechaCreacion)],
          ["Cierre estimado", opp.fechaCierreEstimada ? fechaDiaMes(opp.fechaCierreEstimada) : "Sin fecha"],
          ["Última actividad", haceCuanto(opp.ultimaActividad)],
        ]}
      />
    </Card>
  );
}

function TarjetaPropuesta({ opp, alEditar }: { opp: Oportunidad; alEditar: () => void }) {
  const p = opp.propuesta;
  const abierta = opp.estado === "Abierta";
  return (
    <Card>
      <CardHeader
        variant="title"
        title="Propuesta"
        actions={
          abierta ? (
            <Button variant="ghost" size="sm" icon={p ? Pencil : Plus} onClick={alEditar}>
              {p ? "Editar" : "Agregar"}
            </Button>
          ) : undefined
        }
      />
      {p ? (
        <div className="flex flex-col gap-3">
          <ListaDatos
            filas={[
              ["Enviada", fechaDiaMes(p.fechaEnvio)],
              ["Monto", <span key="m" className="tabular-nums">{formatoMoneda(p.monto)}</span>],
            ]}
          />
          <div className="px-5 pb-5">
            <Canal href={p.enlace} icon={FileText} externo>
              {p.enlace.replace(/^https?:\/\//, "")}
            </Canal>
          </div>
        </div>
      ) : (
        <p className="px-5 pb-5 text-label text-text-muted">
          {abierta ? "Todavía no envías la propuesta." : "No se envió propuesta."}
        </p>
      )}
    </Card>
  );
}

function TarjetaNotas({ opp }: { opp: Oportunidad }) {
  const { editarOportunidad } = useCRM();
  const { toast } = useToast();
  const [texto, setTexto] = useState(opp.notas ?? "");
  const abierta = opp.estado === "Abierta";
  const cambio = texto.trim() !== (opp.notas ?? "").trim();

  return (
    <Card>
      <CardHeader variant="title" title="Notas" />
      <div className="px-5 pb-5">
        {abierta ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              editarOportunidad(opp.id, { notas: texto.trim() });
              toast({ title: "Notas guardadas", tone: "success" });
            }}
          >
            <Textarea
              label="Notas de la oportunidad"
              hideLabel
              rows={4}
              placeholder="Quién decide, objeciones, acuerdos…"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
            {cambio && (
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setTexto(opp.notas ?? "")}>
                  Descartar
                </Button>
                <Button type="submit" variant="secondary" size="sm">
                  Guardar notas
                </Button>
              </div>
            )}
          </form>
        ) : (
          <p className="whitespace-pre-line text-body">{opp.notas || <span className="text-text-muted">Sin notas.</span>}</p>
        )}
      </div>
    </Card>
  );
}

// ─── Paneles ─────────────────────────────────────────────────────────────────

interface PropsPanel {
  abierto: boolean;
  alCambiarAbierto: (abierto: boolean) => void;
}

function PiePanel({ form, texto, alCancelar }: { form: string; texto: string; alCancelar: () => void }) {
  return (
    <div className="flex justify-end gap-2">
      <Button variant="secondary" onClick={alCancelar}>
        Cancelar
      </Button>
      <Button type="submit" form={form}>
        {texto}
      </Button>
    </div>
  );
}

const ID_CIERRE = "form-cierre-oportunidad";

function PanelCierre({
  modo,
  opp,
  nombreEmpresa,
  abierto,
  alCambiarAbierto,
}: PropsPanel & { modo: "ganada" | "perdida"; opp: Oportunidad; nombreEmpresa: string }) {
  const { datos, ganarOportunidad, perderOportunidad, restaurar } = useCRM();
  const { toast } = useToast();
  const [valorFinal, setValorFinal] = useState(String(opp.propuesta?.monto ?? opp.valor));
  const [conProyecto, setConProyecto] = useState(true);
  const [nombreProyecto, setNombreProyecto] = useState(`${opp.servicio} · ${nombreEmpresa}`);
  const [entrega, setEntrega] = useState(sumarDias(HOY, 42));
  const [motivo, setMotivo] = useState<MotivoPerdida | "">("");
  const [errores, setErrores] = useState<Record<string, string>>({});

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
        title: `Ganada: ${nombreEmpresa}`,
        description: conProyecto
          ? `${formatoMoneda(monto)} · Proyecto creado en Arranque`
          : `${formatoMoneda(monto)} · ${nombreEmpresa} ahora es cliente`,
        tone: "success",
        action: { label: "Deshacer", onClick: () => restaurar(antes) },
      });
    } else {
      if (!motivo) err.motivo = "Elige el motivo. Sirve para entender por qué se pierden las ventas.";
      setErrores(err);
      if (!motivo) return;
      perderOportunidad(opp.id, motivo);
      toast({
        title: `Perdida: ${nombreEmpresa}`,
        description: motivo,
        action: { label: "Deshacer", onClick: () => restaurar(antes) },
      });
    }
    alCambiarAbierto(false);
  };

  const titulo = modo === "ganada" ? "Marcar como ganada" : "Marcar como perdida";

  return (
    <Drawer
      open={abierto}
      onOpenChange={alCambiarAbierto}
      title={titulo}
      description={`${opp.nombre} · ${opp.etapa} · ${formatoMoneda(opp.valor)}`}
      footer={<PiePanel form={ID_CIERRE} texto={titulo} alCancelar={() => alCambiarAbierto(false)} />}
    >
      <form id={ID_CIERRE} noValidate onSubmit={enviar} className="flex flex-col gap-4">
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
            <Checkbox label="Crear el proyecto" checked={conProyecto} onCheckedChange={setConProyecto} />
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
    </Drawer>
  );
}

const ID_EDITAR = "form-editar-oportunidad";

function PanelEditar({ opp, contactos, abierto, alCambiarAbierto }: PropsPanel & { opp: Oportunidad; contactos: Contacto[] }) {
  const { editarOportunidad } = useCRM();
  const { toast } = useToast();
  const [nombre, setNombre] = useState(opp.nombre);
  const [valor, setValor] = useState(String(opp.valor));
  const [probabilidad, setProbabilidad] = useState(String(opp.probabilidad));
  const [cierre, setCierre] = useState(opp.fechaCierreEstimada ?? "");
  const [responsable, setResponsable] = useState(opp.responsable);
  const [servicio, setServicio] = useState<Servicio>(opp.servicio);
  const [fuente, setFuente] = useState<Fuente>(opp.fuente);
  const [contactoId, setContactoId] = useState(opp.contactoId);
  const [enlace, setEnlace] = useState(opp.propuesta?.enlace ?? "");
  const [envio, setEnvio] = useState(opp.propuesta?.fechaEnvio ?? "");
  const [monto, setMonto] = useState(opp.propuesta ? String(opp.propuesta.monto) : "");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const porDefecto = config.probabilidadPorEtapa[opp.etapa as EtapaAbierta];

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    const v = Number(valor);
    const p = Number(probabilidad);
    if (!nombre.trim()) err.nombre = "Escribe el nombre de la oportunidad.";
    if (!valor || !Number.isFinite(v) || v <= 0) err.valor = "Escribe un monto mayor a cero.";
    if (probabilidad === "" || !Number.isInteger(p) || p < 0 || p > 100) err.probabilidad = "Escribe un número entero de 0 a 100.";
    if (!responsable.trim()) err.responsable = "Escribe quién lleva la oportunidad.";
    const hayPropuesta = Boolean(enlace.trim() || envio || monto);
    const m = Number(monto);
    if (hayPropuesta) {
      if (!enlace.trim()) err.enlace = "Escribe el enlace o el nombre del archivo.";
      if (!envio) err.envio = "Elige cuándo la enviaste.";
      else if (envio > HOY) err.envio = "La fecha de envío no puede ser futura.";
      if (!monto || !Number.isFinite(m) || m <= 0) err.monto = "Escribe el monto de la propuesta.";
    }
    setErrores(err);
    if (Object.keys(err).length) return;
    editarOportunidad(opp.id, {
      nombre: nombre.trim(),
      valor: v,
      probabilidad: p,
      fechaCierreEstimada: cierre || null,
      responsable: responsable.trim(),
      servicio,
      fuente,
      contactoId,
      propuesta: hayPropuesta ? { enlace: enlace.trim(), fechaEnvio: envio, monto: m } : null,
    });
    toast({ title: "Oportunidad actualizada", description: nombre.trim(), tone: "success" });
    alCambiarAbierto(false);
  };

  return (
    <Drawer
      open={abierto}
      onOpenChange={alCambiarAbierto}
      title="Editar oportunidad"
      description={opp.nombre}
      footer={<PiePanel form={ID_EDITAR} texto="Guardar" alCancelar={() => alCambiarAbierto(false)} />}
    >
      <form id={ID_EDITAR} noValidate onSubmit={enviar} className="flex flex-col gap-4">
        <Input label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Valor"
            type="number"
            inputMode="numeric"
            min={0}
            hint="Monto sin IVA, en MXN"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            error={errores.valor}
          />
          <Input
            label="Probabilidad (%)"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            hint={`Por defecto en ${opp.etapa}: ${porDefecto}%`}
            value={probabilidad}
            onChange={(e) => setProbabilidad(e.target.value)}
            error={errores.probabilidad}
          />
          <Input label="Cierre estimado" type="date" value={cierre} onChange={(e) => setCierre(e.target.value)} hint="Opcional" />
          <Input
            label="Responsable"
            value={responsable}
            onChange={(e) => setResponsable(e.target.value)}
            error={errores.responsable}
          />
          <Select
            label="Servicio"
            options={opciones(config.servicios)}
            value={servicio}
            onChange={(e) => setServicio(e.target.value as Servicio)}
          />
          <Select label="Fuente" options={opciones(config.fuentes)} value={fuente} onChange={(e) => setFuente(e.target.value as Fuente)} />
        </div>
        {contactos.length > 0 && (
          <Select
            label="Contacto principal"
            options={contactos.map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre }))}
            value={contactoId}
            onChange={(e) => setContactoId(e.target.value)}
          />
        )}
        <fieldset className="flex flex-col gap-4">
          <legend className="pb-3 text-body-strong text-text">Propuesta</legend>
          <Input
            label="Archivo o enlace"
            placeholder="https://docs.ejemplo.com/propuesta"
            hint="Déjalo todo vacío si todavía no la envías."
            value={enlace}
            onChange={(e) => setEnlace(e.target.value)}
            error={errores.enlace}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Fecha de envío" type="date" max={HOY} value={envio} onChange={(e) => setEnvio(e.target.value)} error={errores.envio} />
            <Input
              label="Monto"
              type="number"
              inputMode="numeric"
              min={0}
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              error={errores.monto}
            />
          </div>
        </fieldset>
      </form>
    </Drawer>
  );
}

const ID_ACTIVIDAD = "form-actividad-oportunidad";

function PanelActividad({ opp, contactos, abierto, alCambiarAbierto }: PropsPanel & { opp: Oportunidad; contactos: Contacto[] }) {
  const { registrarActividad } = useCRM();
  const { toast } = useToast();
  const [tipo, setTipo] = useState<TipoActividad>("llamada");
  const [fecha, setFecha] = useState(HOY);
  const [resumen, setResumen] = useState("");
  const [contactoId, setContactoId] = useState(
    contactos.some((c) => c.id === opp.contactoId) ? opp.contactoId : (contactos[0]?.id ?? ""),
  );
  const [errores, setErrores] = useState<Record<string, string>>({});

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!resumen.trim()) err.resumen = "Escribe qué pasó.";
    if (!fecha) err.fecha = "Elige la fecha.";
    else if (fecha > HOY) err.fecha = "La actividad ya debió ocurrir.";
    setErrores(err);
    if (Object.keys(err).length) return;
    registrarActividad({ tipo, fecha, resumen, oportunidadId: opp.id, empresaId: opp.empresaId, contactoId });
    toast({ title: "Actividad registrada", description: resumen.trim(), tone: "success" });
    alCambiarAbierto(false);
  };

  return (
    <Drawer
      open={abierto}
      onOpenChange={alCambiarAbierto}
      title="Registrar actividad"
      description={opp.nombre}
      footer={<PiePanel form={ID_ACTIVIDAD} texto="Registrar" alCancelar={() => alCambiarAbierto(false)} />}
    >
      <form id={ID_ACTIVIDAD} noValidate onSubmit={enviar} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Tipo"
            options={opciones(config.tiposActividad)}
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoActividad)}
          />
          <Input label="Fecha" type="date" max={HOY} value={fecha} onChange={(e) => setFecha(e.target.value)} error={errores.fecha} />
        </div>
        <Textarea
          label="Resumen"
          placeholder="Pidió la propuesta con dos opciones de alcance."
          value={resumen}
          onChange={(e) => setResumen(e.target.value)}
          error={errores.resumen}
        />
        {contactos.length > 0 ? (
          <Select
            label="Contacto"
            options={contactos.map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre }))}
            value={contactoId}
            onChange={(e) => setContactoId(e.target.value)}
          />
        ) : (
          <p className="text-label text-text-muted">La empresa no tiene contactos; la actividad quedará sin contacto.</p>
        )}
      </form>
    </Drawer>
  );
}

const ID_POSPONER = "form-posponer-paso";

function PanelPosponer({ tarea, abierto, alCambiarAbierto, alTerminar }: PropsPanel & { tarea: Tarea; alTerminar: () => void }) {
  const { posponerTarea } = useCRM();
  const { toast } = useToast();
  const manana = sumarDias(HOY, 1);
  const lunes = proximoLunes(HOY);
  const [fecha, setFecha] = useState("");
  const [error, setError] = useState<string>();
  const titulo = tituloConVerbo(tarea.titulo);

  const posponer = (nueva: string) => {
    const anterior = tarea.vencimiento;
    posponerTarea(tarea.id, nueva);
    toast({
      title: "Paso pospuesto",
      description: `${titulo} · ${fechaDiaMes(nueva)}`,
      action: { label: "Deshacer", onClick: () => posponerTarea(tarea.id, anterior) },
    });
    alTerminar();
  };

  return (
    <Drawer
      open={abierto}
      onOpenChange={alCambiarAbierto}
      title="Posponer próximo paso"
      description={titulo}
      footer={<PiePanel form={ID_POSPONER} texto="Posponer" alCancelar={() => alCambiarAbierto(false)} />}
    >
      <form
        id={ID_POSPONER}
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!fecha) return setError("Elige una fecha o usa una de las opciones rápidas.");
          if (fecha <= HOY) return setError("Elige una fecha posterior a hoy.");
          posponer(fecha);
        }}
      >
        <div className="flex flex-col gap-2">
          <Button variant="secondary" fullWidth onClick={() => posponer(manana)}>
            {`Mañana · ${fechaDiaMes(manana)}`}
          </Button>
          <Button variant="secondary" fullWidth onClick={() => posponer(lunes)}>
            {`La próxima semana · ${fechaDiaMes(lunes)}`}
          </Button>
        </div>
        <Input
          label="Elegir fecha"
          type="date"
          min={manana}
          value={fecha}
          onChange={(e) => {
            setFecha(e.target.value);
            setError(undefined);
          }}
          error={error}
        />
      </form>
    </Drawer>
  );
}
