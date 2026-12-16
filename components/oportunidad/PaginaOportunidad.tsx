"use client";

// Detalle de una oportunidad: encabezado con acciones, indicador de etapas,
// próximo paso, historial de actividades y columna lateral con contactos,
// datos, propuesta y notas. Las cerradas se muestran en solo lectura.

import Link from "next/link";
import { use, useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  Check,
  CircleExclamationPoint,
  CircleX,
  ExternalLink,
  FileText,
  Handshake,
  Mail,
  MessageCircle,
  MessagesSquare,
  Pencil,
  Phone,
  Plus,
  SearchX,
  StickyNote,
  TriangleExclamationPoint,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterTabs,
  PageHeader,
  Textarea,
  Timeline,
  formatAmount,
  useToast,
  type TimelineItem,
} from "@dashces/ui";
import { useCrm, type DatosCrm } from "@/lib/crm";
import { diasEntre, fechaCorta, fechaLarga, vencimientoRelativo } from "@/lib/fechas";
import { ETIQUETA_TIPO_TAREA, tipoSugeridoPorEtapa } from "@/lib/hoy";
import { actividadesDe, conteoPorTipo, diasPorEtapa, etapaDeReferencia, pendientesDe, textoDias } from "@/lib/oportunidad";
import type { Contacto, EtapaAbierta, Oportunidad, Tarea, TipoActividad } from "@/lib/tipos";
import { usePaneles } from "@/components/paneles/Paneles";
import { EnlaceBoton, claseEnlace } from "@/components/EnlaceBoton";

const ICONO_ACTIVIDAD: Record<TipoActividad, LucideIcon> = {
  llamada: Phone,
  correo: Mail,
  whatsapp: MessageCircle,
  "mensaje de linkedin": MessagesSquare,
  reunión: Users,
  nota: StickyNote,
};

const TITULO_ACTIVIDAD: Record<TipoActividad, string> = {
  llamada: "Llamada",
  correo: "Correo",
  whatsapp: "WhatsApp",
  "mensaje de linkedin": "Mensaje de LinkedIn",
  reunión: "Reunión",
  nota: "Nota",
};

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// ---------------------------------------------------------------------------
// Página: estados de carga

export function PaginaOportunidad({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { carga, reintentar } = useCrm();

  if (carga.estado === "cargando") return <Cargando />;

  if (carga.estado === "error") {
    return (
      <>
        <Volver />
        <PageHeader title="Oportunidad" />
        <Card>
          <EmptyState
            role="alert"
            icon={TriangleExclamationPoint}
            title="No se pudo cargar la oportunidad"
            description="Revisa tu conexión y vuelve a intentarlo. Tus cambios guardados en este navegador no se perdieron."
            action={<Button onClick={reintentar}>Reintentar</Button>}
          />
        </Card>
      </>
    );
  }

  const oportunidad = carga.datos.oportunidades.find((o) => o.id === decodeURIComponent(id));
  if (!oportunidad) {
    return (
      <>
        <Volver />
        <PageHeader title="Oportunidad no encontrada" />
        <Card>
          <EmptyState
            icon={SearchX}
            title="No encontramos esta oportunidad"
            description="Puede que el enlace esté mal escrito o que la oportunidad se haya creado en otro navegador."
            action={
              <EnlaceBoton href="/pipeline" icon={ArrowLeft}>
                Ir al Pipeline
              </EnlaceBoton>
            }
          />
        </Card>
      </>
    );
  }

  return <Detalle datos={carga.datos} oportunidad={oportunidad} />;
}

function Volver() {
  return (
    <Link
      href="/pipeline"
      className={`${claseEnlace} mb-2 inline-flex w-fit items-center gap-1.5 text-label text-text-muted no-underline`}
    >
      <ArrowLeft aria-hidden className="size-4" />
      Pipeline
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Detalle

function Detalle({ datos, oportunidad: o }: { datos: DatosCrm; oportunidad: Oportunidad }) {
  const { config, hoy, moverOportunidad, restaurarOportunidad } = useCrm();
  const { abrir } = usePaneles();
  const { toast } = useToast();
  const [aviso, setAviso] = useState("");

  const abierta = o.estado === "Abierta";
  const empresa = datos.empresas.find((e) => e.id === o.empresaId);
  const contactos = datos.contactos.filter((c) => c.empresaId === o.empresaId);
  const actividades = useMemo(() => actividadesDe(datos, o.id), [datos, o.id]);
  const pendientes = useMemo(() => pendientesDe(datos, o.id), [datos, o.id]);
  const dias = diasPorEtapa(o, hoy);
  const proyecto = datos.proyectos.find((p) => p.oportunidadId === o.id);

  function mover(etapa: EtapaAbierta) {
    const previa = moverOportunidad(o.id, etapa);
    if (!previa) return;
    setAviso(`Pasó a ${etapa}. Probabilidad: ${config.probabilidadPorEtapa[etapa]}%.`);
    toast({
      title: `Pasó a ${etapa}`,
      description: `Probabilidad: ${config.probabilidadPorEtapa[etapa]}%`,
      action: { label: "Deshacer", onClick: () => restaurarOportunidad(previa) },
    });
  }

  const acciones = abierta ? (
    <>
      <Button icon={Trophy} onClick={() => abrir({ tipo: "ganar", oportunidadId: o.id })}>
        Marcar como ganada
      </Button>
      <Button variant="secondary" icon={CircleX} onClick={() => abrir({ tipo: "perder", oportunidadId: o.id })}>
        Marcar como perdida
      </Button>
      <Button variant="secondary" icon={Pencil} onClick={() => abrir({ tipo: "editar-oportunidad", oportunidadId: o.id })}>
        Editar
      </Button>
    </>
  ) : undefined;

  return (
    <>
      <Volver />
      <PageHeader
        title={o.nombre}
        description={
          empresa ? (
            <Link href={`/empresas?empresa=${empresa.id}`} className={`${claseEnlace} text-text-muted`}>
              {empresa.nombre}
            </Link>
          ) : (
            "Empresa no encontrada"
          )
        }
        actions={acciones}
      />
      <p role="status" className="sr-only">
        {aviso}
      </p>

      <div className="flex flex-col gap-6">
        <Resumen oportunidad={o} />

        {!abierta && <Resultado oportunidad={o} proyecto={proyecto?.nombre} />}

        <Card>
          <CardHeader
            title="Etapas"
            headingLevel={2}
            subtitle={abierta ? "Elige una etapa para mover la oportunidad." : undefined}
          />
          <IndicadorEtapas
            etapas={config.etapas}
            actual={etapaDeReferencia(o)}
            dias={dias}
            abierta={abierta}
            onElegir={mover}
          />
        </Card>

        {abierta && <ProximoPaso oportunidad={o} pendientes={pendientes} />}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
          <Historial
            actividades={actividades}
            contactos={contactos}
            abierta={abierta}
            nombre={o.nombre}
            onRegistrar={() => abrir({ tipo: "actividad-oportunidad", oportunidadId: o.id })}
          />
          <aside aria-label="Información de la oportunidad" className="flex flex-col gap-6">
            <Contactos contactos={contactos} principal={o.contactoId} />
            <DatosOportunidad oportunidad={o} />
            <PropuestaCard
              oportunidad={o}
              onAgregar={abierta ? () => abrir({ tipo: "editar-oportunidad", oportunidadId: o.id }) : undefined}
            />
            <Notas key={o.id} oportunidad={o} />
          </aside>
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Encabezado: cifras clave

function Resumen({ oportunidad: o }: { oportunidad: Oportunidad }) {
  const { hoy } = useCrm();
  const cierreVencido = o.estado === "Abierta" && o.fechaCierreEstimada !== null && o.fechaCierreEstimada < hoy;
  const items: { etiqueta: string; valor: ReactNode; nota?: ReactNode }[] = [
    { etiqueta: o.estado === "Ganada" ? "Valor final" : "Valor", valor: formatAmount(o.valor) },
    {
      etiqueta: "Probabilidad",
      valor: `${o.probabilidad}%`,
      nota: o.estado === "Abierta" ? `Ponderado: ${formatAmount(Math.round((o.valor * o.probabilidad) / 100))}` : undefined,
    },
    {
      etiqueta: o.estado === "Abierta" ? "Cierre estimado" : "Cerrada el",
      valor:
        o.estado === "Abierta"
          ? o.fechaCierreEstimada
            ? fechaCorta(o.fechaCierreEstimada)
            : "Sin fecha"
          : o.fechaCierre
            ? fechaCorta(o.fechaCierre)
            : "—",
      nota: cierreVencido ? (
        <span className="inline-flex items-center gap-1 text-text">
          <CircleExclamationPoint aria-hidden className="size-3.5" />
          Ya pasó la fecha
        </span>
      ) : undefined,
    },
    { etiqueta: "Responsable", valor: o.responsable },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card bg-border md:grid-cols-4">
      {items.map((item) => (
        <div key={item.etiqueta} className="flex flex-col gap-1 bg-surface px-5 py-4">
          <dt className="text-label text-text-muted">{item.etiqueta}</dt>
          <dd className="text-title text-text tabular-nums">{item.valor}</dd>
          {item.nota && <dd className="text-caption text-text-muted">{item.nota}</dd>}
        </div>
      ))}
    </dl>
  );
}

function Resultado({ oportunidad: o, proyecto }: { oportunidad: Oportunidad; proyecto?: string }) {
  const ganada = o.estado === "Ganada";
  const Icono = ganada ? Trophy : CircleX;
  return (
    <section
      aria-label="Resultado"
      className="flex flex-wrap items-center gap-4 rounded-card border border-border-strong bg-surface px-5 py-4"
    >
      <Icono aria-hidden className="size-6 shrink-0 text-text" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-label-strong text-text">
          {ganada ? "Ganada" : "Perdida"}
          {o.fechaCierre ? ` el ${fechaLarga(o.fechaCierre).replace(/^./, (c) => c.toLowerCase())}` : ""}
        </p>
        <p className="text-body text-text-muted">
          {ganada
            ? `Valor final: ${formatAmount(o.valor)}${proyecto ? ` · Proyecto “${proyecto}”` : " · Sin proyecto"}`
            : `Motivo: ${o.motivoPerdida ?? "Sin motivo registrado"}`}
        </p>
      </div>
      <p className="text-caption text-text-muted">Oportunidad cerrada: solo lectura.</p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Indicador de etapas

function IndicadorEtapas({
  etapas,
  actual,
  dias,
  abierta,
  onElegir,
}: {
  etapas: EtapaAbierta[];
  actual: EtapaAbierta | undefined;
  dias: Map<EtapaAbierta, number>;
  abierta: boolean;
  onElegir: (etapa: EtapaAbierta) => void;
}) {
  const iActual = actual ? etapas.indexOf(actual) : -1;
  return (
    <ol aria-label="Etapas de venta" className="grid grid-cols-2 gap-stage-stepper-gap px-5 pb-5 sm:grid-cols-3 lg:grid-cols-6">
      {etapas.map((etapa, i) => {
        const estado = i < iActual ? "complete" : i === iActual ? "current" : "upcoming";
        const esActual = estado === "current";
        const d = dias.get(etapa);
        const textoDiasEtapa = d === undefined ? (i < iActual ? "No pasó por aquí" : "—") : textoDias(d);
        const segmento = {
          complete: "bg-stage-stepper-segment-complete",
          current: "bg-stage-stepper-segment-current",
          upcoming: "bg-stage-stepper-segment-upcoming",
        }[estado];
        const contenido = (
          <>
            <span aria-hidden className={`h-stage-stepper-segment-height w-full rounded-(--ds-stage-stepper-segment-radius) ${segmento}`} />
            <span
              className={
                esActual
                  ? "text-stage-stepper-label-current-typography text-stage-stepper-label-current-text"
                  : "text-stage-stepper-label-typography text-stage-stepper-label-text"
              }
            >
              {etapa}
              <span className="sr-only">
                , {esActual ? (abierta ? "etapa actual" : "última etapa") : estado === "complete" ? "completada" : "pendiente"}
              </span>
            </span>
            <span className="text-caption text-text-muted tabular-nums">
              {textoDiasEtapa}
              {esActual && abierta && d !== undefined && <span className="sr-only"> en la etapa hasta hoy</span>}
            </span>
          </>
        );
        return (
          <li key={etapa} aria-current={esActual ? "step" : undefined} className="min-w-0">
            {abierta && !esActual ? (
              <button
                type="button"
                onClick={() => onElegir(etapa)}
                title={`Mover a ${etapa}`}
                className="flex w-full flex-col gap-stage-stepper-label-gap rounded-row p-2 text-start transition-colors duration-(--ds-duration-fast) ease-standard hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
              >
                {contenido}
              </button>
            ) : (
              <div className="flex flex-col gap-stage-stepper-label-gap p-2">{contenido}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Próximo paso

function ProximoPaso({ oportunidad: o, pendientes }: { oportunidad: Oportunidad; pendientes: Tarea[] }) {
  const { hoy } = useCrm();
  const { abrir } = usePaneles();
  const paso = pendientes[0];

  if (!paso) {
    const tipo = tipoSugeridoPorEtapa(o.etapa);
    return (
      <section
        aria-label="Próximo paso"
        className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-border-strong bg-surface px-5 py-4"
      >
        <span className="flex items-start gap-3">
          <CircleExclamationPoint aria-hidden className="mt-0.5 size-5 shrink-0 text-text" />
          <span className="flex flex-col gap-0.5">
            <span className="text-label-strong text-text">Sin próximo paso</span>
            <span className="text-body text-text-muted">
              Toda oportunidad abierta necesita una tarea pendiente para no quedarse olvidada.
            </span>
          </span>
        </span>
        <Button
          icon={CalendarPlus}
          onClick={() =>
            abrir({
              tipo: "nuevo",
              formulario: "tarea",
              tarea: {
                empresaId: o.empresaId,
                oportunidadId: o.id,
                tipo,
              },
            })
          }
        >
          Agendar próximo paso
        </Button>
      </section>
    );
  }

  const vencido = paso.vencimiento < hoy;
  const esHoy = paso.vencimiento === hoy;
  const otras = pendientes.length - 1;

  return (
    <section aria-labelledby="titulo-proximo-paso" className="flex flex-col gap-3 rounded-card bg-surface px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="titulo-proximo-paso" className="text-label text-text-muted">
            Próximo paso
          </h2>
          <p className="text-label-strong text-text">{paso.titulo}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-caption text-text-muted">
            <span className={vencido ? "inline-flex items-center gap-1 font-semibold text-deal-card-due-overdue-text" : esHoy ? "text-text" : undefined}>
              <CalendarClock aria-hidden className="size-3.5" />
              {vencido ? "Vencido: " : ""}
              {vencimientoRelativo(paso.vencimiento, hoy, paso.hora)}
            </span>
            <span aria-hidden>·</span>
            <span>{ETIQUETA_TIPO_TAREA[paso.tipo]}</span>
            <span aria-hidden>·</span>
            <span>Prioridad {paso.prioridad.toLowerCase()}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button icon={Check} onClick={() => abrir({ tipo: "completar", tareaId: paso.id })}>
            Completar
          </Button>
          <Button variant="secondary" icon={CalendarClock} onClick={() => abrir({ tipo: "posponer", tareaId: paso.id })}>
            Posponer
          </Button>
        </div>
      </div>
      {otras > 0 && (
        <details className="border-t border-border pt-3 text-body text-text-muted">
          <summary className="cursor-pointer text-label text-text-muted hover:text-text">
            {otras === 1 ? "1 tarea pendiente más" : `${otras} tareas pendientes más`}
          </summary>
          <ul className="mt-2 flex flex-col gap-1">
            {pendientes.slice(1).map((t) => (
              <li key={t.id} className="flex flex-wrap justify-between gap-2">
                <span className="text-text">{t.titulo}</span>
                <span className={t.vencimiento < hoy ? "text-deal-card-due-overdue-text" : undefined}>
                  {vencimientoRelativo(t.vencimiento, hoy, t.hora)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Historial de actividades

type FiltroTipo = TipoActividad | "todas";

function Historial({
  actividades,
  contactos,
  abierta,
  nombre,
  onRegistrar,
}: {
  actividades: DatosCrm["actividades"];
  contactos: Contacto[];
  abierta: boolean;
  nombre: string;
  onRegistrar: () => void;
}) {
  const { hoy, config } = useCrm();
  const [filtro, setFiltro] = useState<FiltroTipo>("todas");
  const conteo = conteoPorTipo(actividades);
  // Si el tipo filtrado se queda sin actividades, se vuelve a Todas.
  const filtroVigente: FiltroTipo = filtro !== "todas" && !conteo.has(filtro) ? "todas" : filtro;
  const visibles = filtroVigente === "todas" ? actividades : actividades.filter((a) => a.tipo === filtroVigente);
  const nombreContacto = new Map(contactos.map((c) => [c.id, c.nombre]));

  const items: TimelineItem[] = visibles.map((a) => {
    const contacto = nombreContacto.get(a.contactoId);
    const dias = diasEntre(a.fecha, hoy);
    return {
      id: a.id,
      icon: ICONO_ACTIVIDAD[a.tipo] ?? FileText,
      title: a.tipo === "nota" ? "Nota" : contacto ? `${TITULO_ACTIVIDAD[a.tipo]} con ${contacto}` : TITULO_ACTIVIDAD[a.tipo],
      description: a.resumen,
      time: dias === 0 ? "Hoy" : dias === 1 ? "Ayer" : fechaCorta(a.fecha),
      dateTime: a.fecha,
    };
  });

  const registrar = abierta ? (
    <Button size="sm" variant="secondary" icon={Plus} onClick={onRegistrar}>
      Registrar actividad
    </Button>
  ) : undefined;

  return (
    <Card>
      <CardHeader
        title="Historial de actividades"
        variant="title"
        headingLevel={2}
        meta={actividades.length > 0 ? `${actividades.length}` : undefined}
        actions={registrar}
      />
      {actividades.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title="Sin actividades registradas"
          description={
            abierta
              ? "Registra cada llamada, correo o reunión para saber en qué quedaron y cuándo fue el último contacto."
              : "Esta oportunidad se cerró sin actividades registradas."
          }
          action={
            abierta ? (
              <Button icon={Plus} onClick={onRegistrar}>
                Registrar la primera actividad
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-4 px-5 pb-5">
          {conteo.size > 1 && (
            <FilterTabs<FiltroTipo>
              aria-label="Filtrar por tipo"
              tabs={[
                { value: "todas", label: "Todas", count: actividades.length },
                ...config.tiposActividad
                  .filter((t) => conteo.has(t))
                  .map((t) => ({ value: t, label: capitalizar(t), count: conteo.get(t) })),
              ]}
              value={filtroVigente}
              onValueChange={setFiltro}
            />
          )}
          <Timeline label={`Actividades de ${nombre}`} items={items} emptyMessage="Sin actividades de este tipo." />
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Columna lateral

function Contactos({ contactos, principal }: { contactos: Contacto[]; principal: string }) {
  const ordenados = [...contactos].sort((a, b) => (a.id === principal ? -1 : b.id === principal ? 1 : 0));
  return (
    <Card>
      <CardHeader title="Contactos" variant="title" headingLevel={2} meta={contactos.length || undefined} />
      {contactos.length === 0 ? (
        <p className="px-5 pb-5 text-body text-text-muted">La empresa no tiene contactos registrados.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border px-5 pb-3">
          {ordenados.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 py-3">
              <p className="flex flex-wrap items-center gap-2 text-label-strong text-text">
                {c.nombre}
                {c.id === principal && (
                  <span className="rounded-pill border border-border-strong px-2 py-0.5 text-label-sm-strong text-text">
                    Principal
                  </span>
                )}
              </p>
              {c.puesto && <p className="text-caption text-text-muted">{c.puesto}</p>}
              <Canales contacto={c} />
              {c.notas && <p className="text-caption text-text-muted">{c.notas}</p>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Canales({ contacto: c }: { contacto: Contacto }) {
  const telefono = c.telefono.replace(/[^\d+]/g, "");
  const canales: { href: string; icono: LucideIcon; texto: string; etiqueta: string; externo?: boolean }[] = [];
  if (c.correo) canales.push({ href: `mailto:${c.correo}`, icono: Mail, texto: c.correo, etiqueta: `Escribir a ${c.nombre}` });
  if (telefono) {
    canales.push({ href: `tel:${telefono}`, icono: Phone, texto: c.telefono, etiqueta: `Llamar a ${c.nombre}` });
    canales.push({
      href: `https://wa.me/${telefono.replace("+", "")}`,
      icono: MessageCircle,
      texto: "WhatsApp",
      etiqueta: `WhatsApp de ${c.nombre}`,
      externo: true,
    });
  }
  if (c.linkedin) {
    canales.push({
      href: c.linkedin.startsWith("http") ? c.linkedin : `https://${c.linkedin}`,
      icono: ExternalLink,
      texto: "LinkedIn",
      etiqueta: `LinkedIn de ${c.nombre}`,
      externo: true,
    });
  }
  if (canales.length === 0) return <p className="text-caption text-text-muted">Sin canales registrados.</p>;
  return (
    <ul className="mt-1 flex flex-col gap-1" aria-label={`Canales de ${c.nombre}`}>
      {canales.map(({ href, icono: Icono, texto, etiqueta, externo }) => (
        <li key={href}>
          <a
            href={href}
            aria-label={`${etiqueta}: ${texto}`}
            {...(externo ? { target: "_blank", rel: "noreferrer" } : {})}
            className={`${claseEnlace} inline-flex max-w-full items-center gap-2 text-body text-text-muted no-underline`}
          >
            <Icono aria-hidden className="size-4 shrink-0" />
            <span className="truncate">{texto}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function ListaDatos({ filas }: { filas: { etiqueta: string; valor: ReactNode }[] }) {
  return (
    <dl className="flex flex-col gap-3 px-5 pb-5">
      {filas.map((f) => (
        <div key={f.etiqueta} className="flex items-baseline justify-between gap-4">
          <dt className="text-body text-text-muted">{f.etiqueta}</dt>
          <dd className="text-end text-body text-text tabular-nums">{f.valor}</dd>
        </div>
      ))}
    </dl>
  );
}

function DatosOportunidad({ oportunidad: o }: { oportunidad: Oportunidad }) {
  return (
    <Card>
      <CardHeader title="Datos" variant="title" headingLevel={2} />
      <ListaDatos
        filas={[
          { etiqueta: "Servicio", valor: o.servicio },
          { etiqueta: "Fuente", valor: o.fuente },
          { etiqueta: "Creada", valor: fechaCorta(o.fechaCreacion) },
          { etiqueta: "Cierre estimado", valor: o.fechaCierreEstimada ? fechaCorta(o.fechaCierreEstimada) : "Sin fecha" },
          ...(o.fechaCierre ? [{ etiqueta: "Cerrada", valor: fechaCorta(o.fechaCierre) }] : []),
        ]}
      />
    </Card>
  );
}

function PropuestaCard({ oportunidad: o, onAgregar }: { oportunidad: Oportunidad; onAgregar?: () => void }) {
  const p = o.propuesta;
  const esEnlace = p ? /^https?:\/\//i.test(p.enlace) : false;
  return (
    <Card>
      <CardHeader title="Propuesta" variant="title" headingLevel={2} />
      {p ? (
        <div className="flex flex-col gap-3">
          <div className="px-5">
            {esEnlace ? (
              <a
                href={p.enlace}
                target="_blank"
                rel="noreferrer"
                className={`${claseEnlace} inline-flex max-w-full items-center gap-2 text-body text-text`}
              >
                <FileText aria-hidden className="size-4 shrink-0" />
                <span className="truncate">Abrir propuesta</span>
                <ExternalLink aria-hidden className="size-3.5 shrink-0 text-text-muted" />
              </a>
            ) : (
              <p className="inline-flex max-w-full items-center gap-2 text-body text-text">
                <FileText aria-hidden className="size-4 shrink-0" />
                <span className="truncate">{p.enlace}</span>
              </p>
            )}
          </div>
          <ListaDatos
            filas={[
              { etiqueta: "Enviada", valor: fechaCorta(p.fechaEnvio) },
              { etiqueta: "Monto", valor: formatAmount(p.monto) },
            ]}
          />
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3 px-5 pb-5">
          <p className="text-body text-text-muted">
            {o.estado === "Abierta" ? "Aún no registras la propuesta." : "No se registró propuesta."}
          </p>
          {onAgregar && (
            <Button size="sm" variant="secondary" icon={Plus} onClick={onAgregar}>
              Agregar propuesta
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

function Notas({ oportunidad: o }: { oportunidad: Oportunidad }) {
  const { editarOportunidad } = useCrm();
  const { toast } = useToast();
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(o.notas ?? "");
  const abierta = o.estado === "Abierta";

  function guardar() {
    editarOportunidad(o.id, { notas: texto.trim() });
    setEditando(false);
    toast({ title: "Notas guardadas", tone: "success" });
  }

  return (
    <Card>
      <CardHeader
        title="Notas"
        variant="title"
        headingLevel={2}
        actions={
          abierta && !editando ? (
            <Button
              size="sm"
              variant="ghost"
              icon={Pencil}
              onClick={() => {
                setTexto(o.notas ?? "");
                setEditando(true);
              }}
            >
              {o.notas ? "Editar" : "Agregar"}
            </Button>
          ) : undefined
        }
      />
      <div className="px-5 pb-5">
        {editando ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              guardar();
            }}
          >
            <Textarea label="Notas" hideLabel autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="secondary" onClick={() => setEditando(false)}>
                Cancelar
              </Button>
              <Button size="sm" type="submit">
                Guardar
              </Button>
            </div>
          </form>
        ) : o.notas ? (
          <p className="whitespace-pre-line text-body text-text">{o.notas}</p>
        ) : (
          <p className="text-body text-text-muted">Sin notas.</p>
        )}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Cargando

export function Cargando() {
  const barra = "animate-pulse rounded-row bg-surface-sunken";
  return (
    <div className="flex flex-col gap-6" aria-busy="true" role="status" aria-label="Cargando oportunidad">
      <div className="flex flex-col gap-3" aria-hidden>
        <div className={`${barra} h-4 w-20`} />
        <div className={`${barra} h-9 w-96 max-w-full`} />
        <div className={`${barra} h-4 w-40`} />
      </div>
      <div className={`${barra} h-24 w-full`} aria-hidden />
      <div className={`${barra} h-28 w-full`} aria-hidden />
      <div className={`${barra} h-20 w-full`} aria-hidden />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]" aria-hidden>
        <div className={`${barra} h-96`} />
        <div className="flex flex-col gap-6">
          <div className={`${barra} h-48`} />
          <div className={`${barra} h-40`} />
        </div>
      </div>
    </div>
  );
}
