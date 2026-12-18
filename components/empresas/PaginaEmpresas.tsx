"use client";

import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Building2, ListPlus, Plus, RefreshCw, SearchX, X } from "lucide-react";
import {
  Button,
  Card,
  CardFooter,
  EmptyState,
  FilterTabs,
  PageHeader,
  SearchInput,
  Select,
  useToast,
  type SelectOption,
} from "@dashces/ui";
import { usePanelNuevo } from "@/components/nuevo/PanelNuevo";
import {
  PAISES,
  TAMANOS,
  cambiarEstadoEmpresas,
  crearTareasBuscarContacto,
  eliminarTareas,
  restaurar,
} from "@/lib/crm";
import {
  FILTROS_ESTADO,
  FILTROS_INICIALES,
  NOMBRE_ESTADO,
  esFiltroEstado,
  filasEmpresas,
  filtrarPorEstado,
  filtrarSinEstado,
  ordenar,
  valoresDe,
  type Filtros,
  type Orden,
} from "@/lib/empresas";
import { reintentarCarga, restablecerDatos, useCRM, type DatosCRM } from "@/lib/estado";
import { plural } from "@/lib/formato";
import type { Empresa } from "@/lib/tipos";
import { PanelEstado, type CambioEstado } from "./PanelEstado";
import { TablaEmpresas } from "./TablaEmpresas";

export function PaginaEmpresas() {
  const crm = useCRM();
  const { abrir } = usePanelNuevo();
  const accion = (
    <Button icon={Plus} onClick={() => abrir("empresa")} disabled={crm.estado !== "listo"}>
      Agregar empresa
    </Button>
  );

  if (crm.estado === "cargando") {
    return (
      <>
        <PageHeader title="Empresas" description="Cargando…" actions={accion} />
        <Card as="div" aria-busy="true">
          <p role="status" className="px-card-inset-default py-10 text-label text-text-muted">
            Cargando tus empresas…
          </p>
        </Card>
      </>
    );
  }

  if (crm.estado === "error") {
    return (
      <>
        <PageHeader title="Empresas" actions={accion} />
        <Card as="div" role="alert">
          <div className="flex flex-col items-start gap-4 px-card-inset-default py-10">
            <div className="flex flex-col gap-1">
              <h2 className="text-body-strong text-text">No se pudieron cargar tus empresas</h2>
              <p className="text-label text-text-muted">
                {crm.mensaje} Intenta de nuevo o restablece los datos de ejemplo; los cambios guardados en este
                navegador se perderán.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button icon={RefreshCw} onClick={reintentarCarga}>
                Reintentar
              </Button>
              <Button variant="secondary" onClick={restablecerDatos}>
                Restablecer datos
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  if (crm.datos.empresas.length === 0) {
    return (
      <>
        <PageHeader title="Empresas" description="0 empresas" actions={accion} />
        <Card as="div">
          <EmptyState
            icon={Building2}
            title="Todavía no tienes empresas"
            description="Guarda aquí cualquier empresa que podría necesitar tus servicios, aunque todavía no sepas a quién escribirle. Después agregas contactos y abres oportunidades."
            action={
              <Button icon={Plus} onClick={() => abrir("empresa")}>
                Agregar la primera empresa
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  return <Contenido datos={crm.datos} accion={accion} />;
}

type Panel = { modo: "descartar" | "cambiar"; empresas: Empresa[] } | null;

function opciones(todas: string, valores: string[], etiqueta: (v: string) => string = (v) => v): SelectOption[] {
  return [{ value: "", label: todas }, ...valores.map((v) => ({ value: v, label: etiqueta(v) }))];
}

const opcionesOrden: SelectOption[] = [
  { value: "actividad", label: "Última actividad" },
  { value: "alta", label: "Fecha de alta" },
];

function Contenido({ datos, accion }: { datos: DatosCRM; accion: ReactNode }) {
  const { abrir } = usePanelNuevo();
  const { toast } = useToast();
  const parametros = useSearchParams();
  const [filtros, setFiltros] = useState<Filtros>(() => {
    const estado = parametros.get("estado");
    return { ...FILTROS_INICIALES, estado: esFiltroEstado(estado) ? estado : "todas" };
  });
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [panel, setPanel] = useState<Panel>(null);

  const cambiar = <K extends keyof Filtros>(campo: K, valor: Filtros[K]) =>
    setFiltros((previos) => ({ ...previos, [campo]: valor }));

  const todas = filasEmpresas(datos);
  const sinEstado = filtrarSinEstado(todas, filtros);
  const visibles = ordenar(filtrarPorEstado(sinEstado, filtros.estado), filtros.orden);
  const hayFiltros = Object.entries(filtros).some(
    ([campo, valor]) => campo !== "orden" && valor !== FILTROS_INICIALES[campo as keyof Filtros],
  );

  // Una sola señal de compra en accent: la de la empresa abierta con actividad más reciente.
  const senalDestacada =
    visibles
      .filter((f) => f.empresa.senalDeCompra && f.empresa.estado !== "Cliente" && f.empresa.estado !== "Descartada")
      .sort((a, b) => b.empresa.ultimaActividad.localeCompare(a.empresa.ultimaActividad))[0]?.empresa.id ?? null;

  const existentes = new Set(datos.empresas.map((e) => e.id));
  const seleccionadas = datos.empresas.filter((e) => seleccion.includes(e.id));
  const seleccionValida = seleccion.filter((id) => existentes.has(id));

  const enProceso = datos.empresas.filter((e) => e.estado === "En proceso").length;
  const clientes = datos.empresas.filter((e) => e.estado === "Cliente").length;
  const descripcion = [
    plural(datos.empresas.length, "empresa", "empresas"),
    enProceso ? `${enProceso.toLocaleString("es-MX")} en proceso` : null,
    clientes ? plural(clientes, "cliente", "clientes") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const empresasBase = datos.empresas;
  const tamanos = valoresDe(empresasBase, "tamano").sort(
    (a, b) => (TAMANOS.indexOf(a) + 1 || 99) - (TAMANOS.indexOf(b) + 1 || 99),
  );

  function crearTareas(empresas: Empresa[]) {
    const ids = crearTareasBuscarContacto(empresas, datos.tareas);
    const yaTenian = empresas.length - ids.length;
    if (!ids.length) {
      toast({
        title: "No se creó ninguna tarea",
        description:
          empresas.length === 1
            ? `${empresas[0].nombre} ya tiene una tarea “Buscar contacto” pendiente.`
            : "Todas ya tienen una tarea “Buscar contacto” pendiente.",
      });
      return;
    }
    toast({
      title: ids.length === 1 ? "Tarea creada" : `${ids.length.toLocaleString("es-MX")} tareas creadas`,
      description: [
        empresas.length === 1 ? `Buscar contacto en ${empresas[0].nombre} · Hoy` : "Buscar contacto · Hoy",
        yaTenian ? `${plural(yaTenian, "ya tenía una", "ya tenían una")}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      tone: "success",
      action: { label: "Deshacer", onClick: () => eliminarTareas(ids) },
    });
  }

  function alGuardarEstado({ estado, motivo }: CambioEstado) {
    if (!panel) return;
    const { empresas } = panel;
    const respaldo = cambiarEstadoEmpresas(
      empresas.map((e) => e.id),
      estado,
      motivo,
    );
    setPanel(null);
    setSeleccion([]);
    const perdidas = respaldo.oportunidades.length;
    const quien = empresas.length === 1 ? empresas[0].nombre : plural(empresas.length, "empresa", "empresas");
    toast({
      title: estado === "Descartada" ? (empresas.length === 1 ? "Empresa descartada" : "Empresas descartadas") : "Estado cambiado",
      description: [
        estado === "Descartada" ? `${quien} · ${motivo}` : `${quien} · ${NOMBRE_ESTADO[estado]}`,
        perdidas ? `${plural(perdidas, "oportunidad perdida", "oportunidades perdidas")}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(respaldo) },
    });
  }

  const vacio = (
    <EmptyState
      size="compact"
      icon={SearchX}
      title="Ninguna empresa coincide"
      description="Prueba con otro filtro o quítalos para ver todas tus empresas."
      action={
        <Button variant="ghost" icon={X} onClick={() => setFiltros({ ...FILTROS_INICIALES, orden: filtros.orden })}>
          Quitar filtros
        </Button>
      }
    />
  );

  return (
    <>
      <PageHeader title="Empresas" description={descripcion} actions={accion} />
      <Card aria-label="Lista de empresas">
        <div className="flex flex-col gap-4 px-card-inset-default pt-4 pb-2">
          <FilterTabs
            aria-label="Filtrar por estado"
            value={filtros.estado}
            onValueChange={(valor) => cambiar("estado", valor)}
            tabs={FILTROS_ESTADO.map((f) => ({
              value: f.value,
              label: f.label,
              count: filtrarPorEstado(sinEstado, f.value).length,
            }))}
          />
          <div className="flex flex-wrap items-end gap-3">
            <SearchInput
              label="Buscar empresa por nombre"
              placeholder="Buscar por nombre o sitio web"
              value={filtros.texto}
              onValueChange={(valor) => cambiar("texto", valor)}
              className="min-w-0 flex-1 basis-full md:basis-0"
            />
            <Select
              label="Industria"
              hideLabel
              options={opciones("Todas las industrias", valoresDe(empresasBase, "industria"))}
              value={filtros.industria}
              onChange={(e) => cambiar("industria", e.target.value)}
            />
            <Select
              label="País"
              hideLabel
              options={opciones("Todos los países", valoresDe(empresasBase, "pais"), (p) => PAISES[p] ?? p)}
              value={filtros.pais}
              onChange={(e) => cambiar("pais", e.target.value)}
            />
            <Select
              label="Tamaño"
              hideLabel
              options={opciones("Todos los tamaños", tamanos, (t) => `${t} personas`)}
              value={filtros.tamano}
              onChange={(e) => cambiar("tamano", e.target.value)}
            />
            <Select
              label="Fuente"
              hideLabel
              options={opciones("Todas las fuentes", valoresDe(empresasBase, "fuente"))}
              value={filtros.fuente}
              onChange={(e) => cambiar("fuente", e.target.value)}
            />
            <Select
              label="Ordenar por"
              hideLabel
              options={opcionesOrden.map((o) => ({ ...o, label: `Orden: ${o.label}` }))}
              value={filtros.orden}
              onChange={(e) => cambiar("orden", e.target.value as Orden)}
            />
          </div>
          {seleccionValida.length > 0 && (
            <div
              role="region"
              aria-label="Acciones en lote"
              className="flex flex-wrap items-center gap-2 rounded-card bg-surface-raised px-4 py-2"
            >
              <span className="mr-auto text-label-strong text-text">
                {plural(seleccionValida.length, "empresa seleccionada", "empresas seleccionadas")}
              </span>
              <Button size="sm" variant="secondary" onClick={() => setPanel({ modo: "cambiar", empresas: seleccionadas })}>
                Cambiar estado
              </Button>
              <Button size="sm" variant="secondary" icon={ListPlus} onClick={() => crearTareas(seleccionadas)}>
                Crear tareas “Buscar contacto”
              </Button>
              <Button size="sm" variant="ghost" icon={X} onClick={() => setSeleccion([])}>
                Quitar selección
              </Button>
            </div>
          )}
        </div>
        <TablaEmpresas
          filas={visibles}
          tareas={datos.tareas}
          seleccion={seleccionValida}
          onSeleccion={setSeleccion}
          senalDestacada={senalDestacada}
          vacio={vacio}
          onAgregarContacto={(e) => abrir("contacto", { empresaId: e.id })}
          onCrearTarea={(e) => crearTareas([e])}
          onCrearOportunidad={(e) => abrir("oportunidad", { empresaId: e.id })}
          onDescartar={(e) => setPanel({ modo: "descartar", empresas: [e] })}
        />
        <CardFooter>
          <span role="status">
            {hayFiltros
              ? `Mostrando ${visibles.length.toLocaleString("es-MX")} de ${plural(todas.length, "empresa", "empresas")}`
              : `Mostrando ${plural(visibles.length, "empresa", "empresas")}`}
          </span>
          {hayFiltros && (
            <Button
              variant="ghost"
              size="sm"
              icon={X}
              onClick={() => setFiltros({ ...FILTROS_INICIALES, orden: filtros.orden })}
            >
              Quitar filtros
            </Button>
          )}
        </CardFooter>
      </Card>
      <PanelEstado
        empresas={panel?.empresas ?? null}
        modo={panel?.modo ?? "cambiar"}
        oportunidades={datos.oportunidades}
        onCerrar={() => setPanel(null)}
        onGuardar={alGuardarEstado}
      />
    </>
  );
}
