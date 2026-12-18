"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterTabs,
  HeroPanel,
  PageHeader,
  Timeline,
  formatAmount,
  useToast,
  type TimelineItem,
} from "@dashces/ui";
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  Check,
  CircleX,
  CloudOff,
  FileQuestion,
  History,
  Mail,
  MessageCircle,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  StickyNote,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { ColumnaLateral, CUERPO, fechaCorta } from "@/components/oportunidad/ColumnaLateral";
import { DrawerActividad } from "@/components/oportunidad/DrawerActividad";
import { DrawerEditar } from "@/components/oportunidad/DrawerEditar";
import { IndicadorEtapas } from "@/components/oportunidad/IndicadorEtapas";
import { DrawerCompletar, type Completando } from "@/components/hoy/DrawerCompletar";
import { DrawerPosponer } from "@/components/hoy/DrawerPosponer";
import { DrawerGanada, DrawerPerdida } from "@/components/pipeline/DrawersCierre";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import { config } from "@/lib/datos";
import { haceCuanto } from "@/lib/empresas";
import { diaMes, diferenciaDias, vencimientoRelativo } from "@/lib/fechas";
import { ETIQUETA_TIPO_TAREA, plural, sugerirSiguientePaso, tituloTarea, type FilaTarea } from "@/lib/hoy";
import { ETIQUETA_ACTIVIDAD, actividadesDe, tareasPendientes, tituloActividad } from "@/lib/oportunidad";
import { tarjetasPipeline, type TarjetaPipeline } from "@/lib/pipeline";
import { hrefEmpresa } from "@/lib/rutas";
import { useCrm } from "@/lib/store";
import type { EtapaAbierta, MotivoPerdida, Oportunidad, Tarea, TipoActividad } from "@/lib/tipos";

const ICONO_ACTIVIDAD: Record<TipoActividad, LucideIcon> = {
  llamada: Phone,
  correo: Mail,
  whatsapp: MessageCircle,
  "mensaje de linkedin": MessageSquare,
  reunión: Users,
  nota: StickyNote,
};

const volverAlPipeline = (
  <Link
    href="/pipeline"
    className="inline-flex items-center gap-1.5 self-start text-label text-text-muted hover:text-text hover:underline"
  >
    <ArrowLeft aria-hidden className="size-4" />
    Pipeline
  </Link>
);

export function PaginaOportunidad({ id }: { id: string }) {
  const { carga, error, datos, hoy, reintentar, restablecer } = useCrm();

  if (carga === "error") {
    return (
      <>
        {volverAlPipeline}
        <PageHeader title="Oportunidad" />
        <Card>
          <EmptyState
            icon={CloudOff}
            title="No se pudo cargar la oportunidad"
            description={`${error ?? "Ocurrió un error al leer los datos."} Intenta de nuevo; si sigue fallando, restablece los datos de ejemplo (perderás los cambios hechos en este navegador).`}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button icon={RotateCcw} onClick={reintentar}>
                  Reintentar
                </Button>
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

  if (carga === "cargando") return <Esqueleto />;

  const oportunidad = datos.oportunidades.find((o) => o.id === id);
  if (!oportunidad) {
    return (
      <>
        {volverAlPipeline}
        <PageHeader title="Oportunidad no encontrada" />
        <Card>
          <EmptyState
            icon={FileQuestion}
            headingLevel={2}
            title="No encontramos esta oportunidad"
            description={`No hay ninguna oportunidad con el identificador “${id}”. Puede que el enlace esté mal escrito o que se haya creado en otro navegador.`}
            action={
              <Link
                href="/pipeline"
                className="inline-flex items-center gap-2 rounded-pill bg-surface-inverse px-4 py-2 text-label-strong text-text-inverse hover:bg-surface-inverse-hover"
              >
                Ir al Pipeline
              </Link>
            }
          />
        </Card>
      </>
    );
  }

  return <Detalle key={oportunidad.id} oportunidad={oportunidad} hoy={hoy} />;
}

function Detalle({ oportunidad: o, hoy }: { oportunidad: Oportunidad; hoy: string }) {
  const { datos, completarTarea, moverEtapa, ganarOportunidad, perderOportunidad, restaurarOportunidad } = useCrm();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();

  const [editando, setEditando] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const [porGanar, setPorGanar] = useState<TarjetaPipeline | null>(null);
  const [porPerder, setPorPerder] = useState<TarjetaPipeline | null>(null);
  const [completando, setCompletando] = useState<Completando | null>(null);
  const [posponiendo, setPosponiendo] = useState<FilaTarea | null>(null);

  const empresa = datos.empresas.find((e) => e.id === o.empresaId);
  const contactos = datos.contactos.filter((c) => c.empresaId === o.empresaId);
  const nombreEmpresa = empresa?.nombre ?? "Empresa sin registro";
  const abierta = o.estado === "Abierta";
  const pendientes = useMemo(() => tareasPendientes(datos, o.id), [datos, o.id]);
  const actividades = useMemo(() => actividadesDe(datos, o.id), [datos, o.id]);

  const tarjeta = (): TarjetaPipeline | null => tarjetasPipeline(datos, hoy).find((t) => t.oportunidad.id === o.id) ?? null;
  const copia = () => ({ oportunidad: o, empresa });

  const cambiarEtapa = (etapa: EtapaAbierta) => {
    const previo = copia();
    moverEtapa(o.id, etapa);
    toast({
      title: `Pasó a ${etapa}`,
      description: `${nombreEmpresa} · probabilidad ${config.probabilidadPorEtapa[etapa]}%`,
      action: { label: "Deshacer", onClick: () => restaurarOportunidad(previo) },
    });
  };

  const confirmarGanada = (t: TarjetaPipeline, valor: number, fechaEntrega: string | null) => {
    const previo = copia();
    const proyecto = ganarOportunidad(t.oportunidad.id, { valor, proyecto: fechaEntrega ? { fechaEntrega } : null });
    setPorGanar(null);
    toast({
      title: `Ganaste ${t.nombreEmpresa}`,
      description: `${formatAmount(valor)}${proyecto ? ` · Proyecto en Arranque, entrega ${diaMes(proyecto.fechaEntrega)}` : ""}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurarOportunidad({ ...previo, proyectoId: proyecto?.id }) },
    });
  };

  const confirmarPerdida = (t: TarjetaPipeline, motivo: MotivoPerdida) => {
    const previo = copia();
    perderOportunidad(t.oportunidad.id, motivo);
    setPorPerder(null);
    toast({
      title: `${t.nombreEmpresa} quedó como Perdida`,
      description: motivo,
      action: { label: "Deshacer", onClick: () => restaurarOportunidad(previo) },
    });
  };

  const fila = (t: Tarea): FilaTarea => ({ tarea: t, titulo: tituloTarea(t), empresa, oportunidad: o });

  const agendar = () => {
    const sugerido = sugerirSiguientePaso(o, empresa);
    abrir("tarea", { empresaId: o.empresaId, oportunidadId: o.id, titulo: sugerido.titulo, tipoTarea: sugerido.tipo });
  };

  const ponderado = Math.round((o.valor * o.probabilidad) / 100);

  return (
    <>
      {volverAlPipeline}
      <PageHeader
        title={o.nombre}
        description={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {empresa ? (
              <Link href={hrefEmpresa(empresa.id)} className="font-semibold text-text hover:underline">
                {empresa.nombre}
              </Link>
            ) : (
              <span>{nombreEmpresa}</span>
            )}
            <span aria-hidden>·</span>
            <span>{abierta ? o.etapa : o.estado === "Ganada" ? "Ganada" : "Perdida"}</span>
          </span>
        }
        actions={
          abierta && (
            <>
              <Button variant="ghost" icon={Pencil} onClick={() => setEditando(true)}>
                Editar
              </Button>
              <Button variant="secondary" icon={CircleX} onClick={() => setPorPerder(tarjeta())}>
                Marcar como perdida
              </Button>
              <Button icon={Trophy} onClick={() => setPorGanar(tarjeta())}>
                Marcar como ganada
              </Button>
            </>
          )
        }
      />

      <Card>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 p-3 sm:grid-cols-4">
          <Cifra titulo={abierta ? "Valor estimado" : o.estado === "Ganada" ? "Valor final" : "Valor estimado"}>
            {formatAmount(o.valor)}
          </Cifra>
          <Cifra titulo="Probabilidad" nota={abierta ? `${formatAmount(ponderado)} ponderado` : undefined}>
            {o.probabilidad}%
          </Cifra>
          <Cifra
            titulo={abierta ? "Cierre estimado" : "Cerrada"}
            nota={abierta && o.fechaCierreEstimada ? textoCierre(o.fechaCierreEstimada, hoy) : undefined}
            notaPeligro={abierta && !!o.fechaCierreEstimada && o.fechaCierreEstimada < hoy}
          >
            {abierta
              ? o.fechaCierreEstimada
                ? fechaCorta(o.fechaCierreEstimada)
                : <span className="text-text-muted">Sin fecha</span>
              : o.fechaCierre
                ? fechaCorta(o.fechaCierre)
                : "—"}
          </Cifra>
          <Cifra titulo="Responsable">{o.responsable}</Cifra>
        </dl>
        <div className="border-t border-border px-1 pt-2">
          <IndicadorEtapas oportunidad={o} hoy={hoy} onCambiar={abierta ? cambiarEtapa : undefined} />
        </div>
      </Card>

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-3">
          {abierta ? (
            <ProximoPaso
              pendientes={pendientes}
              hoy={hoy}
              onCompletar={(t) => {
                // Como en Hoy: se completa al instante y el panel ofrece registrar lo que pasó y agendar lo que sigue.
                completarTarea(t.id);
                setCompletando({ fila: fila(t) });
              }}
              onPosponer={(t) => setPosponiendo(fila(t))}
              onAgendar={agendar}
            />
          ) : (
            <Resultado oportunidad={o} />
          )}
          <Historial
            oportunidad={o}
            actividades={actividades}
            hoy={hoy}
            soloLectura={!abierta}
            onRegistrar={() => setRegistrando(true)}
          />
        </div>
        <ColumnaLateral oportunidad={o} contactos={contactos} soloLectura={!abierta} onEditar={() => setEditando(true)} />
      </div>

      {abierta && (
        <>
          <DrawerEditar abierto={editando} oportunidad={o} empresa={empresa} onCerrar={() => setEditando(false)} />
          <DrawerActividad abierto={registrando} oportunidad={o} empresa={empresa} onCerrar={() => setRegistrando(false)} />
          <DrawerPosponer fila={posponiendo} alCerrar={() => setPosponiendo(null)} />
        </>
      )}
      <DrawerCompletar completando={completando} alCerrar={() => setCompletando(null)} />
      <DrawerGanada tarjeta={porGanar} hoy={hoy} onCerrar={() => setPorGanar(null)} onConfirmar={confirmarGanada} />
      <DrawerPerdida tarjeta={porPerder} onCerrar={() => setPorPerder(null)} onConfirmar={confirmarPerdida} />
    </>
  );
}

function textoCierre(fecha: string, hoy: string): string {
  const dias = diferenciaDias(hoy, fecha);
  if (dias === 0) return "Hoy";
  if (dias < 0) return `Se pasó hace ${plural(-dias, "día", "días")}`;
  return `En ${plural(dias, "día", "días")}`;
}

function Cifra({
  titulo,
  nota,
  notaPeligro = false,
  children,
}: {
  titulo: string;
  nota?: string;
  notaPeligro?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-caption text-text-muted">{titulo}</dt>
      <dd className="text-title tabular-nums text-text">{children}</dd>
      {nota && <dd className={`text-caption ${notaPeligro ? "text-danger" : "text-text-muted"}`}>{nota}</dd>}
    </div>
  );
}

// ——— Próximo paso ———

interface PropsProximoPaso {
  pendientes: Tarea[];
  hoy: string;
  onCompletar: (t: Tarea) => void;
  onPosponer: (t: Tarea) => void;
  onAgendar: () => void;
}

function ProximoPaso({ pendientes, hoy, onCompletar, onPosponer, onAgendar }: PropsProximoPaso) {
  const [siguiente, ...resto] = pendientes;

  if (!siguiente) {
    return (
      <Card>
        <HeroPanel
          label="Próximo paso"
          headline="Esta oportunidad no tiene próximo paso."
          secondary="Sin una tarea agendada es fácil que se enfríe."
        >
          <Button icon={CalendarPlus} onClick={onAgendar} className="self-start">
            Agendar próximo paso
          </Button>
        </HeroPanel>
      </Card>
    );
  }

  const vencida = siguiente.vencimiento < hoy;
  const cuando = vencida
    ? `Venció ${vencimientoRelativo(siguiente.vencimiento, hoy).toLowerCase().replace(/^(\d)/, "el $1")}`
    : siguiente.vencimiento === hoy
      ? siguiente.hora
        ? `Hoy a las ${siguiente.hora}`
        : "Vence hoy"
      : `Vence ${vencimientoRelativo(siguiente.vencimiento, hoy, siguiente.hora).toLowerCase()}`;

  return (
    <Card>
      <HeroPanel
        label="Próximo paso"
        headline={tituloTarea(siguiente)}
        secondary={
          <>
            <span className={vencida ? "text-danger" : undefined}>{cuando}</span>
            {` · ${ETIQUETA_TIPO_TAREA[siguiente.tipo]} · Prioridad ${siguiente.prioridad.toLowerCase()}`}
          </>
        }
      >
        <div className="flex flex-wrap gap-2">
          <Button icon={Check} onClick={() => onCompletar(siguiente)}>
            Completar
          </Button>
          <Button variant="secondary" icon={CalendarClock} onClick={() => onPosponer(siguiente)}>
            Posponer
          </Button>
        </div>
      </HeroPanel>
      {resto.length > 0 && (
        <div className={CUERPO}>
          <p className="pt-2 text-caption text-text-muted">
            {resto.length === 1 ? "Después:" : `Después (${resto.length}):`}
          </p>
          <ul className="flex flex-col gap-1 pt-1">
            {resto.map((t) => (
              <li key={t.id} className="flex items-baseline justify-between gap-3 text-label">
                <span className="min-w-0 truncate text-text">{tituloTarea(t)}</span>
                <span className={`shrink-0 text-caption ${t.vencimiento < hoy ? "text-danger" : "text-text-muted"}`}>
                  {vencimientoRelativo(t.vencimiento, hoy, t.hora)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

// ——— Oportunidad cerrada ———

function Resultado({ oportunidad: o }: { oportunidad: Oportunidad }) {
  const { datos } = useCrm();
  const ganada = o.estado === "Ganada";
  const proyecto = ganada ? datos.proyectos.find((p) => p.oportunidadId === o.id) : undefined;
  const cuando = o.fechaCierre ? ` el ${fechaCorta(o.fechaCierre)}` : "";

  return (
    <Card>
      <HeroPanel
        label="Oportunidad cerrada · solo lectura"
        headline={ganada ? `Ganada${cuando} por ${formatAmount(o.valor)}.` : `Perdida${cuando}.`}
        secondary={
          ganada
            ? proyecto
              ? `Proyecto “${proyecto.nombre}” en ${proyecto.etapa}, entrega ${fechaCorta(proyecto.fechaEntrega)}.`
              : "No se creó proyecto al cerrarla."
            : `Motivo: ${o.motivoPerdida ?? "sin motivo registrado"}.`
        }
      />
    </Card>
  );
}

// ——— Historial ———

type FiltroTipo = "todas" | TipoActividad;

interface PropsHistorial {
  oportunidad: Oportunidad;
  actividades: ReturnType<typeof actividadesDe>;
  hoy: string;
  soloLectura: boolean;
  onRegistrar: () => void;
}

function Historial({ oportunidad, actividades, hoy, soloLectura, onRegistrar }: PropsHistorial) {
  const { datos } = useCrm();
  const [filtro, setFiltro] = useState<FiltroTipo>("todas");
  const contactos = new Map(datos.contactos.map((c) => [c.id, c.nombre]));

  const conteo = new Map<TipoActividad, number>();
  for (const a of actividades) conteo.set(a.tipo, (conteo.get(a.tipo) ?? 0) + 1);
  // Si el tipo filtrado deja de existir (p. ej. tras deshacer), se vuelve a "Todas".
  const filtroVigente: FiltroTipo = filtro !== "todas" && !conteo.has(filtro) ? "todas" : filtro;
  const visibles = filtroVigente === "todas" ? actividades : actividades.filter((a) => a.tipo === filtroVigente);

  const tabs: { value: FiltroTipo; label: string; count: number }[] = [
    { value: "todas", label: "Todas", count: actividades.length },
    ...config.tiposActividad
      .filter((t) => conteo.has(t))
      .map((t) => ({ value: t as FiltroTipo, label: ETIQUETA_ACTIVIDAD[t], count: conteo.get(t) ?? 0 })),
  ];

  const items: TimelineItem[] = visibles.map((a) => ({
    id: a.id,
    icon: ICONO_ACTIVIDAD[a.tipo],
    title: tituloActividad(a.tipo, contactos.get(a.contactoId)),
    description: a.resumen,
    time: haceCuanto(a.fecha, hoy),
    dateTime: a.fecha,
  }));

  const boton = !soloLectura && (
    <Button variant="secondary" size="sm" icon={Plus} onClick={onRegistrar}>
      Registrar actividad
    </Button>
  );

  return (
    <Card>
      <CardHeader
        variant="title"
        headingLevel={2}
        title="Historial de actividades"
        meta={actividades.length ? plural(actividades.length, "actividad", "actividades") : undefined}
        actions={actividades.length > 0 && boton}
      />
      {actividades.length === 0 ? (
        <EmptyState
          size="compact"
          icon={History}
          title="Sin actividades registradas"
          description={
            soloLectura
              ? "Esta oportunidad se cerró sin actividades registradas."
              : `Registra la primera llamada, correo o reunión con ${datos.empresas.find((e) => e.id === oportunidad.empresaId)?.nombre ?? "la empresa"} para no perder el contexto.`
          }
          action={boton || undefined}
        />
      ) : (
        <div className={`flex flex-col gap-4 ${CUERPO}`}>
          {tabs.length > 2 && (
            <FilterTabs<FiltroTipo>
              aria-label="Filtrar actividades por tipo"
              tabs={tabs}
              value={filtroVigente}
              onValueChange={setFiltro}
            />
          )}
          <Timeline label={`Actividades de ${oportunidad.nombre}`} items={items} />
        </div>
      )}
    </Card>
  );
}

// ——— Cargando ———

function Esqueleto() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <p role="status" className="sr-only">
        Cargando la oportunidad…
      </p>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <div className="h-5 w-24 animate-pulse rounded-pill bg-surface-sunken" />
        <div className="h-10 w-2/3 max-w-xl animate-pulse rounded-card bg-surface-sunken" />
        <div className="h-48 animate-pulse rounded-card bg-surface-sunken" />
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex flex-col gap-3">
            <div className="h-36 animate-pulse rounded-card bg-surface-sunken" />
            <div className="h-80 animate-pulse rounded-card bg-surface-sunken" />
          </div>
          <div className="flex flex-col gap-3">
            <div className="h-56 animate-pulse rounded-card bg-surface-sunken" />
            <div className="h-32 animate-pulse rounded-card bg-surface-sunken" />
          </div>
        </div>
      </div>
    </div>
  );
}
