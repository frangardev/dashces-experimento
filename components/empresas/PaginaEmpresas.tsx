"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, Card, EmptyState, FilterTabs, PageHeader, SearchInput, Select, useToast } from "@dashces/ui";
import { Building, CloudOff, Plus, RotateCcw, SearchX } from "lucide-react";
import { BarraLote } from "@/components/empresas/BarraLote";
import { DrawerDescartar } from "@/components/empresas/DrawerDescartar";
import { DrawerEmpresa } from "@/components/empresas/DrawerEmpresa";
import { TablaEmpresas } from "@/components/empresas/TablaEmpresas";
import { useAccionesEmpresa } from "@/components/empresas/useAccionesEmpresa";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import { config } from "@/lib/datos";
import {
  ETIQUETA_ESTADO,
  FILTROS_ESTADO,
  FILTROS_VACIOS,
  bloqueoCambioEstado,
  conteosPorEstado,
  esFiltroEstado,
  filasEmpresas,
  filtrarEmpresas,
  nombrePais,
  valoresDe,
  type FilaEmpresa,
  type FiltroEstado,
  type Orden,
} from "@/lib/empresas";
import { plural } from "@/lib/hoy";
import { useCrm } from "@/lib/store";
import type { EstadoEmpresa } from "@/lib/tipos";

const DESCRIPCION = "Toda empresa que podría necesitar tus servicios, aunque todavía no tengas a quién escribirle.";

export function PaginaEmpresas() {
  const { carga, error, datos, hoy, reintentar, restablecer } = useCrm();
  const { abrir } = usePanelNuevo();
  const { toast } = useToast();
  const acciones = useAccionesEmpresa();
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();

  // Estado y empresa abierta viven en la URL: Hoy y el buscador enlazan a ellos.
  const paramEstado = params.get("estado");
  const estado: FiltroEstado = esFiltroEstado(paramEstado) ? paramEstado : "todas";
  const empresaAbierta = params.get("empresa");

  const [filtros, setFiltros] = useState(FILTROS_VACIOS);
  const [orden, setOrden] = useState<Orden>("alta");
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [porDescartar, setPorDescartar] = useState<FilaEmpresa[] | null>(null);

  const filas = useMemo(() => filasEmpresas(datos), [datos]);
  const conteos = useMemo(() => conteosPorEstado(filas), [filas]);
  const visibles = useMemo(
    () => filtrarEmpresas(filas, { ...filtros, estado, orden }),
    [filas, filtros, estado, orden],
  );
  const opciones = useMemo(
    () => ({
      industria: valoresDe(datos.empresas, "industria").map((v) => ({ value: v, label: v })),
      pais: valoresDe(datos.empresas, "pais").map((v) => ({ value: v, label: nombrePais(v) })),
      tamano: valoresDe(datos.empresas, "tamano").map((v) => ({ value: v, label: `${v} personas` })),
      fuente: config.fuentes.map((v) => ({ value: v, label: v })),
    }),
    [datos.empresas],
  );

  // La selección solo cuenta lo que se ve: al filtrar, las filas ocultas dejan de estar seleccionadas.
  const idsVisibles = new Set(visibles.map((f) => f.empresa.id));
  const seleccionVisible = seleccion.filter((id) => idsVisibles.has(id));
  const filasSeleccionadas = visibles.filter((f) => seleccionVisible.includes(f.empresa.id));
  const filaAbierta = empresaAbierta ? filas.find((f) => f.empresa.id === empresaAbierta) : undefined;

  const hayFiltros = Object.values(filtros).some(Boolean);
  const hayFiltrosOEstado = hayFiltros || estado !== "todas";

  const fijarParams = (cambios: Record<string, string | null>) => {
    const siguiente = new URLSearchParams(params.toString());
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    const query = siguiente.toString();
    router.replace(query ? `${ruta}?${query}` : ruta, { scroll: false });
  };

  const quitarFiltros = () => {
    setFiltros(FILTROS_VACIOS);
    fijarParams({ estado: null });
  };

  const agregarEmpresa = () => abrir("empresa");
  const accionAgregar = (
    <Button icon={Plus} onClick={agregarEmpresa} disabled={carga !== "listo"}>
      Agregar empresa
    </Button>
  );

  const confirmarDescarte = (seleccionadas: FilaEmpresa[], motivo: string) => {
    acciones.cambiarEstado(
      seleccionadas,
      "Descartada",
      motivo,
      seleccionadas.length === 1 ? "Empresa descartada" : `${seleccionadas.length} empresas descartadas`,
      motivo,
    );
    setPorDescartar(null);
    setSeleccion([]);
  };

  const cambiarEstadoLote = (destino: EstadoEmpresa) => {
    if (destino === "Descartada") {
      const aptas = filasSeleccionadas.filter((f) => f.empresa.estado !== "Descartada");
      if (aptas.length) setPorDescartar(aptas);
      else toast({ title: "Ya están descartadas" });
      return;
    }
    const aptas: FilaEmpresa[] = [];
    const razones = new Map<string, number>();
    for (const f of filasSeleccionadas) {
      const bloqueo = bloqueoCambioEstado(f, destino);
      if (bloqueo) razones.set(bloqueo, (razones.get(bloqueo) ?? 0) + 1);
      else aptas.push(f);
    }
    const omitidas = [...razones].map(([razon, n]) => `${n} ${razon}`).join(", ");
    if (!aptas.length) {
      toast({
        title: "No se cambió ninguna empresa",
        description: `Para estar en “${ETIQUETA_ESTADO[destino]}”: ${omitidas}.`,
      });
      return;
    }
    acciones.cambiarEstado(
      aptas,
      destino,
      null,
      `${aptas.length === 1 ? "Empresa movida" : `${aptas.length} empresas movidas`} a ${ETIQUETA_ESTADO[destino]}`,
      omitidas ? `Se omitieron: ${omitidas}` : undefined,
    );
    setSeleccion([]);
  };

  const buscarContactoLote = () => {
    acciones.buscarContacto(filasSeleccionadas);
    setSeleccion([]);
  };

  if (carga === "error") {
    return (
      <>
        <PageHeader title="Empresas" description={DESCRIPCION} />
        <Card>
          <EmptyState
            icon={CloudOff}
            title="No se pudieron cargar tus empresas"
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

  if (carga === "cargando") {
    return (
      <>
        <PageHeader title="Empresas" description={DESCRIPCION} actions={accionAgregar} />
        <Esqueleto />
      </>
    );
  }

  if (datos.empresas.length === 0) {
    return (
      <>
        <PageHeader title="Empresas" description="0 empresas" actions={accionAgregar} />
        <Card>
          <EmptyState
            icon={Building}
            headingLevel={2}
            title="Aún no tienes empresas"
            description="Guarda aquí cualquier empresa que podría necesitar tus servicios, aunque todavía no sepas a quién escribirle. Después le agregas contactos, tareas para investigarla y oportunidades."
            action={
              <Button icon={Plus} onClick={agregarEmpresa}>
                Agregar la primera empresa
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  const acc = {
    onAgregarContacto: acciones.agregarContacto,
    onBuscarContacto: (f: FilaEmpresa) => acciones.buscarContacto([f]),
    onCrearOportunidad: acciones.crearOportunidad,
    onDescartar: (f: FilaEmpresa) => setPorDescartar([f]),
  };

  return (
    <>
      <PageHeader
        title="Empresas"
        description={
          <>
            <span className="text-text">{plural(datos.empresas.length, "empresa", "empresas")}</span> · {DESCRIPCION}
          </>
        }
        actions={accionAgregar}
      />

      <div className="flex flex-col gap-3">
        <FilterTabs<FiltroEstado>
          aria-label="Filtrar por estado"
          tabs={FILTROS_ESTADO.map((f) => ({ value: f.value, label: f.label, count: conteos[f.value] }))}
          value={estado}
          onValueChange={(v) => fijarParams({ estado: v === "todas" ? null : v })}
        />

        <div role="search" aria-label="Filtrar empresas" className="flex flex-wrap items-end gap-2">
          <SearchInput
            label="Buscar por nombre o sitio web"
            placeholder="Buscar por nombre o sitio web"
            className="min-w-56 flex-1"
            value={filtros.texto}
            onValueChange={(texto) => setFiltros({ ...filtros, texto })}
          />
          <Select
            label="Industria"
            hideLabel
            placeholder="Todas las industrias"
            options={opciones.industria}
            value={filtros.industria}
            onChange={(e) => setFiltros({ ...filtros, industria: e.target.value })}
          />
          <Select
            label="País"
            hideLabel
            placeholder="Todos los países"
            options={opciones.pais}
            value={filtros.pais}
            onChange={(e) => setFiltros({ ...filtros, pais: e.target.value })}
          />
          <Select
            label="Tamaño"
            hideLabel
            placeholder="Todos los tamaños"
            options={opciones.tamano}
            value={filtros.tamano}
            onChange={(e) => setFiltros({ ...filtros, tamano: e.target.value })}
          />
          <Select
            label="Fuente"
            hideLabel
            placeholder="Todas las fuentes"
            options={opciones.fuente}
            value={filtros.fuente}
            onChange={(e) => setFiltros({ ...filtros, fuente: e.target.value })}
          />
          <Select
            label="Ordenar por"
            hideLabel
            options={[
              { value: "alta", label: "Más recientes primero" },
              { value: "actividad", label: "Última actividad" },
            ]}
            value={orden}
            onChange={(e) => setOrden(e.target.value as Orden)}
          />
          {hayFiltros && (
            <Button variant="ghost" onClick={() => setFiltros(FILTROS_VACIOS)}>
              Quitar filtros
            </Button>
          )}
        </div>

        <p className="sr-only" role="status">
          {plural(visibles.length, "empresa", "empresas")} en la tabla
        </p>

        {seleccionVisible.length > 0 && (
          <BarraLote
            cantidad={seleccionVisible.length}
            onCambiarEstado={cambiarEstadoLote}
            onBuscarContacto={buscarContactoLote}
            onLimpiar={() => setSeleccion([])}
          />
        )}

        <Card inset="compact">
          <TablaEmpresas
            filas={visibles}
            hoy={hoy}
            seleccion={seleccionVisible}
            onSeleccion={setSeleccion}
            onAbrir={(f) => fijarParams({ empresa: f.empresa.id })}
            {...acc}
            vacio={
              <EmptyState
                size="compact"
                icon={SearchX}
                title="Ninguna empresa coincide"
                description={
                  hayFiltrosOEstado
                    ? "Prueba con otro filtro o agrega la empresa que buscas."
                    : "Agrega una empresa para empezar."
                }
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    {hayFiltrosOEstado && (
                      <Button variant="secondary" size="sm" onClick={quitarFiltros}>
                        Quitar filtros
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" icon={Plus} onClick={agregarEmpresa}>
                      Agregar empresa
                    </Button>
                  </div>
                }
              />
            }
          />
        </Card>
      </div>

      <DrawerEmpresa fila={filaAbierta} onCerrar={() => fijarParams({ empresa: null })} {...acc} />
      <DrawerDescartar filas={porDescartar} onCerrar={() => setPorDescartar(null)} onConfirmar={confirmarDescarte} />
    </>
  );
}

function Barra({ className = "" }: { className?: string }) {
  return <div className={`h-3 animate-pulse rounded-pill bg-surface-sunken ${className}`} />;
}

function Esqueleto() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <p role="status" className="sr-only">
        Cargando tus empresas…
      </p>
      <div aria-hidden="true" className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-9 w-28 animate-pulse rounded-pill bg-surface-sunken" />
          ))}
        </div>
        <div className="h-11 animate-pulse rounded-pill bg-surface-sunken" />
        <Card inset="compact">
          <div className="flex flex-col gap-5 p-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="flex items-center gap-4">
                <div className="size-4 animate-pulse rounded-sm bg-surface-sunken" />
                <div className="flex w-44 flex-col gap-2">
                  <Barra className="w-3/4" />
                  <Barra className="w-1/2" />
                </div>
                <Barra className="w-20" />
                <Barra className="w-16" />
                <Barra className="w-24" />
                <Barra className="hidden flex-1 md:block" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
