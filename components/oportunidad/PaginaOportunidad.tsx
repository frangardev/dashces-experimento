"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CalendarPlus,
  Check,
  CircleX,
  FileText,
  Mail,
  MessageCircle,
  MessageSquare,
  NotebookPen,
  Pencil,
  Phone,
  Plus,
  SearchX,
  StickyNote,
  Trophy,
  TriangleAlert,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  CardFooter,
  CardHeader,
  EmptyState,
  FilterTabs,
  IconButton,
  PageHeader,
  StageStepper,
  StatCard,
  TaskGroup,
  TaskRow,
  Timeline,
  useToast,
  type TaskGroupTone,
  type TimelineItem,
} from "@dashces/ui";
import { HOY, config } from "@/lib/datos";
import { reintentarCarga, restablecerDatos, useCrm, type DatosCrm } from "@/lib/estado";
import {
  completarTarea,
  contactosDeEmpresa,
  diasEnEtapa,
  diasPorEtapa,
  diasSinActividad,
  empresaPorId,
  estaEstancada,
  moverOportunidad,
  ordenarTareas,
  pasoSugerido,
  tareasPendientesDe,
  tituloConVerbo,
} from "@/lib/crm";
import { diaCorto, diasEntre, fechaCorta, haceDias, vencimientoRelativo } from "@/lib/fechas";
import { capitalizar, moneda, plural } from "@/lib/formato";
import type { Actividad, Contacto, EtapaAbierta, Oportunidad, Tarea, TipoActividad } from "@/lib/tipos";
import { Enlace } from "@/components/Enlace";
import { usePanelNuevo } from "@/components/PanelNuevo";
import { CompletarTarea } from "@/components/hoy/CompletarTarea";
import { PosponerTarea } from "@/components/hoy/PosponerTarea";
import { CerrarOportunidad, type Cierre } from "@/components/pipeline/CerrarOportunidad";
import { EditarOportunidad } from "@/components/oportunidad/EditarOportunidad";

// ---------- formato ----------

const fmtConAnio = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** "2 ene 2027". */
function fechaConAnio(iso: string): string {
  const [a, m, d] = iso.split("-").map(Number);
  return fmtConAnio.format(new Date(Date.UTC(a, m - 1, d))).replaceAll(".", "").replaceAll(" de ", " ");
}

/** "Hoy", "Ayer", "Hace 3 días" para lo reciente; "8 dic" para lo antiguo. */
function cuando(iso: string): string {
  return diasEntre(iso, HOY) < 7 ? haceDias(iso, HOY) : fechaCorta(iso);
}

const ICONO_ACTIVIDAD: Record<TipoActividad, LucideIcon> = {
  llamada: Phone,
  correo: Mail,
  whatsapp: MessageCircle,
  "mensaje de linkedin": MessageSquare,
  reunión: Users,
  nota: StickyNote,
};

const NOMBRE_FILTRO: Record<TipoActividad, string> = {
  llamada: "Llamadas",
  correo: "Correos",
  whatsapp: "WhatsApp",
  "mensaje de linkedin": "LinkedIn",
  reunión: "Reuniones",
  nota: "Notas",
};

function tituloActividad(a: Actividad, contacto: Contacto | undefined): string {
  const quien = contacto?.nombre;
  switch (a.tipo) {
    case "llamada":
      return quien ? `Llamada con ${quien}` : "Llamada";
    case "correo":
      return quien ? `Correo a ${quien}` : "Correo";
    case "whatsapp":
      return quien ? `WhatsApp con ${quien}` : "WhatsApp";
    case "mensaje de linkedin":
      return quien ? `Mensaje de LinkedIn a ${quien}` : "Mensaje de LinkedIn";
    case "reunión":
      return quien ? `Reunión con ${quien}` : "Reunión";
    case "nota":
      return "Nota";
  }
}

const esEnlace = (texto: string) => /^https?:\/\//i.test(texto);

// ---------- página ----------

export function PaginaOportunidad({ id }: { id: string }) {
  const { estado } = useCrm();
  const router = useRouter();

  if (estado.estado === "cargando") {
    return (
      <>
        <PageHeader title="Oportunidad" description="Cargando…" />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-5 py-10 text-center text-body text-text-muted">
            Cargando la oportunidad…
          </p>
        </Card>
      </>
    );
  }

  if (estado.estado === "error") {
    return (
      <>
        <PageHeader title="Oportunidad" />
        <Card as="div">
          <div role="alert">
            <EmptyState
              icon={TriangleAlert}
              title="No se pudo cargar la oportunidad"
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

  const oportunidad = estado.datos.oportunidades.find((o) => o.id === id);
  if (!oportunidad) {
    return (
      <>
        <PageHeader title="Oportunidad no encontrada" />
        <Card as="div">
          <EmptyState
            icon={SearchX}
            title="No encontramos esta oportunidad"
            description={`No hay ninguna oportunidad con el identificador “${id}”. Puede que el enlace esté mal o que se haya deshecho su creación.`}
            action={<Button onClick={() => router.push("/pipeline")}>Ir al Pipeline</Button>}
          />
        </Card>
      </>
    );
  }

  return <Detalle datos={estado.datos} o={oportunidad} />;
}

// ---------- detalle ----------

function Detalle({ datos, o }: { datos: DatosCrm; o: Oportunidad }) {
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();

  const [cierre, setCierre] = useState<Cierre | null>(null);
  const [editando, setEditando] = useState(false);
  const [completando, setCompletando] = useState<Tarea | null>(null);
  const [posponiendo, setPosponiendo] = useState<Tarea | null>(null);

  const abierta = o.estado === "Abierta";
  const empresa = empresaPorId(datos, o.empresaId);
  const nombreEmpresa = empresa?.nombre ?? "Empresa sin nombre";
  const contactos = contactosDeEmpresa(datos, o.empresaId);
  const pendientes = tareasPendientesDe(datos, o.id).sort(ordenarTareas);
  const paso = pendientes[0];

  const editar = () => setEditando(true);

  const mover = (etapa: EtapaAbierta) => {
    if (!abierta || o.etapa === etapa) return;
    const previo = datos;
    actualizar((d) => moverOportunidad(d, o.id, etapa));
    toast({
      title: `Movida a ${etapa}`,
      description: `${nombreEmpresa} · probabilidad ${config.probabilidadPorEtapa[etapa]}%`,
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
  };

  const completar = (t: Tarea) => {
    const previo = datos;
    actualizar((d) => completarTarea(d, t.id));
    toast({
      title: "Tarea completada",
      description: tituloConVerbo(t.titulo),
      tone: "success",
      action: {
        label: "Deshacer",
        onClick: () => {
          setCompletando(null);
          restaurar(previo);
        },
      },
    });
    setCompletando(t);
  };

  const agendar = () => {
    const sugerido = pasoSugerido(o.etapa as EtapaAbierta, nombreEmpresa);
    abrir("tarea", { empresaId: o.empresaId, oportunidadId: o.id, titulo: sugerido.titulo, tipoTarea: sugerido.tipo });
  };

  const registrar = () => abrir("actividad", { empresaId: o.empresaId, oportunidadId: o.id });

  const descripcion = (
    <>
      {empresa ? <Enlace href={`/empresas?q=${encodeURIComponent(empresa.nombre)}`}>{empresa.nombre}</Enlace> : nombreEmpresa}
      {" · "}Responsable: {o.responsable}
      {!abierta && ` · ${o.estado} · solo lectura`}
    </>
  );

  return (
    <>
      <PageHeader
        title={o.nombre}
        description={descripcion}
        actions={
          abierta ? (
            <>
              <Button variant="secondary" icon={Pencil} onClick={editar}>
                Editar
              </Button>
              <Button variant="secondary" icon={CircleX} onClick={() => setCierre({ oportunidad: o, resultado: "Perdida" })}>
                Marcar como perdida
              </Button>
              <Button icon={Trophy} onClick={() => setCierre({ oportunidad: o, resultado: "Ganada" })}>
                Marcar como ganada
              </Button>
            </>
          ) : undefined
        }
      />

      <Indicadores o={o} />

      <Etapas o={o} onMover={mover} />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          {abierta ? (
            <ProximoPaso
              paso={paso}
              otras={pendientes.length - 1}
              onCompletar={completar}
              onPosponer={setPosponiendo}
              onAgendar={agendar}
            />
          ) : (
            <Resultado datos={datos} o={o} />
          )}
          <Historial datos={datos} o={o} onRegistrar={abierta ? registrar : undefined} />
        </div>

        <aside aria-label="Contexto de la oportunidad" className="flex flex-col gap-4">
          <Contactos contactos={contactos} principalId={o.contactoId} empresa={nombreEmpresa} />
          <DatosOportunidad o={o} />
          <PropuestaCard o={o} onEditar={abierta ? editar : undefined} />
          <Notas o={o} onEditar={abierta ? editar : undefined} />
        </aside>
      </div>

      <CerrarOportunidad cierre={cierre} onCerrar={() => setCierre(null)} />
      <EditarOportunidad oportunidad={editando && abierta ? o : null} onCerrar={() => setEditando(false)} />
      <CompletarTarea tarea={completando} onCerrar={() => setCompletando(null)} />
      <PosponerTarea tarea={posponiendo} onCerrar={() => setPosponiendo(null)} />
    </>
  );
}

// ---------- indicadores del encabezado ----------

function Indicadores({ o }: { o: Oportunidad }) {
  const abierta = o.estado === "Abierta";
  const etapa = abierta ? (o.etapa as EtapaAbierta) : null;
  const porDefecto = etapa ? config.probabilidadPorEtapa[etapa] : null;

  const subProbabilidad = !abierta
    ? o.estado === "Ganada"
      ? "oportunidad ganada"
      : "oportunidad perdida"
    : porDefecto === o.probabilidad
      ? `la de ${etapa} por defecto`
      : `ajustada · ${porDefecto}% por defecto en ${etapa}`;

  let cierreValor: string;
  let cierreSub: string;
  if (!abierta) {
    cierreValor = o.fechaCierre ? fechaConAnio(o.fechaCierre) : "—";
    cierreSub = "fecha de cierre real";
  } else if (!o.fechaCierreEstimada) {
    cierreValor = "Sin fecha";
    cierreSub = "edítala para planear el cierre";
  } else {
    const faltan = diasEntre(HOY, o.fechaCierreEstimada);
    cierreValor = fechaConAnio(o.fechaCierreEstimada);
    cierreSub =
      faltan > 0 ? `en ${plural(faltan, "día")}` : faltan === 0 ? "es hoy" : `pasó hace ${plural(-faltan, "día")}`;
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <StatCard
        label={o.estado === "Ganada" ? "Valor final" : "Valor"}
        value={moneda(o.valor)}
        subtitle={abierta ? `${moneda(Math.round((o.valor * o.probabilidad) / 100))} ponderado` : "en MXN, sin IVA"}
      />
      <StatCard label="Probabilidad" value={`${o.probabilidad}%`} subtitle={subProbabilidad} />
      <StatCard label={abierta ? "Cierre estimado" : "Cerrada"} value={cierreValor} subtitle={cierreSub} />
    </div>
  );
}

// ---------- indicador de etapas ----------

function Etapas({ o, onMover }: { o: Oportunidad; onMover: (etapa: EtapaAbierta) => void }) {
  const abierta = o.estado === "Abierta";
  const dias = diasPorEtapa(o);
  const ultima = o.historialEtapas.at(-1)?.etapa;
  const actual = abierta ? (o.etapa as EtapaAbierta) : ultima;
  const enActual = abierta ? diasEnEtapa(o) : 0;
  const sinActividad = diasSinActividad(o);
  const estancada = estaEstancada(o);

  const meta = abierta
    ? `${plural(enActual, "día")} en ${o.etapa}${estancada ? ` · estancada, ${sinActividad} días sin actividad` : ""}`
    : `${o.estado} desde ${ultima ?? "—"}`;

  return (
    <Card>
      <CardHeader variant="title" title="Etapas" meta={meta} />
      <div className="flex flex-col gap-3 px-card-inset-default pb-5">
        <StageStepper
          label={`Etapas de ${o.nombre}`}
          stages={config.etapas.map((e) => ({ id: e, label: e }))}
          current={actual ?? ""}
        />
        <ol aria-label={abierta ? "Días en cada etapa y cambio de etapa" : "Días en cada etapa"} className="grid grid-cols-6 gap-2">
          {config.etapas.map((e) => {
            const d = dias.get(e);
            const texto = d === undefined ? "—" : `${d} d`;
            const nombre = d === undefined ? `${e}: sin pasar` : `${e}: ${plural(d, "día")}`;
            if (abierta && e !== o.etapa) {
              return (
                <li key={e}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full"
                    aria-label={`${texto}. Mover a ${e} (${nombre})`}
                    title={`Mover a ${e} · probabilidad ${config.probabilidadPorEtapa[e]}%`}
                    onClick={() => onMover(e)}
                  >
                    {texto}
                  </Button>
                </li>
              );
            }
            const esActual = e === actual;
            return (
              <li key={e} className="flex justify-center">
                <span
                  aria-hidden
                  className={`py-2 tabular-nums ${esActual ? "text-label-strong text-text" : "text-label text-text-muted"}`}
                >
                  {texto}
                </span>
                <span className="sr-only">{esActual ? `${nombre}, etapa actual` : nombre}</span>
              </li>
            );
          })}
        </ol>
      </div>
      <CardFooter>
        <span>
          {abierta
            ? "Clic en una etapa para mover la oportunidad; toma la probabilidad por defecto de esa etapa."
            : "Oportunidad cerrada: las etapas ya no se pueden cambiar."}
        </span>
      </CardFooter>
    </Card>
  );
}

// ---------- próximo paso ----------

interface PropsPaso {
  paso: Tarea | undefined;
  otras: number;
  onCompletar: (t: Tarea) => void;
  onPosponer: (t: Tarea) => void;
  onAgendar: () => void;
}

function ProximoPaso({ paso, otras, onCompletar, onPosponer, onAgendar }: PropsPaso) {
  if (!paso) {
    return (
      <Card inset="compact">
        <CardHeader variant="title" title="Próximo paso" />
        <EmptyState
          size="compact"
          icon={CalendarPlus}
          title="Sin próximo paso"
          description="Toda oportunidad abierta necesita una tarea pendiente para no enfriarse."
          action={
            <Button icon={CalendarPlus} onClick={onAgendar}>
              Agendar próximo paso
            </Button>
          }
        />
      </Card>
    );
  }

  const titulo = tituloConVerbo(paso.titulo);
  const vencida = paso.vencimiento < HOY;
  const hoy = paso.vencimiento === HOY;
  const grupo: { label: string; tone: TaskGroupTone } = vencida
    ? { label: "Vencida", tone: "overdue" }
    : hoy
      ? { label: "Hoy", tone: "today" }
      : { label: diaCorto(paso.vencimiento), tone: "upcoming" };
  const due = hoy ? (paso.hora ?? "Hoy") : vencimientoRelativo(paso.vencimiento, HOY);

  return (
    <Card inset="compact">
      <CardHeader variant="title" title="Próximo paso" />
      <TaskGroup label={grupo.label} tone={grupo.tone}>
        <TaskRow
          title={titulo}
          meta={`${capitalizar(paso.tipo)} · Prioridad ${paso.prioridad.toLowerCase()}`}
          due={due}
          dueEmphasis={hoy}
          status={vencida ? "overdue" : "pending"}
          onDoneChange={(hecha) => hecha && onCompletar(paso)}
          action={{ icon: CalendarClock, label: `Posponer: ${titulo}`, onClick: () => onPosponer(paso) }}
        />
      </TaskGroup>
      <CardFooter>
        <span>{otras > 0 ? `${plural(otras, "tarea pendiente", "tareas pendientes")} más después de esta` : "Es la única tarea pendiente"}</span>
        <span className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" icon={CalendarClock} onClick={() => onPosponer(paso)}>
            Posponer
          </Button>
          <Button variant="secondary" size="sm" icon={Check} onClick={() => onCompletar(paso)}>
            Completar
          </Button>
        </span>
      </CardFooter>
    </Card>
  );
}

// ---------- resultado (oportunidad cerrada) ----------

function Resultado({ datos, o }: { datos: DatosCrm; o: Oportunidad }) {
  const ganada = o.estado === "Ganada";
  const proyecto = ganada ? datos.proyectos.find((p) => p.oportunidadId === o.id) : undefined;
  // El detalle del motivo queda en la nota de cierre: "Oportunidad perdida · Motivo: detalle".
  const nota = datos.actividades
    .filter((a) => a.oportunidadId === o.id && a.tipo === "nota" && a.resumen.startsWith("Oportunidad perdida"))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const detalle = nota?.resumen.split(": ").slice(1).join(": ");
  const cerrada = o.fechaCierre ? ` · cerrada el ${fechaConAnio(o.fechaCierre)}` : "";

  return (
    <Card>
      <CardHeader
        title="Resultado"
        value={ganada ? "Ganada" : "Perdida"}
        subtitle={ganada ? `por ${moneda(o.valor)}${cerrada}` : `${o.motivoPerdida ?? "Sin motivo registrado"}${cerrada}`}
      />
      {(proyecto || detalle) && (
        <p className="px-card-inset-default pb-5 text-body text-text-muted">
          {proyecto
            ? `Proyecto “${proyecto.nombre}” en ${proyecto.etapa}, con entrega el ${fechaConAnio(proyecto.fechaEntrega)}.`
            : detalle}
        </p>
      )}
      <CardFooter>
        <span>Oportunidad cerrada: solo lectura.</span>
      </CardFooter>
    </Card>
  );
}

// ---------- historial ----------

type Filtro = "todas" | TipoActividad;

function Historial({ datos, o, onRegistrar }: { datos: DatosCrm; o: Oportunidad; onRegistrar?: () => void }) {
  const [filtro, setFiltro] = useState<Filtro>("todas");

  const actividades = useMemo(
    () =>
      datos.actividades
        .filter((a) => a.oportunidadId === o.id)
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id)),
    [datos.actividades, o.id],
  );

  const tipos = config.tiposActividad.filter((t) => actividades.some((a) => a.tipo === t));
  const activo: Filtro = filtro !== "todas" && tipos.includes(filtro) ? filtro : "todas";
  const visibles = activo === "todas" ? actividades : actividades.filter((a) => a.tipo === activo);
  const contactos = new Map(datos.contactos.map((c) => [c.id, c]));

  const items: TimelineItem[] = visibles.map((a) => ({
    id: a.id,
    icon: ICONO_ACTIVIDAD[a.tipo],
    title: tituloActividad(a, contactos.get(a.contactoId)),
    description: a.resumen,
    time: cuando(a.fecha),
    dateTime: a.fecha,
    tone: a.tipo === "nota" && a.resumen.startsWith("Oportunidad perdida") ? "danger" : "default",
  }));

  const boton = onRegistrar ? (
    <Button variant="secondary" size="sm" icon={Plus} onClick={onRegistrar}>
      Registrar actividad
    </Button>
  ) : undefined;

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Historial de actividades"
        meta={actividades.length > 0 ? plural(actividades.length, "actividad", "actividades") : undefined}
        actions={actividades.length > 0 ? boton : undefined}
      />
      {actividades.length === 0 ? (
        <EmptyState
          size="compact"
          icon={NotebookPen}
          title="Sin actividades"
          description={
            onRegistrar
              ? "Registra la primera llamada, correo o reunión para tener contexto antes del siguiente movimiento."
              : "No se registró ninguna actividad para esta oportunidad."
          }
          action={boton}
        />
      ) : (
        <div className="flex flex-col gap-5 px-card-inset-default pb-5">
          {tipos.length > 1 && (
            <FilterTabs<Filtro>
              aria-label="Filtrar por tipo de actividad"
              tabs={[
                { value: "todas", label: "Todas", count: actividades.length },
                ...tipos.map((t) => ({
                  value: t,
                  label: NOMBRE_FILTRO[t],
                  count: actividades.filter((a) => a.tipo === t).length,
                })),
              ]}
              value={activo}
              onValueChange={setFiltro}
            />
          )}
          <Timeline label={`Actividad de ${o.nombre}`} items={items} />
        </div>
      )}
    </Card>
  );
}

// ---------- columna lateral ----------

function Contactos({ contactos, principalId, empresa }: { contactos: Contacto[]; principalId: string; empresa: string }) {
  const ordenados = [...contactos].sort((a, b) => Number(b.id === principalId) - Number(a.id === principalId));
  return (
    <Card>
      <CardHeader variant="title" title="Contactos" headingLevel={2} meta={contactos.length > 0 ? String(contactos.length) : undefined} />
      {ordenados.length === 0 ? (
        <EmptyState size="compact" icon={Users} title="Sin contactos" description={`${empresa} no tiene contactos registrados.`} />
      ) : (
        <ul className="flex flex-col gap-5 px-card-inset-default pb-5">
          {ordenados.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Avatar name={c.nombre} decorative />
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-body-strong text-text">
                  {c.nombre}
                  {c.id === principalId && <span className="text-caption text-text-muted"> · Principal</span>}
                </p>
                {c.puesto && <p className="text-caption text-text-muted">{c.puesto}</p>}
                <ul aria-label={`Canales de ${c.nombre}`} className="flex flex-col gap-1 text-caption">
                  {c.correo && (
                    <li className="truncate">
                      <Enlace href={`mailto:${c.correo}`}>{c.correo}</Enlace>
                    </li>
                  )}
                  {c.telefono && (
                    <li>
                      <Enlace href={`tel:${c.telefono.replaceAll(" ", "")}`}>{c.telefono}</Enlace>
                    </li>
                  )}
                  {c.linkedin && (
                    <li className="truncate">
                      <Enlace href={c.linkedin.startsWith("http") ? c.linkedin : `https://${c.linkedin}`} target="_blank" rel="noreferrer">
                        LinkedIn
                      </Enlace>
                    </li>
                  )}
                  {!c.correo && !c.telefono && !c.linkedin && <li className="text-text-muted">Sin canales registrados</li>}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Dato({ termino, children }: { termino: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-caption text-text-muted">{termino}</dt>
      <dd className="text-body text-text">{children}</dd>
    </div>
  );
}

function DatosOportunidad({ o }: { o: Oportunidad }) {
  return (
    <Card>
      <CardHeader variant="title" title="Datos" />
      <dl className="grid grid-cols-2 gap-4 px-card-inset-default pb-5">
        <Dato termino="Servicio">{o.servicio}</Dato>
        <Dato termino="Fuente">{o.fuente}</Dato>
        <Dato termino="Creada">{fechaConAnio(o.fechaCreacion)}</Dato>
        <Dato termino="Cierre estimado">{o.fechaCierreEstimada ? fechaConAnio(o.fechaCierreEstimada) : "Sin fecha"}</Dato>
        <Dato termino="Última actividad">{haceDias(o.ultimaActividad, HOY)}</Dato>
        <Dato termino="Responsable">{o.responsable}</Dato>
      </dl>
    </Card>
  );
}

function PropuestaCard({ o, onEditar }: { o: Oportunidad; onEditar?: () => void }) {
  const p = o.propuesta;
  return (
    <Card>
      <CardHeader
        variant="title"
        title="Propuesta"
        actions={p && onEditar ? <IconButton icon={Pencil} label="Editar propuesta" variant="ghost" onClick={onEditar} /> : undefined}
      />
      {p ? (
        <dl className="grid grid-cols-2 gap-4 px-card-inset-default pb-5">
          <div className="col-span-2 flex min-w-0 flex-col gap-1">
            <dt className="text-caption text-text-muted">Archivo o enlace</dt>
            <dd className="flex items-center gap-2 text-body text-text">
              <FileText aria-hidden className="h-icon w-icon shrink-0 text-text-muted" />
              {esEnlace(p.enlace) ? (
                <Enlace href={p.enlace} target="_blank" rel="noreferrer" className="truncate">
                  {p.enlace.replace(/^https?:\/\//i, "")}
                </Enlace>
              ) : (
                <span className="truncate">{p.enlace}</span>
              )}
            </dd>
          </div>
          <Dato termino="Enviada">
            {fechaConAnio(p.fechaEnvio)}
            <span className="block text-caption text-text-muted">{haceDias(p.fechaEnvio, HOY)}</span>
          </Dato>
          <Dato termino="Monto">
            <span className="tabular-nums">{moneda(p.monto)}</span>
            {p.monto !== o.valor && (
              <span className="block text-caption text-text-muted">valor de la oportunidad: {moneda(o.valor)}</span>
            )}
          </Dato>
        </dl>
      ) : (
        <EmptyState
          size="compact"
          icon={FileText}
          title="Sin propuesta"
          description={onEditar ? "Cuando la envíes, guarda aquí el archivo o enlace, la fecha y el monto." : "No se envió una propuesta."}
          action={
            onEditar ? (
              <Button variant="ghost" icon={Plus} onClick={onEditar}>
                Agregar propuesta
              </Button>
            ) : undefined
          }
        />
      )}
    </Card>
  );
}

function Notas({ o, onEditar }: { o: Oportunidad; onEditar?: () => void }) {
  const notas = o.notas?.trim();
  return (
    <Card>
      <CardHeader
        variant="title"
        title="Notas"
        actions={notas && onEditar ? <IconButton icon={Pencil} label="Editar notas" variant="ghost" onClick={onEditar} /> : undefined}
      />
      {notas ? (
        <p className="whitespace-pre-line px-card-inset-default pb-5 text-body text-text">{notas}</p>
      ) : (
        <div className="flex flex-col items-start gap-3 px-card-inset-default pb-5">
          <p className="text-body text-text-muted">Sin notas.</p>
          {onEditar && (
            <Button variant="ghost" size="sm" icon={Plus} onClick={onEditar}>
              Agregar nota
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
