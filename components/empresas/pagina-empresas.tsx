"use client";

// Página Empresas: toda empresa que podría necesitar tus servicios, aunque aún no tengas a quién escribirle.
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Button,
  Card,
  CardFooter,
  CardHeader,
  EmptyState,
  FilterTabs,
  PageHeader,
  SearchInput,
  SegmentedControl,
  Select,
  useToast,
} from "@dashces/ui";
import { Building2, ListPlus, LoaderCircle, Plus, SearchX } from "lucide-react";
import { HOY } from "@/lib/datos";
import { nuevoId, useCrm, type DatosCrm } from "@/lib/estado";
import {
  agregarContacto,
  completarTarea,
  crearEmpresa,
  crearTarea,
  quitarActividad,
  quitarTarea,
  registrarActividad,
} from "@/lib/acciones";
import { tareaPendienteDe } from "@/lib/consultas";
import {
  aplicarFiltros,
  cambiarEstado,
  esFiltroEstado,
  estadoPorDatos,
  etiquetaTamano,
  FILTROS_ESTADO,
  FILTROS_VACIOS,
  hayFiltros,
  NOMBRE_ESTADO,
  nombrePais,
  opcionesFiltro,
  ordenar,
  restaurarEmpresas,
  resumenPorEmpresa,
  type Filtros,
  type FiltroEstado,
  type Orden,
} from "@/lib/empresas";
import { fechaRelativa } from "@/lib/fechas";
import { plural } from "@/lib/formato";
import type { Empresa, EstadoEmpresa, Tarea } from "@/lib/tipos";
import { opcionesFuente, RESPONSABLE } from "@/components/opciones";
import { usePanelNuevo } from "@/components/panel-nuevo";
import { PanelContacto, type DatosContacto } from "@/components/hoy/panel-contacto";
import { PanelAgregarEmpresa, type DatosEmpresa } from "@/components/empresas/panel-agregar-empresa";
import { PanelDescartar } from "@/components/empresas/panel-descartar";
import { PanelDetalle } from "@/components/empresas/panel-detalle";
import { TablaEmpresas } from "@/components/empresas/tabla-empresas";

const OPCIONES_ORDEN: { value: Orden; label: string }[] = [
  { value: "alta", label: "Fecha de alta" },
  { value: "actividad", label: "Última actividad" },
];

const DESCRIPCION_VACIA =
  "Guarda aquí cualquier empresa que podría necesitar tus servicios, aunque todavía no tengas a quién escribirle. Después le agregas contactos, tareas y oportunidades.";

function tareaBuscar(empresa: Empresa, id: string): Tarea {
  return {
    id,
    titulo: `Buscar contacto en ${empresa.nombre}`,
    tipo: "buscar contacto",
    vencimiento: HOY,
    hora: null,
    prioridad: "Media",
    estado: "Pendiente",
    completadaEl: null,
    oportunidadId: null,
    empresaId: empresa.id,
  };
}

export function CargandoEmpresas() {
  return (
    <>
      <PageHeader title="Empresas" />
      <Card as="div" aria-busy="true">
        <p role="status" className="flex items-center gap-3 px-5 py-10 text-label text-text-muted">
          <LoaderCircle
            aria-hidden
            strokeWidth={1.5}
            className="size-icon animate-spin motion-reduce:animate-none"
          />
          Cargando tus empresas…
        </p>
      </Card>
    </>
  );
}

export function PaginaEmpresas() {
  const { estado, datos, actualizar, reintentar, restablecer } = useCrm();
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();
  const router = useRouter();
  const ruta = usePathname();
  const parametros = useSearchParams();

  // Filtros
  const estadoInicial = parametros.get("estado");
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>(
    esFiltroEstado(estadoInicial) ? estadoInicial : "todas",
  );
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);
  const [orden, setOrden] = useState<Orden>("alta");
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [estadoLote, setEstadoLote] = useState("");

  // Paneles (uno a la vez)
  const [agregando, setAgregando] = useState(false);
  const [empresaContacto, setEmpresaContacto] = useState<Empresa | null>(null);
  const [descartando, setDescartando] = useState<string[]>([]);
  const [detalleId, setDetalleId] = useState<string | null>(parametros.get("empresa"));

  const resumen = useMemo(() => resumenPorEmpresa(datos), [datos]);
  const opciones = useMemo(() => opcionesFiltro(datos.empresas), [datos.empresas]);
  const filtradas = useMemo(() => aplicarFiltros(datos.empresas, filtros), [datos.empresas, filtros]);
  const conteos = useMemo(() => {
    const c = new Map<EstadoEmpresa, number>();
    for (const e of filtradas) c.set(e.estado, (c.get(e.estado) ?? 0) + 1);
    return c;
  }, [filtradas]);
  const filas = useMemo(() => {
    const estadoTab = FILTROS_ESTADO.find((f) => f.value === filtroEstado)?.estado ?? null;
    return ordenar(estadoTab ? filtradas.filter((e) => e.estado === estadoTab) : filtradas, orden);
  }, [filtradas, filtroEstado, orden]);

  const porId = useMemo(() => new Map(datos.empresas.map((e) => [e.id, e])), [datos.empresas]);
  const seleccionadas = seleccion.map((id) => porId.get(id)).filter((e): e is Empresa => !!e);
  const visibles = new Set(filas.map((e) => e.id));
  const ocultas = seleccionadas.filter((e) => !visibles.has(e.id)).length;
  const empresasDescartando = descartando.map((id) => porId.get(id)).filter((e): e is Empresa => !!e);
  const detalle = detalleId ? (porId.get(detalleId) ?? null) : null;

  const total = datos.empresas.length;
  const conFiltros = hayFiltros(filtros) || filtroEstado !== "todas";

  const agregarEmpresa = (
    <Button icon={Plus} onClick={() => setAgregando(true)}>
      Agregar empresa
    </Button>
  );

  if (estado === "cargando") return <CargandoEmpresas />;

  if (estado === "error") {
    return (
      <>
        <PageHeader title="Empresas" />
        <Card role="alert">
          <CardHeader variant="title" title="No pudimos cargar tus empresas" />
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

  function cerrarDetalle() {
    setDetalleId(null);
    if (parametros.get("empresa")) router.replace(ruta, { scroll: false });
  }

  function cambiarFiltro<K extends keyof Filtros>(campo: K, valor: Filtros[K]) {
    setFiltros((f) => ({ ...f, [campo]: valor }));
  }

  function quitarFiltros() {
    setFiltros(FILTROS_VACIOS);
    setFiltroEstado("todas");
  }

  function guardarEmpresa(d: DatosEmpresa) {
    const empresa: Empresa = {
      id: nuevoId("emp"),
      ...d,
      estado: "Identificada",
      fechaAlta: HOY,
      responsable: RESPONSABLE,
      ultimaActividad: HOY,
    };
    actualizar((x) => crearEmpresa(x, empresa));
    setAgregando(false);
    toast({
      title: "Empresa agregada",
      description: `${empresa.nombre} quedó como Sin contacto.`,
      tone: "success",
      action: { label: "Agregar contacto", onClick: () => setEmpresaContacto(empresa) },
    });
  }

  function abrirContacto(e: Empresa) {
    cerrarDetalle();
    setEmpresaContacto(e);
  }

  function guardarContacto(empresa: Empresa, contacto: DatosContacto) {
    const pendiente = tareaPendienteDe(datos, empresa.id, "buscar contacto");
    const eraPrimero = empresa.estado === "Identificada";
    actualizar((d) => {
      const x = agregarContacto(d, { id: nuevoId("con"), empresaId: empresa.id, ...contacto });
      return pendiente ? completarTarea(x, pendiente.id, HOY) : x;
    });
    setEmpresaContacto(null);
    const detalles = [
      eraPrimero ? `${empresa.nombre} pasó a Con contacto` : empresa.nombre,
      pendiente ? "su tarea Buscar contacto quedó hecha" : null,
    ].filter(Boolean);
    toast({
      title: "Contacto agregado",
      description: `${contacto.nombre} · ${detalles.join(" y ")}.`,
      tone: "success",
      action:
        empresa.estado !== "Descartada"
          ? { label: "Crear oportunidad", onClick: () => abrir("oportunidad", { empresaId: empresa.id }) }
          : undefined,
    });
  }

  function crearTareaBuscar(e: Empresa) {
    const existente = tareaPendienteDe(datos, e.id, "buscar contacto");
    if (existente) {
      toast({
        title: "Ya tienes esta tarea",
        description: `Buscar contacto en ${e.nombre} · ${fechaRelativa(existente.vencimiento, HOY)}`,
      });
      return;
    }
    const id = nuevoId("tar");
    actualizar((d) => crearTarea(d, tareaBuscar(e, id)));
    toast({
      title: "Tarea creada",
      description: `Buscar contacto en ${e.nombre} · Hoy`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => actualizar((d) => quitarTarea(d, id)) },
    });
  }

  function crearOportunidad(e: Empresa) {
    if ((resumen.get(e.id)?.contactos ?? 0) === 0) {
      toast({
        title: "Primero agrega un contacto",
        description: `Para crear una oportunidad con ${e.nombre} necesitas a alguien a quien escribirle.`,
        action: { label: "Agregar contacto", onClick: () => abrirContacto(e) },
      });
      return;
    }
    cerrarDetalle();
    abrir("oportunidad", { empresaId: e.id });
  }

  function pedirDescarte(ids: string[]) {
    cerrarDetalle();
    setDescartando(ids);
  }

  function descartar(empresas: Empresa[], motivo: string, nota: string) {
    const ids = empresas.map((e) => e.id);
    const actividades = empresas.map((e) => ({ id: nuevoId("act"), empresa: e }));
    actualizar((d) => {
      let x = cambiarEstado(d, ids, "Descartada", motivo);
      for (const { id, empresa } of actividades) {
        x = registrarActividad(x, {
          id,
          tipo: "nota",
          fecha: HOY,
          resumen: nota ? `Descartada: ${motivo}. ${nota}` : `Descartada: ${motivo}.`,
          oportunidadId: "",
          empresaId: empresa.id,
          contactoId: "",
        });
      }
      return x;
    });
    setDescartando([]);
    setSeleccion((s) => s.filter((id) => !ids.includes(id)));
    toast({
      title: empresas.length === 1 ? "Empresa descartada" : `${plural(empresas.length, "empresa descartada", "empresas descartadas")}`,
      description: empresas.length === 1 ? `${empresas[0].nombre} · ${motivo}` : motivo,
      action: {
        label: "Deshacer",
        onClick: () =>
          actualizar((d) => {
            let x = restaurarEmpresas(d, empresas);
            for (const { id } of actividades) x = quitarActividad(x, id);
            return x;
          }),
      },
    });
  }

  function recuperar(e: Empresa) {
    const nuevo = estadoPorDatos(datos, e.id);
    actualizar((d) => cambiarEstado(d, [e.id], nuevo));
    toast({
      title: "Empresa recuperada",
      description: `${e.nombre} volvió a ${NOMBRE_ESTADO[nuevo]}.`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => actualizar((d) => restaurarEmpresas(d, [e])) },
    });
  }

  function aplicarEstadoLote() {
    if (!estadoLote || seleccionadas.length === 0) return;
    const nuevo = estadoLote as EstadoEmpresa;
    if (nuevo === "Descartada") {
      pedirDescarte(seleccionadas.map((e) => e.id));
      setEstadoLote("");
      return;
    }
    const previas = seleccionadas;
    actualizar((d) => cambiarEstado(d, previas.map((e) => e.id), nuevo));
    setEstadoLote("");
    toast({
      title: "Estado cambiado",
      description: `${plural(previas.length, "empresa", "empresas")} → ${NOMBRE_ESTADO[nuevo]}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => actualizar((d) => restaurarEmpresas(d, previas)) },
    });
  }

  function crearTareasLote() {
    const sinTarea = seleccionadas.filter(
      (e) => e.estado !== "Descartada" && !tareaPendienteDe(datos, e.id, "buscar contacto"),
    );
    const omitidas = seleccionadas.length - sinTarea.length;
    if (sinTarea.length === 0) {
      toast({
        title: "No se creó ninguna tarea",
        description: "Las empresas seleccionadas ya tienen su tarea Buscar contacto o están descartadas.",
      });
      return;
    }
    const nuevas = sinTarea.map((e) => tareaBuscar(e, nuevoId("tar")));
    actualizar((d: DatosCrm) => nuevas.reduce((x, t) => crearTarea(x, t), d));
    toast({
      title: plural(nuevas.length, "tarea creada", "tareas creadas"),
      description:
        omitidas > 0
          ? `Buscar contacto · Hoy. ${plural(omitidas, "empresa se omitió", "empresas se omitieron")} porque ya tenía tarea o está descartada.`
          : "Buscar contacto · Hoy",
      tone: "success",
      action: {
        label: "Deshacer",
        onClick: () => actualizar((d) => nuevas.reduce((x, t) => quitarTarea(x, t.id), d)),
      },
    });
  }

  const acciones = {
    alAgregarContacto: abrirContacto,
    alCrearTareaBuscar: crearTareaBuscar,
    alCrearOportunidad: crearOportunidad,
    alDescartar: (e: Empresa) => pedirDescarte([e.id]),
    alRecuperar: recuperar,
  };

  // ── Vista ─────────────────────────────────────────────────────────────────

  const paneles = (
    <>
      <PanelAgregarEmpresa
        abierto={agregando}
        empresas={datos.empresas}
        industrias={opciones.industrias}
        alCerrar={() => setAgregando(false)}
        alGuardar={guardarEmpresa}
      />
      <PanelContacto
        empresa={empresaContacto}
        alCerrar={() => setEmpresaContacto(null)}
        alGuardar={guardarContacto}
      />
      <PanelDescartar
        empresas={empresasDescartando}
        oportunidadesAbiertas={
          datos.oportunidades.filter((o) => o.estado === "Abierta" && descartando.includes(o.empresaId)).length
        }
        alCerrar={() => setDescartando([])}
        alDescartar={descartar}
      />
      <PanelDetalle
        empresa={detalle}
        datos={datos}
        proximoPaso={detalle ? resumen.get(detalle.id)?.proximoPaso : undefined}
        hoy={HOY}
        alCerrar={cerrarDetalle}
        {...acciones}
      />
    </>
  );

  if (total === 0) {
    return (
      <>
        <PageHeader title="Empresas" description="0 empresas" actions={agregarEmpresa} />
        <Card as="div">
          <EmptyState
            icon={Building2}
            title="Todavía no tienes empresas"
            description={DESCRIPCION_VACIA}
            action={
              <Button icon={Plus} onClick={() => setAgregando(true)}>
                Agregar la primera empresa
              </Button>
            }
          />
        </Card>
        {paneles}
      </>
    );
  }

  const tabs = FILTROS_ESTADO.map((f) => ({
    value: f.value,
    label: f.label,
    count: f.estado ? (conteos.get(f.estado) ?? 0) : filtradas.length,
  }));

  return (
    <>
      <PageHeader
        title="Empresas"
        description={[
          plural(total, "empresa", "empresas"),
          `${datos.empresas.filter((e) => e.estado === "En proceso").length} en proceso`,
          `${datos.empresas.filter((e) => e.estado === "Identificada").length} sin contacto`,
        ].join(" · ")}
        actions={agregarEmpresa}
      />

      <Card as="div">
        <div className="flex flex-col gap-4 px-card-inset-default pt-5 pb-4">
          <FilterTabs<FiltroEstado>
            aria-label="Filtrar por estado"
            tabs={tabs}
            value={filtroEstado}
            onValueChange={setFiltroEstado}
          />

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <div className="sm:col-span-2">
              <SearchInput
                label="Buscar por nombre"
                placeholder="Buscar empresa por nombre o sitio"
                value={filtros.texto}
                onValueChange={(v) => cambiarFiltro("texto", v)}
              />
            </div>
            <Select
              label="Industria"
              hideLabel
              value={filtros.industria}
              onChange={(ev) => cambiarFiltro("industria", ev.target.value)}
              options={[
                { value: "", label: "Todas las industrias" },
                ...opciones.industrias.map((i) => ({ value: i, label: i })),
              ]}
            />
            <Select
              label="País"
              hideLabel
              value={filtros.pais}
              onChange={(ev) => cambiarFiltro("pais", ev.target.value)}
              options={[
                { value: "", label: "Todos los países" },
                ...opciones.paises.map((p) => ({ value: p, label: nombrePais(p) })),
              ]}
            />
            <Select
              label="Tamaño"
              hideLabel
              value={filtros.tamano}
              onChange={(ev) => cambiarFiltro("tamano", ev.target.value)}
              options={[
                { value: "", label: "Todos los tamaños" },
                ...opciones.tamanos.map((t) => ({ value: t, label: etiquetaTamano(t) })),
              ]}
            />
            <Select
              label="Fuente"
              hideLabel
              value={filtros.fuente}
              onChange={(ev) => cambiarFiltro("fuente", ev.target.value)}
              options={[{ value: "", label: "Todas las fuentes" }, ...opcionesFuente]}
            />
          </div>

          {seleccionadas.length > 0 ? (
            <div
              role="group"
              aria-label="Acciones en lote"
              className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
            >
              <span className="text-label-strong text-text">
                {plural(seleccionadas.length, "seleccionada", "seleccionadas")}
                {ocultas > 0 && (
                  <span className="text-label text-text-muted">
                    {" "}
                    · {plural(ocultas, "oculta", "ocultas")} por los filtros
                  </span>
                )}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  label="Nuevo estado"
                  hideLabel
                  placeholder="Cambiar estado a…"
                  value={estadoLote}
                  onChange={(ev) => setEstadoLote(ev.target.value)}
                  options={FILTROS_ESTADO.filter((f) => f.estado).map((f) => ({
                    value: f.estado as string,
                    label: NOMBRE_ESTADO[f.estado as EstadoEmpresa],
                  }))}
                />
                <Button variant="secondary" onClick={aplicarEstadoLote} disabled={!estadoLote}>
                  Cambiar estado
                </Button>
                <Button variant="secondary" icon={ListPlus} onClick={crearTareasLote}>
                  Crear tareas “Buscar contacto”
                </Button>
                <Button variant="ghost" onClick={() => setSeleccion([])}>
                  Quitar selección
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="text-label text-text-muted" aria-hidden>
                  Ordenar por
                </span>
                <SegmentedControl<Orden>
                  aria-label="Ordenar por"
                  options={OPCIONES_ORDEN}
                  value={orden}
                  onValueChange={setOrden}
                />
              </div>
              {conFiltros && (
                <Button variant="ghost" size="sm" onClick={quitarFiltros}>
                  Quitar filtros
                </Button>
              )}
            </div>
          )}
        </div>

        <TablaEmpresas
          filas={filas}
          resumen={resumen}
          hoy={HOY}
          seleccion={seleccion}
          alSeleccionar={setSeleccion}
          alAbrir={(e) => setDetalleId(e.id)}
          vacio={
            <EmptyState
              size="compact"
              icon={SearchX}
              title="Ninguna empresa coincide"
              description="Prueba con otro filtro o agrega una empresa nueva."
              action={
                <Button variant="ghost" onClick={quitarFiltros}>
                  Quitar filtros
                </Button>
              }
            />
          }
          {...acciones}
        />

        <CardFooter>
          <span role="status">
            Mostrando {filas.length} de {plural(total, "empresa", "empresas")}
          </span>
        </CardFooter>
      </Card>

      {paneles}
    </>
  );
}
