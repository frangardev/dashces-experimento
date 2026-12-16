"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import {
  Ban,
  Building,
  BriefcaseBusiness,
  Plus,
  RotateCcw,
  SearchX,
  TriangleExclamationPoint,
  UserPlus,
  UserSearch,
  X,
} from "lucide-react";
import {
  Button,
  Card,
  EmptyState,
  FilterTabs,
  IconButton,
  PageHeader,
  RecordTable,
  SearchInput,
  Select,
  StatusLabel,
  formatCount,
  useToast,
  type CompanyStatus,
} from "@dashces/ui";
import { useCrm, type DatosCrm } from "@/lib/crm";
import { diasEntre, fechaCorta, vencimientoRelativo } from "@/lib/fechas";
import {
  FILTROS_ESTADO,
  FILTROS_INICIALES,
  conteoPorFiltro,
  esFiltroEstado,
  estadoSegunDatos,
  filasEmpresas,
  filtrarPorEstado,
  filtrarSinEstado,
  hayFiltrosActivos,
  nombrePais,
  ordenar,
  valoresDistintos,
  type FilaEmpresa,
  type Filtros,
  type Orden,
} from "@/lib/empresas";
import type { Empresa, EstadoEmpresa } from "@/lib/tipos";
import { usePaneles } from "@/components/paneles/Paneles";
import { EnlaceBoton, claseEnlace } from "@/components/EnlaceBoton";

const ESTADO_UI: Record<EstadoEmpresa, CompanyStatus> = {
  Identificada: "no-contact",
  "Con contacto": "contacted",
  "En proceso": "in-progress",
  Cliente: "client",
  Descartada: "discarded",
};

function plural(n: number, singular: string, varios: string): string {
  return `${formatCount(n)} ${n === 1 ? singular : varios}`;
}

function textoActividad(fecha: string, hoy: string): string {
  const dias = diasEntre(fecha, hoy);
  if (dias <= 0) return "Hoy";
  if (dias === 1) return "Ayer";
  return `Hace ${dias} días`;
}

// ---------------------------------------------------------------------------
// Página: estados de carga

export function PaginaEmpresas() {
  const { carga, reintentar } = useCrm();
  const { abrir } = usePaneles();
  const agregar = (
    <Button icon={Plus} onClick={() => abrir({ tipo: "nuevo", formulario: "empresa" })} disabled={carga.estado !== "listo"}>
      Agregar empresa
    </Button>
  );

  if (carga.estado === "cargando") {
    return (
      <>
        <PageHeader title="Empresas" description="Cargando empresas…" actions={agregar} />
        <Cargando />
      </>
    );
  }

  if (carga.estado === "error") {
    return (
      <>
        <PageHeader title="Empresas" actions={agregar} />
        <Card>
          <EmptyState
            role="alert"
            icon={TriangleExclamationPoint}
            title="No se pudieron cargar tus empresas"
            description="Revisa tu conexión y vuelve a intentarlo. Tus cambios guardados en este navegador no se perdieron."
            action={<Button onClick={reintentar}>Reintentar</Button>}
          />
        </Card>
      </>
    );
  }

  if (carga.datos.empresas.length === 0) {
    return (
      <>
        <PageHeader title="Empresas" description="0 empresas" actions={agregar} />
        <Card>
          <EmptyState
            icon={Building}
            title="Aún no tienes empresas"
            description="Guarda aquí cualquier empresa que podría necesitar tus servicios, aunque todavía no tengas a quién escribirle. Anota por qué encaja y luego busca el contacto."
            action={
              <Button icon={Plus} onClick={() => abrir({ tipo: "nuevo", formulario: "empresa" })}>
                Agregar la primera empresa
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  return <ContenidoConUrl datos={carga.datos} accion={agregar} />;
}

/**
 * Lee `?filtro=` (desde Hoy) y `?empresa=` (desde el buscador). El filtro inicial
 * se aplica al montar; cambiar de filtro en la URL reinicia los filtros.
 */
function ContenidoConUrl({ datos, accion }: { datos: DatosCrm; accion: ReactNode }) {
  const parametros = useSearchParams();
  const filtro = parametros.get("filtro");
  const empresaId = parametros.get("empresa");
  return (
    <ContenidoEmpresas
      key={filtro ?? ""}
      datos={datos}
      accion={accion}
      filtroInicial={esFiltroEstado(filtro) ? filtro : "todas"}
      empresaEnfocada={empresaId ? datos.empresas.find((e) => e.id === empresaId) : undefined}
    />
  );
}

// ---------------------------------------------------------------------------
// Contenido

function ContenidoEmpresas({
  datos,
  accion,
  filtroInicial,
  empresaEnfocada,
}: {
  datos: DatosCrm;
  accion: ReactNode;
  filtroInicial: Filtros["estado"];
  empresaEnfocada: Empresa | undefined;
}) {
  const { hoy, crearTarea } = useCrm();
  const { abrir } = usePaneles();
  const { toast } = useToast();
  const router = useRouter();
  const [filtros, setFiltros] = useState<Filtros>({ ...FILTROS_INICIALES, estado: filtroInicial });
  const [seleccion, setSeleccion] = useState<string[]>([]);

  const filas = useMemo(() => filasEmpresas(datos), [datos]);
  const sinEstado = useMemo(() => filtrarSinEstado(filas, filtros), [filas, filtros]);
  const conteo = useMemo(() => conteoPorFiltro(sinEstado), [sinEstado]);
  const visibles = useMemo(() => {
    if (empresaEnfocada) return filas.filter((f) => f.empresa.id === empresaEnfocada.id);
    return ordenar(filtrarPorEstado(sinEstado, filtros.estado), filtros.orden);
  }, [filas, sinEstado, filtros.estado, filtros.orden, empresaEnfocada]);

  // Solo cuenta lo seleccionado que sigue a la vista.
  const idsVisibles = new Set(visibles.map((f) => f.empresa.id));
  const seleccionadas = seleccion.filter((id) => idsVisibles.has(id));

  const opcionesIndustria = useMemo(() => valoresDistintos(datos.empresas, "industria"), [datos.empresas]);
  const opcionesPais = useMemo(() => valoresDistintos(datos.empresas, "pais"), [datos.empresas]);
  const opcionesTamano = useMemo(() => valoresDistintos(datos.empresas, "tamano"), [datos.empresas]);
  const fuentes = useMemo(() => [...new Set(datos.empresas.map((e) => e.fuente))].sort(), [datos.empresas]);

  const cambiar = <K extends keyof Filtros>(campo: K, valor: Filtros[K]) =>
    setFiltros((actual) => ({ ...actual, [campo]: valor }));
  const filtrosActivos = hayFiltrosActivos(filtros);

  function quitarFiltros() {
    setFiltros((actual) => ({ ...FILTROS_INICIALES, orden: actual.orden }));
  }

  function crearBusqueda(fila: FilaEmpresa) {
    crearTarea({
      titulo: `Buscar contacto en ${fila.empresa.nombre}`,
      tipo: "buscar contacto",
      vencimiento: hoy,
      prioridad: "Media",
      empresaId: fila.empresa.id,
      oportunidadId: null,
    });
  }

  function buscarContacto(fila: FilaEmpresa) {
    if (fila.buscandoContacto) {
      const tarea = datos.tareas.find(
        (t) => t.empresaId === fila.empresa.id && t.estado === "Pendiente" && t.tipo === "buscar contacto",
      );
      toast({
        title: "Ya tienes esta tarea",
        description: tarea ? `${tarea.titulo} · ${vencimientoRelativo(tarea.vencimiento, hoy, tarea.hora)}` : undefined,
      });
      return;
    }
    crearBusqueda(fila);
    toast({ title: "Tarea creada", description: `Buscar contacto en ${fila.empresa.nombre} · para hoy`, tone: "success" });
  }

  function buscarContactoEnLote() {
    const elegidas = visibles.filter((f) => seleccionadas.includes(f.empresa.id));
    const nuevas = elegidas.filter((f) => !f.buscandoContacto && f.empresa.estado !== "Descartada");
    nuevas.forEach(crearBusqueda);
    const omitidas = elegidas.length - nuevas.length;
    toast({
      title: nuevas.length
        ? `${plural(nuevas.length, "tarea creada", "tareas creadas")} para hoy`
        : "No se creó ninguna tarea",
      description: omitidas
        ? `${plural(omitidas, "empresa ya tenía", "empresas ya tenían")} la tarea o está descartada.`
        : "Aparecen en Hoy como “Buscar contacto”.",
      tone: nuevas.length ? "success" : undefined,
    });
    if (nuevas.length) setSeleccion([]);
  }

  const { cambiarEstadoEmpresas } = useCrm();
  function reactivar(fila: FilaEmpresa) {
    const estado = estadoSegunDatos(fila, datos);
    const previo = { empresaId: fila.empresa.id, estado: fila.empresa.estado, motivoDescarte: fila.empresa.motivoDescarte ?? null };
    cambiarEstadoEmpresas([{ empresaId: fila.empresa.id, estado }]);
    toast({
      title: "Empresa reactivada",
      description: `${fila.empresa.nombre} · ${estado === "Identificada" ? "Sin contacto" : estado}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => cambiarEstadoEmpresas([previo]) },
    });
  }

  const descripcion = [
    plural(datos.empresas.length, "empresa", "empresas"),
    conteo["sin-contacto"] > 0 && !filtrosActivos && `${formatCount(conteo["sin-contacto"])} sin contacto`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <PageHeader title="Empresas" description={descripcion} actions={accion} />

      <div className="flex flex-col gap-4">
        {empresaEnfocada ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-surface px-5 py-3 text-body">
            <span>
              Mostrando solo <strong className="font-semibold text-text">{empresaEnfocada.nombre}</strong>.
            </span>
            <EnlaceBoton href="/empresas" variant="ghost" size="sm" icon={X}>
              Ver todas las empresas
            </EnlaceBoton>
          </div>
        ) : (
          <>
            <FilterTabs<Filtros["estado"]>
              aria-label="Filtrar por estado"
              tabs={FILTROS_ESTADO.map((f) => ({ ...f, count: conteo[f.value] }))}
              value={filtros.estado}
              onValueChange={(v) => {
                cambiar("estado", v);
                if (filtroInicial !== "todas") router.replace("/empresas", { scroll: false });
              }}
            />

            <div
              role="search"
              aria-label="Filtrar empresas"
              className="grid grid-cols-2 items-end gap-3 md:grid-cols-3 xl:grid-cols-[minmax(14rem,2fr)_repeat(5,minmax(8rem,1fr))]"
            >
              <SearchInput
                label="Buscar por nombre"
                placeholder="Buscar por nombre o sitio"
                value={filtros.texto}
                onValueChange={(v) => cambiar("texto", v)}
                className="col-span-2 md:col-span-3 xl:col-span-1"
              />
              <Select
                label="Industria"
                options={[{ value: "", label: "Todas" }, ...opcionesIndustria.map((v) => ({ value: v, label: v }))]}
                value={filtros.industria}
                onChange={(e) => cambiar("industria", e.target.value)}
              />
              <Select
                label="País"
                options={[{ value: "", label: "Todos" }, ...opcionesPais.map((v) => ({ value: v, label: nombrePais(v) }))]}
                value={filtros.pais}
                onChange={(e) => cambiar("pais", e.target.value)}
              />
              <Select
                label="Tamaño"
                options={[{ value: "", label: "Todos" }, ...opcionesTamano.map((v) => ({ value: v, label: `${v} personas` }))]}
                value={filtros.tamano}
                onChange={(e) => cambiar("tamano", e.target.value)}
              />
              <Select
                label="Fuente"
                options={[{ value: "", label: "Todas" }, ...fuentes.map((v) => ({ value: v, label: v }))]}
                value={filtros.fuente}
                onChange={(e) => cambiar("fuente", e.target.value)}
              />
              <Select
                label="Ordenar por"
                options={[
                  { value: "actividad", label: "Última actividad" },
                  { value: "alta", label: "Fecha de alta" },
                ]}
                value={filtros.orden}
                onChange={(e) => cambiar("orden", e.target.value as Orden)}
              />
            </div>
          </>
        )}

        <Card inset="compact">
          <div
            className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-2 text-body"
            aria-live="polite"
          >
            {seleccionadas.length > 0 ? (
              <>
                <span className="font-semibold text-text">
                  {plural(seleccionadas.length, "seleccionada", "seleccionadas")}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => abrir({ tipo: "estado-lote", empresaIds: seleccionadas })}
                  >
                    Cambiar estado
                  </Button>
                  <Button variant="secondary" size="sm" icon={UserSearch} onClick={buscarContactoEnLote}>
                    Crear tareas “Buscar contacto”
                  </Button>
                  <Button variant="ghost" size="sm" icon={X} onClick={() => setSeleccion([])}>
                    Quitar selección
                  </Button>
                </span>
              </>
            ) : (
              <>
                <span className="text-text-muted">
                  {visibles.length === datos.empresas.length
                    ? `Mostrando las ${formatCount(visibles.length)}`
                    : `Mostrando ${formatCount(visibles.length)} de ${formatCount(datos.empresas.length)}`}
                  {" · "}Selecciona varias para cambiar su estado o crear tareas.
                </span>
                {filtrosActivos && !empresaEnfocada && (
                  <Button variant="ghost" size="sm" icon={X} onClick={quitarFiltros}>
                    Quitar filtros
                  </Button>
                )}
              </>
            )}
          </div>

          <RecordTable<FilaEmpresa>
            caption="Empresas"
            rows={visibles}
            getRowId={(f) => f.empresa.id}
            getRowLabel={(f) => f.empresa.nombre}
            selectable
            selectedIds={seleccionadas}
            onSelectionChange={setSeleccion}
            empty={
              <EmptyState
                size="compact"
                icon={SearchX}
                title="Ninguna empresa coincide"
                description={
                  filtrosActivos
                    ? "Prueba con otros filtros o quítalos para ver todas."
                    : "No hay empresas en este estado."
                }
                action={
                  filtrosActivos ? (
                    <Button variant="ghost" size="sm" icon={X} onClick={quitarFiltros}>
                      Quitar filtros
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => cambiar("estado", "todas")}>
                      Ver todas
                    </Button>
                  )
                }
              />
            }
            columns={[
              {
                id: "empresa",
                header: "Empresa",
                rowHeader: true,
                cell: ({ empresa }) => (
                  <span className="flex min-w-40 flex-col">
                    <span className="font-semibold text-text">{empresa.nombre}</span>
                    {empresa.sitioWeb && (
                      <a
                        href={`https://${empresa.sitioWeb}`}
                        target="_blank"
                        rel="noreferrer"
                        className={`${claseEnlace} w-fit text-caption text-text-muted`}
                      >
                        {empresa.sitioWeb}
                        <span className="sr-only"> (se abre en otra pestaña)</span>
                      </a>
                    )}
                  </span>
                ),
              },
              { id: "industria", header: "Industria", cell: ({ empresa }) => empresa.industria || "—" },
              { id: "tamano", header: "Tamaño", cell: ({ empresa }) => empresa.tamano || "—" },
              { id: "pais", header: "País", cell: ({ empresa }) => nombrePais(empresa.pais) || "—" },
              { id: "fuente", header: "Fuente", cell: ({ empresa }) => empresa.fuente },
              {
                id: "estado",
                header: "Estado",
                cell: ({ empresa }) => (
                  <span className="flex flex-col gap-0.5" title={empresa.motivoDescarte ?? undefined}>
                    <StatusLabel status={ESTADO_UI[empresa.estado]} className="whitespace-nowrap" />
                    {empresa.estado === "Descartada" && empresa.motivoDescarte && (
                      <span className="line-clamp-1 max-w-40 text-caption text-text-muted">{empresa.motivoDescarte}</span>
                    )}
                  </span>
                ),
              },
              {
                id: "contactos",
                header: "Contactos",
                align: "end",
                cell: (f) => (f.contactos ? formatCount(f.contactos) : <span className="text-text-muted">0</span>),
              },
              {
                id: "encaja",
                header: "Por qué encaja",
                cell: ({ empresa }) => {
                  const completo = [empresa.porQueEncaja, empresa.senalDeCompra && `Señal: ${empresa.senalDeCompra}`]
                    .filter(Boolean)
                    .join(" · ");
                  return completo ? (
                    <span className="flex max-w-64 flex-col" title={completo}>
                      <span className="line-clamp-2">{empresa.porQueEncaja || "—"}</span>
                      {empresa.senalDeCompra && (
                        <span className="line-clamp-1 text-caption text-text-muted">Señal: {empresa.senalDeCompra}</span>
                      )}
                    </span>
                  ) : (
                    <span className="text-text-muted">—</span>
                  );
                },
              },
              {
                id: "actividad",
                header: "Última actividad",
                cell: ({ empresa }) => (
                  <span className="flex flex-col whitespace-nowrap">
                    <span>{textoActividad(empresa.ultimaActividad, hoy)}</span>
                    <span className="text-caption text-text-muted">{fechaCorta(empresa.ultimaActividad)}</span>
                  </span>
                ),
              },
              {
                id: "paso",
                header: "Próximo paso",
                cell: ({ proximoPaso: t, empresa }) => {
                  if (!t) return <span className="whitespace-nowrap text-text-muted">Sin próximo paso</span>;
                  const vencida = t.vencimiento < hoy;
                  const titulo = t.oportunidadId ? (
                    <Link href={`/oportunidades/${t.oportunidadId}`} className={claseEnlace} aria-label={`${t.titulo}, abrir oportunidad de ${empresa.nombre}`}>
                      {t.titulo}
                    </Link>
                  ) : (
                    t.titulo
                  );
                  return (
                    <span className="flex min-w-44 max-w-60 flex-col">
                      <span className="line-clamp-2">{titulo}</span>
                      <span className={`text-caption ${vencida ? "font-semibold text-text" : "text-text-muted"}`}>
                        {vencida ? "Vencida · " : ""}
                        {vencimientoRelativo(t.vencimiento, hoy, t.hora)}
                      </span>
                    </span>
                  );
                },
              },
              {
                id: "acciones",
                header: "Acciones",
                hideHeader: true,
                align: "end",
                cell: (f) => (
                  <AccionesFila
                    fila={f}
                    onContacto={() => abrir({ tipo: "contacto", empresaId: f.empresa.id })}
                    onBuscar={() => buscarContacto(f)}
                    onOportunidad={() => abrir({ tipo: "nuevo", formulario: "oportunidad", empresaId: f.empresa.id })}
                    onDescartar={() => abrir({ tipo: "descartar", empresaIds: [f.empresa.id] })}
                    onReactivar={() => reactivar(f)}
                  />
                ),
              },
            ]}
          />
        </Card>
      </div>
    </>
  );
}

function AccionesFila({
  fila,
  onContacto,
  onBuscar,
  onOportunidad,
  onDescartar,
  onReactivar,
}: {
  fila: FilaEmpresa;
  onContacto: () => void;
  onBuscar: () => void;
  onOportunidad: () => void;
  onDescartar: () => void;
  onReactivar: () => void;
}) {
  const nombre = fila.empresa.nombre;
  if (fila.empresa.estado === "Descartada") {
    return (
      <span className="flex justify-end">
        <Button variant="ghost" size="sm" icon={RotateCcw} aria-label={`Reactivar ${nombre}`} onClick={onReactivar}>
          Reactivar
        </Button>
      </span>
    );
  }
  const sinContactos = fila.contactos === 0;
  return (
    <span className="flex items-center justify-end gap-1.5">
      <IconButton size="sm" icon={UserPlus} label={`Agregar contacto a ${nombre}`} onClick={onContacto} />
      <IconButton
        size="sm"
        icon={UserSearch}
        label={
          fila.buscandoContacto
            ? `Ya hay una tarea “Buscar contacto” para ${nombre}`
            : `Crear tarea “Buscar contacto” en ${nombre}`
        }
        onClick={onBuscar}
      />
      <IconButton
        size="sm"
        icon={BriefcaseBusiness}
        label={sinContactos ? `Crear oportunidad: agrega un contacto a ${nombre} primero` : `Crear oportunidad con ${nombre}`}
        disabled={sinContactos}
        onClick={onOportunidad}
      />
      <IconButton size="sm" variant="ghost" icon={Ban} label={`Descartar ${nombre}`} onClick={onDescartar} />
    </span>
  );
}

// ---------------------------------------------------------------------------
// Cargando

function Cargando() {
  const barra = "animate-pulse rounded-row bg-surface-sunken";
  return (
    <div className="flex flex-col gap-4" aria-busy="true" role="status" aria-label="Cargando empresas">
      <div className="flex gap-2" aria-hidden>
        {[16, 24, 24, 20, 16, 24].map((w, i) => (
          <div key={i} className={`${barra} h-9`} style={{ width: `${w * 0.25}rem` }} />
        ))}
      </div>
      <div className={`${barra} h-11 w-full`} aria-hidden />
      <Card as="div" aria-hidden>
        <div className="flex flex-col gap-4 p-5">
          {Array.from({ length: 8 }, (_, j) => (
            <div key={j} className="flex items-center gap-4">
              <div className={`${barra} size-5`} />
              <div className={`${barra} h-4 w-40`} />
              <div className={`${barra} h-4 flex-1`} />
              <div className={`${barra} h-4 w-24`} />
              <div className={`${barra} h-4 w-20`} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
