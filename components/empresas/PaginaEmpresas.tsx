"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { HOY, config } from "@/lib/datos";
import {
  FILTROS_ESTADO,
  FILTROS_VACIOS,
  aplicarFiltros,
  contarPorEstado,
  filasEmpresas,
  filtroDesdeURL,
  hayFiltros,
  nombrePais,
  opciones,
  ordenar,
  type FilaEmpresa,
  type Filtros,
  type FiltroEstado,
  type Orden,
} from "@/lib/empresas";
import { fechaCorta, fechaRelativa, sumarDias } from "@/lib/fechas";
import { capitalizar, moneda, plural, tituloLegible } from "@/lib/formato";
import { rutas } from "@/lib/rutas";
import {
  cambiarEstadoEmpresas,
  crearTareasBuscarContacto,
  instantanea,
  reactivarEmpresas,
  reintentar,
  restablecer,
  useCRM,
  type Datos,
} from "@/lib/store";
import type { Empresa, EstadoEmpresa } from "@/lib/tipos";
import { Boton, claseCampo } from "@/components/ui";
import { usePanel } from "@/components/panel/PanelProvider";
import { DialogoDescartar } from "@/components/empresas/DialogoDescartar";
import { MenuFila, type AccionMenu } from "@/components/empresas/MenuFila";

export function PaginaEmpresas() {
  const crm = useCRM();
  if (crm.estado === "cargando") return <CargandoEmpresas />;
  if (crm.estado === "error") return <ErrorAlCargar mensaje={crm.mensaje} />;
  return <Contenido datos={crm.datos} />;
}

function Contenedor({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-[96rem] space-y-6 px-6 py-8">{children}</main>;
}

const DESCRIPCION =
  "Cualquier empresa que podría necesitar tus servicios, aunque todavía no tengas a quién escribirle.";

// ─── Contenido ────────────────────────────────────────────────────────────

function Contenido({ datos }: { datos: Datos }) {
  const { abrir, avisar } = usePanel();
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();

  const filtroEstado = filtroDesdeURL(params.get("estado"), params.get("filtro"));
  const abierta = params.get("empresa");

  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);
  const [orden, setOrden] = useState<Orden>("alta");
  const [seleccion, setSeleccion] = useState<Set<string>>(() => new Set());
  const [descartar, setDescartar] = useState<string[] | null>(null);

  function cambiarURL(cambios: Record<string, string | null>) {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(cambios)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    const q = p.toString();
    router.replace(q ? `${ruta}?${q}` : ruta, { scroll: false });
  }

  const elegirEstado = (v: FiltroEstado) =>
    cambiarURL({ estado: v === "todas" ? null : v, filtro: null });
  const alternarFicha = (id: string) => cambiarURL({ empresa: abierta === id ? null : id });

  // Al llegar con ?empresa= (desde el buscador u otra página) se lleva la fila a la vista.
  useEffect(() => {
    if (abierta) document.getElementById(`empresa-${abierta}`)?.scrollIntoView({ block: "center" });
  }, [abierta]);

  if (datos.empresas.length === 0) return <EstadoVacio onAgregar={() => abrir({ tipo: "nueva-empresa" })} />;

  const filas = filasEmpresas(datos);
  const porBarra = aplicarFiltros(filas, filtros);
  const conteos = contarPorEstado(porBarra);
  const visibles = ordenar(
    filtroEstado === "todas" ? porBarra : porBarra.filter((f) => f.empresa.estado === filtroEstado),
    orden,
  );
  const seleccionadas = visibles.filter((f) => seleccion.has(f.empresa.id));
  const filtrosActivos = hayFiltros(filtros) || filtroEstado !== "todas";
  const empresaAbiertaOculta =
    abierta && !visibles.some((f) => f.empresa.id === abierta)
      ? datos.empresas.find((e) => e.id === abierta)
      : undefined;

  function limpiarFiltros() {
    setFiltros(FILTROS_VACIOS);
    elegirEstado("todas");
  }

  function crearTareasBuscar(objetivo: FilaEmpresa[]) {
    const elegibles = objetivo.filter((f) => f.empresa.estado !== "Descartada");
    const antes = instantanea();
    const vencimiento = sumarDias(HOY, 1);
    const creadas = crearTareasBuscarContacto(
      elegibles.map((f) => ({ id: f.empresa.id, nombre: f.empresa.nombre })),
      { vencimiento, prioridad: "Media" },
    );
    const omitidas = objetivo.length - creadas;
    if (creadas === 0) {
      avisar(
        objetivo.length === 1
          ? "Esa empresa ya tiene una tarea “Buscar contacto” pendiente"
          : "Ninguna tarea creada: todas ya tenían una pendiente o están descartadas",
      );
      return;
    }
    const cuando = fechaRelativa(vencimiento).toLowerCase();
    avisar(
      objetivo.length === 1
        ? `Tarea creada para ${cuando}: buscar contacto en ${objetivo[0].empresa.nombre}`
        : `${plural(creadas, "tarea “Buscar contacto” creada", "tareas “Buscar contacto” creadas")} para ${cuando}` +
            (omitidas > 0 ? ` · ${omitidas} omitida${omitidas === 1 ? "" : "s"} (ya tenía tarea o está descartada)` : ""),
      antes,
    );
  }

  function cambiarEstadoLote(estado: EstadoEmpresa) {
    const ids = seleccionadas.map((f) => f.empresa.id);
    if (estado === "Descartada") {
      setDescartar(ids);
      return;
    }
    const antes = instantanea();
    cambiarEstadoEmpresas(ids, estado);
    avisar(`${plural(ids.length, "empresa")} en ${estado}`, antes);
    setSeleccion(new Set());
  }

  const aDescartar = descartar ? datos.empresas.filter((e) => descartar.includes(e.id)) : [];

  return (
    <Contenedor>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-baseline gap-2 text-2xl font-semibold tracking-tight text-zinc-900">
            Empresas
            <span className="text-base font-normal text-zinc-500">{datos.empresas.length}</span>
          </h1>
          <p className="mt-1 text-sm text-zinc-600">{DESCRIPCION}</p>
        </div>
        <Boton variante="primario" onClick={() => abrir({ tipo: "nueva-empresa" })}>
          <span aria-hidden>＋</span> Agregar empresa
        </Boton>
      </header>

      <FiltrosRapidos actual={filtroEstado} conteos={conteos} onElegir={elegirEstado} />

      <BarraFiltros
        empresas={datos.empresas}
        filtros={filtros}
        onFiltros={setFiltros}
        orden={orden}
        onOrden={setOrden}
        onLimpiar={hayFiltros(filtros) ? () => setFiltros(FILTROS_VACIOS) : undefined}
      />

      {empresaAbiertaOculta && (
        <p className="rounded-md bg-indigo-50 px-4 py-2 text-sm text-indigo-900">
          {empresaAbiertaOculta.nombre} no aparece con los filtros actuales.{" "}
          <button type="button" className="font-semibold underline" onClick={limpiarFiltros}>
            Quitar filtros
          </button>
        </p>
      )}

      {visibles.length === 0 ? (
        <SinResultados onLimpiar={filtrosActivos ? limpiarFiltros : undefined} />
      ) : (
        <section aria-label="Lista de empresas" className="space-y-3">
          {seleccionadas.length > 0 && (
            <BarraLote
              cuantas={seleccionadas.length}
              onCambiarEstado={cambiarEstadoLote}
              onCrearTareas={() => {
                crearTareasBuscar(seleccionadas);
                setSeleccion(new Set());
              }}
              onQuitar={() => setSeleccion(new Set())}
            />
          )}
          <Tabla
            datos={datos}
            filas={visibles}
            seleccion={seleccion}
            onSeleccion={setSeleccion}
            abierta={abierta}
            onAlternarFicha={alternarFicha}
            onDescartar={(id) => setDescartar([id])}
            onBuscarContacto={(fila) => crearTareasBuscar([fila])}
          />
          <p className="text-xs text-zinc-500">
            Mostrando {plural(visibles.length, "empresa")}
            {visibles.length !== datos.empresas.length && ` de ${datos.empresas.length}`}.
          </p>
        </section>
      )}

      {descartar && (
        <DialogoDescartar
          key={descartar.join(",")}
          empresas={aDescartar}
          oportunidadesAbiertas={datos.oportunidades.filter(
            (o) => o.estado === "Abierta" && descartar.includes(o.empresaId),
          ).length}
          onCerrar={(hecho) => {
            setDescartar(null);
            if (hecho) setSeleccion(new Set());
          }}
        />
      )}
    </Contenedor>
  );
}

// ─── Filtros ──────────────────────────────────────────────────────────────

function FiltrosRapidos({
  actual,
  conteos,
  onElegir,
}: {
  actual: FiltroEstado;
  conteos: Record<FiltroEstado, number>;
  onElegir: (v: FiltroEstado) => void;
}) {
  return (
    <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2 border-b border-zinc-200 pb-4">
      {FILTROS_ESTADO.map((f) => {
        const activo = actual === f.valor;
        return (
          <button
            key={f.valor}
            type="button"
            aria-pressed={activo}
            onClick={() => onElegir(f.valor)}
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors
              focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                activo ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
          >
            {f.etiqueta}
            <span
              className={`rounded-full px-1.5 text-xs tabular-nums ${activo ? "bg-white/20 text-white" : "bg-white text-zinc-600"}`}
            >
              {conteos[f.valor]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function BarraFiltros({
  empresas,
  filtros,
  onFiltros,
  orden,
  onOrden,
  onLimpiar,
}: {
  empresas: Empresa[];
  filtros: Filtros;
  onFiltros: (f: Filtros) => void;
  orden: Orden;
  onOrden: (o: Orden) => void;
  onLimpiar?: () => void;
}) {
  const set = (parcial: Partial<Filtros>) => onFiltros({ ...filtros, ...parcial });
  const claseSelect = `${claseCampo} w-auto min-w-0`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="search"
        aria-label="Buscar por nombre o sitio web"
        placeholder="Buscar por nombre o sitio web"
        className={`${claseCampo} w-full sm:w-64`}
        value={filtros.texto}
        onChange={(e) => set({ texto: e.target.value })}
      />
      <select aria-label="Industria" className={claseSelect} value={filtros.industria} onChange={(e) => set({ industria: e.target.value })}>
        <option value="">Toda industria</option>
        {opciones(empresas, "industria").map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      <select aria-label="País" className={claseSelect} value={filtros.pais} onChange={(e) => set({ pais: e.target.value })}>
        <option value="">Todo país</option>
        {opciones(empresas, "pais").map((v) => (
          <option key={v} value={v}>
            {nombrePais(v)}
          </option>
        ))}
      </select>
      <select aria-label="Tamaño" className={claseSelect} value={filtros.tamano} onChange={(e) => set({ tamano: e.target.value })}>
        <option value="">Todo tamaño</option>
        {opciones(empresas, "tamano").map((v) => (
          <option key={v} value={v}>
            {v} personas
          </option>
        ))}
      </select>
      <select aria-label="Fuente" className={claseSelect} value={filtros.fuente} onChange={(e) => set({ fuente: e.target.value })}>
        <option value="">Toda fuente</option>
        {config.fuentes.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      {onLimpiar && (
        <Boton variante="fantasma" onClick={onLimpiar}>
          Limpiar
        </Boton>
      )}
      <label className="ml-auto flex items-center gap-2 text-sm text-zinc-600">
        Ordenar por
        <select className={claseSelect} value={orden} onChange={(e) => onOrden(e.target.value as Orden)}>
          <option value="alta">Fecha de alta</option>
          <option value="actividad">Última actividad</option>
        </select>
      </label>
    </div>
  );
}

// ─── Acciones en lote ─────────────────────────────────────────────────────

function BarraLote({
  cuantas,
  onCambiarEstado,
  onCrearTareas,
  onQuitar,
}: {
  cuantas: number;
  onCambiarEstado: (e: EstadoEmpresa) => void;
  onCrearTareas: () => void;
  onQuitar: () => void;
}) {
  return (
    <div
      role="region"
      aria-label="Acciones para las empresas seleccionadas"
      className="flex flex-wrap items-center gap-3 rounded-lg bg-indigo-50 px-4 py-2.5 text-sm"
    >
      <span className="font-medium text-indigo-950">
        {plural(cuantas, "seleccionada", "seleccionadas")}
      </span>
      <select
        aria-label="Cambiar estado de las seleccionadas"
        className={`${claseCampo} w-auto py-1.5`}
        value=""
        onChange={(e) => e.target.value && onCambiarEstado(e.target.value as EstadoEmpresa)}
      >
        <option value="">Cambiar estado…</option>
        {config.estadosEmpresa.map((e) => (
          <option key={e} value={e}>
            {e === "Descartada" ? "Descartada (pide motivo)" : e}
          </option>
        ))}
      </select>
      <Boton tamano="sm" onClick={onCrearTareas}>
        Crear tareas “Buscar contacto”
      </Boton>
      <Boton tamano="sm" variante="fantasma" className="ml-auto" onClick={onQuitar}>
        Quitar selección
      </Boton>
    </div>
  );
}

// ─── Tabla ────────────────────────────────────────────────────────────────

const clasesEstado: Record<EstadoEmpresa, string> = {
  Identificada: "bg-zinc-100 text-zinc-700 ring-zinc-500/20",
  "Con contacto": "bg-sky-50 text-sky-800 ring-sky-600/20",
  "En proceso": "bg-indigo-50 text-indigo-800 ring-indigo-600/20",
  Cliente: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  Descartada: "bg-white text-zinc-500 ring-zinc-300",
};

const etiquetaEstado: Record<EstadoEmpresa, string> = {
  Identificada: "Sin contacto",
  "Con contacto": "Con contacto",
  "En proceso": "En proceso",
  Cliente: "Cliente",
  Descartada: "Descartada",
};

function EtiquetaEstado({ estado }: { estado: EstadoEmpresa }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${clasesEstado[estado]}`}
    >
      {etiquetaEstado[estado]}
    </span>
  );
}

const COLUMNAS = 12;

function Tabla({
  datos,
  filas,
  seleccion,
  onSeleccion,
  abierta,
  onAlternarFicha,
  onDescartar,
  onBuscarContacto,
}: {
  datos: Datos;
  filas: FilaEmpresa[];
  seleccion: Set<string>;
  onSeleccion: (s: Set<string>) => void;
  abierta: string | null;
  onAlternarFicha: (id: string) => void;
  onDescartar: (id: string) => void;
  onBuscarContacto: (fila: FilaEmpresa) => void;
}) {
  const { abrir, avisar } = usePanel();
  const todas = filas.length > 0 && filas.every((f) => seleccion.has(f.empresa.id));
  const algunas = !todas && filas.some((f) => seleccion.has(f.empresa.id));
  const casillaTodas = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (casillaTodas.current) casillaTodas.current.indeterminate = algunas;
  }, [algunas]);

  function alternar(id: string) {
    const s = new Set(seleccion);
    if (s.has(id)) s.delete(id);
    else s.add(id);
    onSeleccion(s);
  }

  function acciones(f: FilaEmpresa): AccionMenu[] {
    const e = f.empresa;
    const descartada = e.estado === "Descartada";
    return [
      {
        etiqueta: "Agregar contacto",
        onSelect: () => abrir({ tipo: "agregar-contacto", empresaId: e.id }),
      },
      {
        etiqueta: "Crear tarea “Buscar contacto”",
        onSelect: () => onBuscarContacto(f),
        deshabilitada: descartada
          ? "La empresa está descartada"
          : f.tareaBuscarPendiente
            ? "Ya tiene una pendiente"
            : undefined,
      },
      {
        etiqueta: "Crear oportunidad",
        onSelect: () => abrir({ tipo: "nueva-oportunidad", empresaId: e.id }),
        deshabilitada: descartada
          ? "Reactívala primero"
          : f.contactos === 0
            ? "Primero agrega un contacto"
            : undefined,
      },
      descartada
        ? {
            etiqueta: "Reactivar",
            onSelect: () => {
              const antes = instantanea();
              reactivarEmpresas([e.id]);
              avisar(`${e.nombre} reactivada`, antes);
            },
          }
        : { etiqueta: "Descartar…", onSelect: () => onDescartar(e.id), peligro: true },
    ];
  }

  const th = "px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500 whitespace-nowrap";

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200">
      <table className="min-w-full divide-y divide-zinc-200 text-sm">
        <thead className="bg-zinc-50">
          <tr>
            <th scope="col" className="w-10 px-3 py-2.5">
              <input
                ref={casillaTodas}
                type="checkbox"
                aria-label="Seleccionar todas las empresas visibles"
                checked={todas}
                onChange={() =>
                  onSeleccion(todas ? new Set() : new Set([...seleccion, ...filas.map((f) => f.empresa.id)]))
                }
                className="size-4 rounded border-zinc-300 accent-indigo-600"
              />
            </th>
            <th scope="col" className={th}>Empresa</th>
            <th scope="col" className={th}>Industria</th>
            <th scope="col" className={th}>Tamaño</th>
            <th scope="col" className={th}>País</th>
            <th scope="col" className={th}>Fuente</th>
            <th scope="col" className={th}>Estado</th>
            <th scope="col" className={`${th} text-right`}>Contactos</th>
            <th scope="col" className={th}>Por qué encaja</th>
            <th scope="col" className={th}>Última actividad</th>
            <th scope="col" className={th}>Próximo paso</th>
            <th scope="col" className="px-3 py-2.5">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 bg-white">
          {filas.map((f) => {
            const e = f.empresa;
            const abiertaAqui = abierta === e.id;
            const seleccionada = seleccion.has(e.id);
            return (
              <Fragment key={e.id}>
                <tr
                  id={`empresa-${e.id}`}
                  className={`${seleccionada ? "bg-indigo-50/50" : abiertaAqui ? "bg-zinc-50" : "hover:bg-zinc-50"} ${
                    e.estado === "Descartada" ? "text-zinc-500" : ""
                  }`}
                >
                  <td className="px-3 py-3 align-top">
                    <input
                      type="checkbox"
                      aria-label={`Seleccionar ${e.nombre}`}
                      checked={seleccionada}
                      onChange={() => alternar(e.id)}
                      className="size-4 rounded border-zinc-300 accent-indigo-600"
                    />
                  </td>
                  <td className="min-w-48 px-3 py-3 align-top">
                    <button
                      type="button"
                      aria-expanded={abiertaAqui}
                      aria-controls={`ficha-${e.id}`}
                      onClick={() => onAlternarFicha(e.id)}
                      className="text-left font-medium text-zinc-900 hover:text-indigo-700 hover:underline"
                    >
                      <span aria-hidden className="mr-1 inline-block w-3 text-xs text-zinc-400">
                        {abiertaAqui ? "▾" : "▸"}
                      </span>
                      {e.nombre}
                    </button>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 pl-4">
                      {e.sitioWeb ? (
                        <a
                          href={`https://${e.sitioWeb.replace(/^https?:\/\//, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-zinc-500 hover:text-indigo-700 hover:underline"
                        >
                          {e.sitioWeb}
                        </a>
                      ) : (
                        <span className="text-xs text-zinc-400">Sin sitio web</span>
                      )}
                      {e.senalDeCompra && e.estado !== "Descartada" && (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
                          {e.senalDeCompra}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 align-top">{e.industria || <Vacio />}</td>
                  <td className="whitespace-nowrap px-3 py-3 align-top tabular-nums">{e.tamano || <Vacio />}</td>
                  <td className="whitespace-nowrap px-3 py-3 align-top">{e.pais ? nombrePais(e.pais) : <Vacio />}</td>
                  <td className="whitespace-nowrap px-3 py-3 align-top">{e.fuente}</td>
                  <td className="px-3 py-3 align-top">
                    <EtiquetaEstado estado={e.estado} />
                    {e.estado === "Descartada" && e.motivoDescarte && (
                      <span className="mt-1 block max-w-40 text-xs text-zinc-500">{e.motivoDescarte}</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right align-top tabular-nums">
                    {f.contactos === 0 ? <span className="text-zinc-400">0</span> : f.contactos}
                  </td>
                  <td className="px-3 py-3 align-top">
                    {e.porQueEncaja ? (
                      <p className="line-clamp-2 w-56 text-zinc-600" title={e.porQueEncaja}>
                        {e.porQueEncaja}
                      </p>
                    ) : (
                      <Vacio />
                    )}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 align-top">
                    <time dateTime={f.ultimaActividad} title={fechaCorta(f.ultimaActividad)}>
                      {fechaRelativa(f.ultimaActividad)}
                    </time>
                  </td>
                  <td className="min-w-48 px-3 py-3 align-top">
                    <ProximoPaso fila={f} />
                  </td>
                  <td className="px-3 py-2 text-right align-top">
                    <MenuFila etiqueta={`Acciones para ${e.nombre}`} acciones={acciones(f)} />
                  </td>
                </tr>
                {abiertaAqui && (
                  <tr id={`ficha-${e.id}`} className="bg-zinc-50">
                    <td />
                    <td colSpan={COLUMNAS - 1} className="px-3 pb-5 pt-1">
                      <Ficha datos={datos} fila={f} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Vacio() {
  return <span className="text-zinc-400">—</span>;
}

function ProximoPaso({ fila }: { fila: FilaEmpresa }) {
  const t = fila.proximoPaso;
  if (!t) {
    if (fila.empresa.estado === "Descartada") return <Vacio />;
    return <span className="text-sm text-amber-700">Sin próximo paso</span>;
  }
  const vencida = t.vencimiento < HOY;
  return (
    <div>
      <p className="line-clamp-2 text-zinc-800">{tituloLegible(t.titulo)}</p>
      <p className={`text-xs ${vencida ? "font-medium text-red-700" : "text-zinc-500"}`}>
        {vencida ? "Vencida · " : ""}
        <time dateTime={t.vencimiento}>{fechaRelativa(t.vencimiento)}</time>
        {t.hora && ` · ${t.hora}`}
      </p>
    </div>
  );
}

// ─── Ficha de empresa (fila desplegada) ───────────────────────────────────

function Ficha({ datos, fila }: { datos: Datos; fila: FilaEmpresa }) {
  const { abrir } = usePanel();
  const e = fila.empresa;
  const contactos = datos.contactos.filter((c) => c.empresaId === e.id);
  const oportunidades = datos.oportunidades
    .filter((o) => o.empresaId === e.id)
    .sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion));
  const tareas = datos.tareas
    .filter((t) => t.empresaId === e.id && t.estado === "Pendiente")
    .sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <dl className="grid max-w-3xl gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-zinc-500">Por qué encaja</dt>
          <dd className="text-zinc-800">{e.porQueEncaja || "Sin definir"}</dd>
          {e.senalDeCompra && (
            <>
              <dt className="text-zinc-500">Señal de compra</dt>
              <dd className="text-zinc-800">{e.senalDeCompra}</dd>
            </>
          )}
          {e.estado === "Descartada" && (
            <>
              <dt className="text-zinc-500">Motivo de descarte</dt>
              <dd className="text-zinc-800">{e.motivoDescarte || "Sin motivo registrado"}</dd>
            </>
          )}
          <dt className="text-zinc-500">Alta</dt>
          <dd className="text-zinc-800">
            {capitalizar(fechaCorta(e.fechaAlta))} · Responsable: {e.responsable}
          </dd>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Boton tamano="sm" onClick={() => abrir({ tipo: "registrar-actividad", empresaId: e.id })}>
            Registrar actividad
          </Boton>
          <Boton tamano="sm" onClick={() => abrir({ tipo: "nueva-tarea", empresaId: e.id })}>
            Nueva tarea
          </Boton>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <BloqueFicha
          titulo="Contactos"
          cuenta={contactos.length}
          accion={
            <button
              type="button"
              className="text-xs font-medium text-indigo-700 hover:underline"
              onClick={() => abrir({ tipo: "agregar-contacto", empresaId: e.id })}
            >
              Agregar
            </button>
          }
          vacio="Todavía no tienes a quién escribirle."
        >
          {contactos.map((c) => (
            <li key={c.id}>
              <p className="font-medium text-zinc-900">{c.nombre}</p>
              <p className="text-xs text-zinc-500">{[c.puesto, c.correo, c.telefono].filter(Boolean).join(" · ")}</p>
            </li>
          ))}
        </BloqueFicha>

        <BloqueFicha
          titulo="Oportunidades"
          cuenta={oportunidades.length}
          accion={
            contactos.length > 0 && e.estado !== "Descartada" ? (
              <button
                type="button"
                className="text-xs font-medium text-indigo-700 hover:underline"
                onClick={() => abrir({ tipo: "nueva-oportunidad", empresaId: e.id })}
              >
                Crear
              </button>
            ) : undefined
          }
          vacio={contactos.length === 0 ? "Necesitas un contacto para crear una oportunidad." : "Sin oportunidades."}
        >
          {oportunidades.map((o) => (
            <li key={o.id}>
              <Link href={rutas.oportunidad(o.id)} className="font-medium text-zinc-900 hover:text-indigo-700 hover:underline">
                {o.nombre}
              </Link>
              <p className="text-xs text-zinc-500">
                {o.etapa} · {moneda(o.valor)}
              </p>
            </li>
          ))}
        </BloqueFicha>

        <BloqueFicha titulo="Tareas pendientes" cuenta={tareas.length} vacio="Sin tareas pendientes.">
          {tareas.map((t) => (
            <li key={t.id} className="flex items-start justify-between gap-2">
              <div>
                <p className="text-zinc-900">{tituloLegible(t.titulo)}</p>
                <p className={`text-xs ${t.vencimiento < HOY ? "text-red-700" : "text-zinc-500"}`}>
                  {fechaRelativa(t.vencimiento)}
                </p>
              </div>
              <button
                type="button"
                className="shrink-0 text-xs font-medium text-indigo-700 hover:underline"
                onClick={() => abrir({ tipo: "completar-tarea", tareaId: t.id })}
              >
                Completar
              </button>
            </li>
          ))}
        </BloqueFicha>
      </div>
    </div>
  );
}

function BloqueFicha({
  titulo,
  cuenta,
  accion,
  vacio,
  children,
}: {
  titulo: string;
  cuenta: number;
  accion?: ReactNode;
  vacio: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {titulo} <span className="font-normal">({cuenta})</span>
        </h3>
        {accion}
      </div>
      {cuenta === 0 ? (
        <p className="text-sm text-zinc-500">{vacio}</p>
      ) : (
        <ul className="space-y-2 text-sm">{children}</ul>
      )}
    </div>
  );
}

// ─── Estados de la página ─────────────────────────────────────────────────

function EstadoVacio({ onAgregar }: { onAgregar: () => void }) {
  return (
    <Contenedor>
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Empresas</h1>
      <div className="rounded-xl border border-dashed border-zinc-300 px-6 py-14 text-center">
        <h2 className="text-lg font-semibold text-zinc-900">Empieza tu lista de empresas</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-zinc-600">
          Aquí guardas cualquier empresa que podría necesitar tus servicios, aunque todavía no tengas a quién
          escribirle. Anota por qué encaja y, cuando encuentres a la persona indicada, agrégala como contacto para
          empezar la conversación.
        </p>
        <Boton variante="primario" className="mt-6" onClick={onAgregar}>
          Agregar la primera empresa
        </Boton>
        <p className="mt-3 text-xs text-zinc-500">Solo necesitas el nombre y el sitio web.</p>
      </div>
    </Contenedor>
  );
}

function SinResultados({ onLimpiar }: { onLimpiar?: () => void }) {
  return (
    <div className="rounded-lg border border-dashed border-zinc-300 px-6 py-12 text-center">
      <p className="font-medium text-zinc-900">Ninguna empresa coincide con estos filtros</p>
      <p className="mt-1 text-sm text-zinc-600">Prueba con otra búsqueda o quita algún filtro.</p>
      {onLimpiar && (
        <Boton className="mt-4" onClick={onLimpiar}>
          Quitar todos los filtros
        </Boton>
      )}
    </div>
  );
}

export function CargandoEmpresas() {
  return (
    <Contenedor>
      <div aria-busy="true" aria-live="polite" className="space-y-6">
        <span className="sr-only">Cargando empresas…</span>
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <div className="h-7 w-36 animate-pulse rounded bg-zinc-200" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded bg-zinc-100" />
          </div>
          <div className="h-9 w-36 animate-pulse rounded-md bg-zinc-200" />
        </div>
        <div className="flex gap-2 border-b border-zinc-200 pb-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-8 w-28 animate-pulse rounded-full bg-zinc-100" />
          ))}
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-64 animate-pulse rounded-md bg-zinc-100" />
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-9 w-32 animate-pulse rounded-md bg-zinc-100" />
          ))}
        </div>
        <div className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-4">
              <div className="size-4 animate-pulse rounded bg-zinc-100" />
              <div className="h-4 w-40 animate-pulse rounded bg-zinc-200" />
              <div className="h-4 flex-1 animate-pulse rounded bg-zinc-100" />
            </div>
          ))}
        </div>
      </div>
    </Contenedor>
  );
}

function ErrorAlCargar({ mensaje }: { mensaje: string }) {
  return (
    <Contenedor>
      <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-6 py-8 text-center">
        <h1 className="text-lg font-semibold text-red-900">No pudimos cargar tus empresas</h1>
        <p className="mt-1 text-sm text-red-800">{mensaje}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Boton variante="primario" onClick={reintentar}>
            Reintentar
          </Boton>
          <Boton
            onClick={() => {
              if (window.confirm("Se borrarán los cambios guardados en este navegador y se cargarán los datos originales. ¿Continuar?")) {
                restablecer();
              }
            }}
          >
            Restablecer datos
          </Boton>
        </div>
      </div>
    </Contenedor>
  );
}
