"use client";

// Página Hoy: qué tengo que hacer ahora para mover las ventas.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CalendarPlus,
  CircleCheck,
  ListPlus,
  Plus,
  TriangleAlert,
  UserPlus,
} from "lucide-react";
import {
  Button,
  Card,
  CardFooter,
  CardHeader,
  Drawer,
  EmptyState,
  Input,
  PageHeader,
  RecordTable,
  Select,
  TaskGroup,
  TaskRow,
  Textarea,
  useToast,
  type RecordTableColumn,
} from "@dashces/ui";
import { config, HOY } from "@/lib/datos";
import { useCRM, type DatosCRM } from "@/lib/estado";
import {
  compararTareas,
  empresasPorInvestigar,
  ETIQUETA_TIPO_TAREA,
  formatoMoneda,
  oportunidadesSinProximoPaso,
  rutaEmpresa,
  rutaOportunidad,
  tituloConVerbo,
} from "@/lib/consultas";
import { diasEntre, fechaDiaMes, fechaLarga, plural, proximoLunes, sumarDias, vencimientoRelativo } from "@/lib/fechas";
import { usePanel } from "@/components/panel-nuevo";
import type { Empresa, EtapaAbierta, Oportunidad, Prioridad, Tarea, TipoActividad, TipoTarea } from "@/lib/tipos";

const ID_SIN_PASO = "sin-proximo-paso";
const RUTA_SIN_CONTACTO = "/empresas?estado=sin-contacto";

/** Próximo paso sugerido según la etapa de la oportunidad. */
const PASO_POR_ETAPA: Record<EtapaAbierta, { titulo: (empresa: string) => string; tipo: TipoTarea }> = {
  "Por contactar": { titulo: (e) => `Enviar primer mensaje a ${e}`, tipo: "seguimiento" },
  Contactado: { titulo: (e) => `Dar seguimiento a ${e}`, tipo: "seguimiento" },
  Conversación: { titulo: (e) => `Agendar llamada de diagnóstico con ${e}`, tipo: "llamada" },
  Diagnóstico: { titulo: (e) => `Enviar propuesta a ${e}`, tipo: "enviar propuesta" },
  "Propuesta enviada": { titulo: (e) => `Dar seguimiento a la propuesta de ${e}`, tipo: "seguimiento" },
  Negociación: { titulo: (e) => `Llamar a ${e} para cerrar los ajustes`, tipo: "llamada" },
};

/** Siguiente tarea sugerida al completar una de este tipo. */
const SIGUIENTE_POR_TIPO: Record<TipoTarea, { titulo: (empresa: string) => string; tipo: TipoTarea; dias: number }> = {
  "enviar propuesta": { titulo: (e) => `Dar seguimiento a la propuesta de ${e}`, tipo: "seguimiento", dias: 3 },
  seguimiento: { titulo: (e) => `Dar seguimiento a ${e}`, tipo: "seguimiento", dias: 3 },
  llamada: { titulo: (e) => `Enviar resumen de la llamada a ${e}`, tipo: "seguimiento", dias: 1 },
  "buscar contacto": { titulo: (e) => `Enviar primer mensaje a ${e}`, tipo: "seguimiento", dias: 1 },
  "preparar diagnóstico": { titulo: (e) => `Enviar propuesta a ${e}`, tipo: "enviar propuesta", dias: 2 },
};

const ACTIVIDAD_POR_TIPO: Record<TipoTarea, TipoActividad> = {
  "enviar propuesta": "correo",
  seguimiento: "correo",
  llamada: "llamada",
  "buscar contacto": "nota",
  "preparar diagnóstico": "nota",
};

function irASinProximoPaso() {
  document.getElementById(ID_SIN_PASO)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function VistaHoy() {
  const { datos, carga, reintentar, restablecer } = useCRM();
  const { abrir } = usePanel();

  if (carga === "cargando") return <Cargando />;
  if (carga === "error") {
    return (
      <>
        <PageHeader title="Hoy" description={fechaLarga(HOY)} />
        <Card>
          <EmptyState
            icon={TriangleAlert}
            title="No se pudieron cargar tus datos"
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

  return <Contenido datos={datos} alNuevaTarea={() => abrir({ tipo: "tarea" })} />;
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando tus pendientes" className="flex flex-col gap-4">
      <PageHeader title="Hoy" description={fechaLarga(HOY)} />
      <Card inset="compact">
        <div className="flex animate-pulse flex-col gap-3 p-4" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-control rounded-row bg-surface-sunken" />
          ))}
        </div>
      </Card>
    </div>
  );
}

function Contenido({ datos, alNuevaTarea }: { datos: DatosCRM; alNuevaTarea: () => void }) {
  const sinPaso = useMemo(() => oportunidadesSinProximoPaso(datos), [datos]);
  const tareas = useMemo(() => {
    const limite = sumarDias(HOY, 7);
    const visibles = datos.tareas
      .filter((t) => t.estado === "Pendiente" || t.completadaEl === HOY)
      .filter((t) => t.vencimiento <= limite)
      .sort(compararTareas);
    return {
      vencidas: visibles.filter((t) => t.vencimiento < HOY),
      hoy: visibles.filter((t) => t.vencimiento === HOY),
      proximas: visibles.filter((t) => t.vencimiento > HOY),
    };
  }, [datos.tareas]);

  const pendientes = (lista: Tarea[]) => lista.filter((t) => t.estado === "Pendiente").length;
  const nHoy = pendientes(tareas.hoy);
  const nVencidas = pendientes(tareas.vencidas);

  const resumen = [
    `${plural(nHoy, "tarea", "tareas")} para hoy`,
    plural(nVencidas, "vencida", "vencidas"),
    `${plural(sinPaso.length, "oportunidad", "oportunidades")} sin próximo paso`,
  ].join(" · ");

  return (
    <>
      <PageHeader
        title="Hoy"
        description={
          <span className="flex flex-col gap-1">
            <span>{fechaLarga(HOY)}</span>
            <span className="text-text">{resumen}</span>
          </span>
        }
        actions={
          <Button variant="secondary" icon={Plus} onClick={alNuevaTarea}>
            Nueva tarea
          </Button>
        }
      />
      <TarjetaTareas datos={datos} {...tareas} nSinPaso={sinPaso.length} />
      <div className="grid gap-4 xl:grid-cols-2">
        <TarjetaSinProximoPaso datos={datos} oportunidades={sinPaso} />
        <TarjetaPorInvestigar datos={datos} />
      </div>
    </>
  );
}

// ---------- 2. Tareas ----------

type Accion = { tipo: "completar"; tarea: Tarea } | { tipo: "posponer"; tarea: Tarea };

function TarjetaTareas({
  datos,
  vencidas,
  hoy,
  proximas,
  nSinPaso,
}: {
  datos: DatosCRM;
  vencidas: Tarea[];
  hoy: Tarea[];
  proximas: Tarea[];
  nSinPaso: number;
}) {
  const { completarTarea, reabrirTarea } = useCRM();
  const [accion, setAccion] = useState<Accion | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [version, setVersion] = useState(0);

  const empresas = useMemo(() => new Map(datos.empresas.map((e) => [e.id, e])), [datos.empresas]);
  const oportunidades = useMemo(() => new Map(datos.oportunidades.map((o) => [o.id, o])), [datos.oportunidades]);

  const abrirAccion = (a: Accion) => {
    setAccion(a);
    setVersion((v) => v + 1);
    setAbierto(true);
  };

  const pendientesHoy = hoy.filter((t) => t.estado === "Pendiente").length;
  const total = [...vencidas, ...hoy, ...proximas].filter((t) => t.estado === "Pendiente").length;

  const fila = (t: Tarea, grupo: "vencidas" | "hoy" | "proximas") => {
    const titulo = tituloConVerbo(t.titulo);
    const hecha = t.estado === "Hecha";
    const empresa = empresas.get(t.empresaId);
    const opp = t.oportunidadId ? oportunidades.get(t.oportunidadId) : undefined;
    const href = opp ? rutaOportunidad(opp.id) : rutaEmpresa(t.empresaId);
    return (
      <TaskRow
        key={t.id}
        title={titulo}
        meta={
          <>
            {ETIQUETA_TIPO_TAREA[t.tipo]} · Prioridad {t.prioridad.toLowerCase()} ·{" "}
            <Link
              href={href}
              className="underline-offset-2 hover:text-text hover:underline focus-visible:text-text focus-visible:underline"
              title={opp ? `Abrir oportunidad ${opp.nombre}` : `Abrir empresa ${empresa?.nombre ?? ""}`}
            >
              {empresa?.nombre ?? "Registro"}
            </Link>
          </>
        }
        due={vencimientoRelativo(t.vencimiento, HOY, t.hora)}
        dueEmphasis={grupo === "hoy"}
        status={hecha ? "done" : grupo === "vencidas" ? "overdue" : "pending"}
        onDoneChange={(d) => {
          if (d) {
            completarTarea(t.id);
            abrirAccion({ tipo: "completar", tarea: t });
          } else {
            reabrirTarea(t.id);
          }
        }}
        action={
          hecha
            ? undefined
            : { icon: CalendarClock, label: `Posponer: ${titulo}`, onClick: () => abrirAccion({ tipo: "posponer", tarea: t }) }
        }
      />
    );
  };

  return (
    <Card inset="compact">
      <CardHeader
        variant="title"
        title="Tareas"
        meta={`${plural(total, "pendiente", "pendientes")} · hasta el ${fechaDiaMes(sumarDias(HOY, 7)).toLowerCase()}`}
      />
      <div className="pt-2">
        {vencidas.length > 0 && <TaskGroup label="Vencidas" tone="overdue">{vencidas.map((t) => fila(t, "vencidas"))}</TaskGroup>}
        {pendientesHoy === 0 ? (
          <section aria-label="Hoy" className="flex flex-col">
            <EmptyState
              size="compact"
              icon={CircleCheck}
              title={hoy.length ? "Terminaste las tareas de hoy" : "Sin tareas para hoy"}
              description={
                nSinPaso
                  ? `Aprovecha para darle un próximo paso a ${plural(nSinPaso, "oportunidad que no lo tiene", "oportunidades que no lo tienen")}.`
                  : "Todas tus oportunidades abiertas tienen un próximo paso."
              }
              action={
                nSinPaso ? (
                  <Button variant="ghost" size="sm" icon={ArrowRight} iconPosition="end" onClick={irASinProximoPaso}>
                    Ver oportunidades sin próximo paso
                  </Button>
                ) : undefined
              }
            />
            {hoy.length > 0 && <TaskGroup label="Hechas hoy" tone="today">{hoy.map((t) => fila(t, "hoy"))}</TaskGroup>}
          </section>
        ) : (
          <TaskGroup label="Hoy" tone="today">{hoy.map((t) => fila(t, "hoy"))}</TaskGroup>
        )}
        {proximas.length > 0 && (
          <TaskGroup label="Próximos 7 días" tone="upcoming">{proximas.map((t) => fila(t, "proximas"))}</TaskGroup>
        )}
      </div>
      {accion && (
        <Drawer
          open={abierto}
          onOpenChange={setAbierto}
          title={accion.tipo === "completar" ? "Tarea completada" : "Posponer tarea"}
          description={tituloConVerbo(accion.tarea.titulo)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setAbierto(false)}>
                {accion.tipo === "completar" ? "Omitir" : "Cancelar"}
              </Button>
              <Button type="submit" form="form-accion-tarea">
                {accion.tipo === "completar" ? "Guardar" : "Posponer"}
              </Button>
            </div>
          }
        >
          {accion.tipo === "completar" ? (
            <FormCompletar
              key={version}
              tarea={accion.tarea}
              empresa={empresas.get(accion.tarea.empresaId)}
              oportunidad={accion.tarea.oportunidadId ? oportunidades.get(accion.tarea.oportunidadId) : undefined}
              alTerminar={() => setAbierto(false)}
            />
          ) : (
            <FormPosponer key={version} tarea={accion.tarea} alTerminar={() => setAbierto(false)} />
          )}
        </Drawer>
      )}
    </Card>
  );
}

function FormCompletar({
  tarea,
  empresa,
  oportunidad,
  alTerminar,
}: {
  tarea: Tarea;
  empresa?: Empresa;
  oportunidad?: Oportunidad;
  alTerminar: () => void;
}) {
  const { datos, registrarActividad, crearTarea } = useCRM();
  const { toast } = useToast();
  const nombre = empresa?.nombre ?? "";
  const sugerida = SIGUIENTE_POR_TIPO[tarea.tipo];
  const [tipoActividad, setTipoActividad] = useState<TipoActividad>(ACTIVIDAD_POR_TIPO[tarea.tipo]);
  const [resumen, setResumen] = useState("");
  const [titulo, setTitulo] = useState(sugerida.titulo(nombre));
  const [tipo, setTipo] = useState<TipoTarea>(sugerida.tipo);
  const [vence, setVence] = useState(sumarDias(HOY, sugerida.dias));
  const [prioridad, setPrioridad] = useState<Prioridad>(tarea.prioridad);
  const [error, setError] = useState<string>();
  const abierta = oportunidad?.estado === "Abierta";

  return (
    <form
      id="form-accion-tarea"
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (titulo.trim() && !vence) return setError("Elige cuándo vence la siguiente tarea.");
        const hechos: string[] = [];
        if (resumen.trim()) {
          registrarActividad({
            tipo: tipoActividad,
            fecha: HOY,
            resumen,
            oportunidadId: tarea.oportunidadId ?? "",
            empresaId: tarea.empresaId,
            contactoId:
              oportunidad?.contactoId ?? datos.contactos.find((c) => c.empresaId === tarea.empresaId)?.id ?? "",
          });
          hechos.push("actividad registrada");
        }
        if (titulo.trim()) {
          crearTarea({
            titulo,
            tipo,
            vencimiento: vence,
            prioridad,
            oportunidadId: abierta ? tarea.oportunidadId : null,
            empresaId: tarea.empresaId,
          });
          hechos.push(`siguiente tarea para ${vencimientoRelativo(vence, HOY).toLowerCase()}`);
        }
        toast({
          title: "Tarea completada",
          description: hechos.length ? hechos.join(" · ").replace(/^./, (c) => c.toUpperCase()) : undefined,
          tone: "success",
        });
        alTerminar();
      }}
    >
      <fieldset className="flex flex-col gap-4">
        <legend className="pb-3 text-body-strong text-text">Registrar actividad</legend>
        <Select
          label="Tipo"
          options={config.tiposActividad.map((t) => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }))}
          value={tipoActividad}
          onChange={(e) => setTipoActividad(e.target.value as TipoActividad)}
        />
        <Textarea
          label="Qué pasó"
          hint="Opcional. Si lo dejas vacío, no se registra actividad."
          placeholder="Enviada por correo; pidió revisarla con su CTO."
          value={resumen}
          onChange={(e) => setResumen(e.target.value)}
        />
      </fieldset>
      <fieldset className="flex flex-col gap-4">
        <legend className="pb-3 text-body-strong text-text">Siguiente tarea</legend>
        <Input
          label="Qué sigue"
          hint={
            abierta
              ? "Si lo dejas vacío, la oportunidad queda sin próximo paso."
              : "Opcional. Déjalo vacío si no hay siguiente paso."
          }
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
        />
        <Select
          label="Tipo"
          options={config.tiposTarea.map((t) => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }))}
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoTarea)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Vence" type="date" min={HOY} value={vence} onChange={(e) => setVence(e.target.value)} error={error} />
          <Select
            label="Prioridad"
            options={["Alta", "Media", "Baja"].map((p) => ({ value: p, label: p }))}
            value={prioridad}
            onChange={(e) => setPrioridad(e.target.value as Prioridad)}
          />
        </div>
      </fieldset>
    </form>
  );
}

function FormPosponer({ tarea, alTerminar }: { tarea: Tarea; alTerminar: () => void }) {
  const { posponerTarea } = useCRM();
  const { toast } = useToast();
  const manana = sumarDias(HOY, 1);
  const lunes = proximoLunes(HOY);
  const [fecha, setFecha] = useState("");
  const [error, setError] = useState<string>();

  const posponer = (nueva: string) => {
    const anterior = tarea.vencimiento;
    posponerTarea(tarea.id, nueva);
    toast({
      title: "Tarea pospuesta",
      description: `${tituloConVerbo(tarea.titulo)} · ${fechaDiaMes(nueva)}`,
      action: { label: "Deshacer", onClick: () => posponerTarea(tarea.id, anterior) },
    });
    alTerminar();
  };

  return (
    <form
      id="form-accion-tarea"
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
  );
}

// ---------- 3. Oportunidades sin próximo paso ----------

function TarjetaSinProximoPaso({ datos, oportunidades }: { datos: DatosCRM; oportunidades: Oportunidad[] }) {
  const { abrir } = usePanel();
  const empresas = useMemo(() => new Map(datos.empresas.map((e) => [e.id, e.nombre])), [datos.empresas]);

  const columnas: RecordTableColumn<Oportunidad>[] = [
    {
      id: "oportunidad",
      header: "Oportunidad",
      rowHeader: true,
      cell: (o) => (
        <span className="flex min-w-0 flex-col">
          <Link href={rutaOportunidad(o.id)} className="text-body-strong text-text hover:underline focus-visible:underline">
            {empresas.get(o.empresaId) ?? o.nombre}
          </Link>
          <span className="text-caption text-text-muted">{o.servicio}</span>
        </span>
      ),
    },
    { id: "etapa", header: "Etapa", cell: (o) => <span className="whitespace-nowrap">{o.etapa}</span> },
    { id: "valor", header: "Valor", align: "end", cell: (o) => <span className="whitespace-nowrap tabular-nums">{formatoMoneda(o.valor)}</span> },
    {
      id: "inactividad",
      header: "Sin actividad",
      align: "end",
      cell: (o) => {
        const dias = diasEntre(o.ultimaActividad, HOY);
        return (
          <span
            className={
              dias >= config.diasParaEstancada
                ? "whitespace-nowrap tabular-nums text-body-strong text-text"
                : "whitespace-nowrap tabular-nums text-text-muted"
            }
          >
            {dias === 0 ? "Hoy" : plural(dias, "día", "días")}
          </span>
        );
      },
    },
    {
      id: "accion",
      header: "Acción",
      hideHeader: true,
      align: "end",
      cell: (o) => {
        const paso = PASO_POR_ETAPA[o.etapa as EtapaAbierta];
        const nombre = empresas.get(o.empresaId) ?? "";
        return (
          <Button
            variant="ghost"
            size="sm"
            icon={CalendarPlus}
            aria-label={`Agendar próximo paso para ${nombre}`}
            onClick={() =>
              abrir({
                tipo: "tarea",
                oportunidadId: o.id,
                empresaId: o.empresaId,
                titulo: paso?.titulo(nombre),
                tipoTarea: paso?.tipo,
                vencimiento: HOY,
              })
            }
          >
            Agendar próximo paso
          </Button>
        );
      },
    },
  ];

  return (
    <Card id={ID_SIN_PASO} className="scroll-mt-4">
      <CardHeader
        variant="title"
        title="Oportunidades sin próximo paso"
        meta={oportunidades.length ? String(oportunidades.length) : undefined}
      />
      <RecordTable
        caption="Oportunidades abiertas sin tarea pendiente"
        columns={columnas}
        rows={oportunidades}
        getRowId={(o) => o.id}
        getRowLabel={(o) => o.nombre}
        empty={
          <EmptyState
            size="compact"
            icon={CircleCheck}
            title="Todas tienen próximo paso"
            description="Cada oportunidad abierta tiene al menos una tarea pendiente."
          />
        }
      />
      <CardFooter>
        <span>Toda oportunidad abierta necesita una tarea pendiente.</span>
      </CardFooter>
    </Card>
  );
}

// ---------- 4. Empresas por investigar ----------

function TarjetaPorInvestigar({ datos }: { datos: DatosCRM }) {
  const { abrir } = usePanel();
  const { crearTarea, datos: actuales, restaurar } = useCRM();
  const { toast } = useToast();
  const router = useRouter();

  const todas = useMemo(() => empresasPorInvestigar(datos), [datos]);
  const filas = todas.slice(0, 5);
  const tareaBuscar = useMemo(() => {
    const m = new Map<string, Tarea>();
    for (const t of datos.tareas) {
      if (t.estado === "Pendiente" && t.tipo === "buscar contacto" && !m.has(t.empresaId)) m.set(t.empresaId, t);
    }
    return m;
  }, [datos.tareas]);

  const crearBuscar = (e: Empresa) => {
    const antes = actuales;
    const titulo = `Buscar contacto en ${e.nombre}`;
    crearTarea({
      titulo,
      tipo: "buscar contacto",
      vencimiento: HOY,
      prioridad: "Media",
      oportunidadId: null,
      empresaId: e.id,
    });
    toast({ title: "Tarea creada", description: `${titulo} · Hoy`, tone: "success", action: { label: "Deshacer", onClick: () => restaurar(antes) } });
  };

  const columnas: RecordTableColumn<Empresa>[] = [
    {
      id: "empresa",
      header: "Empresa",
      rowHeader: true,
      cell: (e) => (
        <span className="flex min-w-0 flex-col">
          <Link href={rutaEmpresa(e.id)} className="text-body-strong text-text hover:underline focus-visible:underline">
            {e.nombre}
          </Link>
          <span className="text-caption text-text-muted">
            {e.industria} · Alta {fechaDiaMes(e.fechaAlta).toLowerCase()}
          </span>
        </span>
      ),
    },
    {
      id: "paso",
      header: "Próximo paso",
      cell: (e) => {
        const t = tareaBuscar.get(e.id);
        return t ? (
          <span className="flex flex-col">
            <span className="whitespace-nowrap">Buscar contacto</span>
            <span className={t.vencimiento < HOY ? "text-caption text-danger" : "text-caption text-text-muted"}>
              {vencimientoRelativo(t.vencimiento, HOY, t.hora)}
            </span>
          </span>
        ) : (
          <span className="whitespace-nowrap text-text-muted">Sin tarea</span>
        );
      },
    },
    {
      id: "acciones",
      header: "Acciones",
      hideHeader: true,
      align: "end",
      cell: (e) => {
        const tiene = tareaBuscar.has(e.id);
        return (
          <span className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="sm"
              icon={UserPlus}
              aria-label={`Agregar contacto a ${e.nombre}`}
              onClick={() => abrir({ tipo: "contacto", empresaId: e.id })}
            >
              Agregar contacto
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={ListPlus}
              disabled={tiene}
              title={tiene ? "Ya tiene una tarea para buscar contacto" : undefined}
              aria-label={`Crear tarea "Buscar contacto en ${e.nombre}"`}
              onClick={() => crearBuscar(e)}
            >
              Crear tarea
            </Button>
          </span>
        );
      },
    },
  ];

  return (
    <Card>
      <CardHeader variant="title" title="Empresas por investigar" meta={plural(todas.length, "sin contacto", "sin contacto")} />
      <RecordTable
        caption="Empresas identificadas más recientes, sin contacto"
        columns={columnas}
        rows={filas}
        getRowId={(e) => e.id}
        getRowLabel={(e) => e.nombre}
        empty={
          <EmptyState
            size="compact"
            title="No hay empresas por investigar"
            description="Todas tus empresas identificadas ya tienen un contacto."
          />
        }
      />
      <CardFooter>
        <span>{todas.length > filas.length ? `Las 5 más recientes de ${todas.length}` : "Más recientes primero"}</span>
        <Button variant="ghost" size="sm" icon={ArrowRight} iconPosition="end" onClick={() => router.push(RUTA_SIN_CONTACTO)}>
          Ver empresas sin contacto
        </Button>
      </CardFooter>
    </Card>
  );
}
