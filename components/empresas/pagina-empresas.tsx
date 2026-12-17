"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { HOY, config } from "@/lib/datos";
import { enlaceOportunidad } from "@/lib/consultas";
import {
  FILTROS_ESTADO,
  FILTROS_VACIOS,
  bloqueoCambioEstado,
  cambiarEstadoEmpresas,
  claveFiltroValida,
  crearTareasBuscarContacto,
  filasEmpresas,
  filtrarFilas,
  hayFiltros,
  nombrePais,
  ordenarFilas,
  restaurarEmpresa,
  urlSitio,
  valoresUnicos,
  type ClaveFiltroEstado,
  type FilaEmpresa,
  type Filtros,
} from "@/lib/empresas";
import { diasEntre, fechaDiaMes, haceDias, moneda, plural, vencimientoRelativo } from "@/lib/formato";
import {
  actualizar,
  obtenerDatos,
  reemplazar,
  reintentarCarga,
  restablecerDatos,
  useEstadoDatos,
  type Datos,
} from "@/lib/store";
import type { EstadoEmpresa } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { claseInput } from "@/components/formularios/campos";
import { DialogoDescartar } from "./dialogo-descartar";
import { MenuFila } from "./menu-fila";

const COLUMNAS = 12;

export function PaginaEmpresas() {
  const estado = useEstadoDatos();
  const { abrirPanel } = useInterfaz();
  const total = estado.estado === "listo" ? estado.datos.empresas.length : null;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Empresas</h1>
          <p className="mt-1 text-sm text-slate-600">
            {total === null
              ? estado.estado === "cargando"
                ? "Cargando empresas…"
                : "\u00a0"
              : `${plural(total, "empresa", "empresas")} en total`}
          </p>
        </div>
        <button
          type="button"
          className="boton-primario"
          disabled={estado.estado !== "listo"}
          onClick={() => abrirPanel({ tipo: "empresa" })}
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-4" aria-hidden>
            <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
          </svg>
          Agregar empresa
        </button>
      </header>

      {estado.estado === "cargando" && <Cargando />}
      {estado.estado === "error" && <ErrorCarga mensaje={estado.mensaje} />}
      {estado.estado === "listo" &&
        (estado.datos.empresas.length === 0 ? <Vacia /> : <Contenido datos={estado.datos} />)}
    </div>
  );
}

/* ---------- Contenido ---------- */

type Descarte = { ids: string[] } | null;

function Contenido({ datos }: { datos: Datos }) {
  const router = useRouter();
  const params = useSearchParams();
  const { avisar } = useInterfaz();
  const claveEstado = claveFiltroValida(params.get("estado"));
  const idParam = params.get("id");

  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);
  const [seleccion, setSeleccion] = useState<Set<string>>(() => new Set());
  const [expandida, setExpandida] = useState<string | null>(idParam);
  const [descarte, setDescarte] = useState<Descarte>(null);

  // Al llegar desde el buscador (?id=…), mostrar esa empresa aunque haya filtros.
  const [idPrevio, setIdPrevio] = useState(idParam);
  if (idParam !== idPrevio) {
    setIdPrevio(idParam);
    if (idParam) {
      setExpandida(idParam);
      setFiltros((f) => ({ ...FILTROS_VACIOS, orden: f.orden }));
    }
  }

  useEffect(() => {
    if (idParam) document.getElementById(`empresa-${idParam}`)?.scrollIntoView({ block: "center" });
  }, [idParam]);

  const filas = useMemo(() => filasEmpresas(datos), [datos]);
  const base = useMemo(() => filtrarFilas(filas, filtros), [filas, filtros]);
  const filtroEstado = FILTROS_ESTADO.find((f) => f.clave === claveEstado)!;
  const visibles = useMemo(
    () =>
      ordenarFilas(
        filtroEstado.estado ? base.filter((x) => x.empresa.estado === filtroEstado.estado) : base,
        filtros.orden,
      ),
    [base, filtroEstado, filtros.orden],
  );
  const conteos = useMemo(() => {
    const c = {} as Record<ClaveFiltroEstado, number>;
    for (const f of FILTROS_ESTADO) {
      c[f.clave] = f.estado ? base.filter((x) => x.empresa.estado === f.estado).length : base.length;
    }
    return c;
  }, [base]);

  const seleccionadas = visibles.filter((x) => seleccion.has(x.empresa.id));
  const idsSeleccionados = seleccionadas.map((x) => x.empresa.id);

  function irAEstado(clave: ClaveFiltroEstado) {
    setSeleccion(new Set());
    router.replace(clave === "todas" ? "/empresas" : `/empresas?estado=${clave}`, { scroll: false });
  }

  function limpiarTodo() {
    setFiltros((f) => ({ ...FILTROS_VACIOS, orden: f.orden }));
    irAEstado("todas");
  }

  function alternarSeleccion(id: string) {
    setSeleccion((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function alternarTodas() {
    setSeleccion(seleccionadas.length === visibles.length ? new Set() : new Set(visibles.map((x) => x.empresa.id)));
  }

  /* --- Acciones --- */

  function conDeshacer(mensaje: string, cambio: (d: Datos) => Datos) {
    const antes = obtenerDatos();
    actualizar(cambio);
    avisar(mensaje, antes ? () => reemplazar(antes) : undefined);
  }

  function crearTareasBuscar(ids: string[]) {
    const actual = obtenerDatos();
    if (!actual) return;
    const { creadas } = crearTareasBuscarContacto(actual, ids);
    const omitidas = ids.length - creadas;
    if (creadas === 0) {
      avisar(
        ids.length === 1
          ? "Esa empresa ya tiene una tarea «Buscar contacto» pendiente."
          : "Todas ya tenían una tarea «Buscar contacto» pendiente.",
      );
      return;
    }
    const nombre = datos.empresas.find((e) => e.id === ids[0])?.nombre ?? "";
    const mensaje =
      ids.length === 1
        ? `Tarea creada: buscar contacto en ${nombre}`
        : `${plural(creadas, "tarea «Buscar contacto» creada", "tareas «Buscar contacto» creadas")}` +
          (omitidas ? ` · ${omitidas} ya tenían una` : "");
    conDeshacer(mensaje, (d) => crearTareasBuscarContacto(d, ids).datos);
    setSeleccion(new Set());
  }

  function cambiarEstadoLote(nuevo: EstadoEmpresa) {
    if (nuevo === "Descartada") {
      setDescarte({ ids: idsSeleccionados });
      return;
    }
    const permitidas: string[] = [];
    const bloqueos = new Map<string, number>();
    for (const x of seleccionadas) {
      const b = bloqueoCambioEstado(datos, x.empresa, nuevo);
      if (b) bloqueos.set(b, (bloqueos.get(b) ?? 0) + 1);
      else permitidas.push(x.empresa.id);
    }
    const detalle = [...bloqueos].map(([motivo, n]) => `${n} ${motivo}`).join(", ");
    if (permitidas.length === 0) {
      avisar(`Ninguna empresa cambió a ${nuevo}: ${detalle}.`);
      return;
    }
    conDeshacer(
      `${plural(permitidas.length, "empresa pasó", "empresas pasaron")} a ${nuevo}` +
        (detalle ? ` · omitidas: ${detalle}` : ""),
      (d) => cambiarEstadoEmpresas(d, permitidas, nuevo),
    );
    setSeleccion(new Set());
  }

  function confirmarDescarte(motivo: string) {
    if (!descarte) return;
    const ids = descarte.ids;
    const nombre = datos.empresas.find((e) => e.id === ids[0])?.nombre ?? "";
    conDeshacer(
      ids.length === 1 ? `${nombre} descartada` : `${plural(ids.length, "empresa descartada", "empresas descartadas")}`,
      (d) => cambiarEstadoEmpresas(d, ids, "Descartada", motivo),
    );
    setDescarte(null);
    setSeleccion(new Set());
  }

  function restaurar(id: string) {
    const nombre = datos.empresas.find((e) => e.id === id)?.nombre ?? "";
    conDeshacer(`${nombre} restaurada`, (d) => restaurarEmpresa(d, id));
  }

  const descarteNombres = descarte
    ? descarte.ids.map((id) => datos.empresas.find((e) => e.id === id)?.nombre ?? id)
    : [];
  const descarteAbiertas = descarte
    ? datos.oportunidades.filter((o) => o.estado === "Abierta" && descarte.ids.includes(o.empresaId)).length
    : 0;

  return (
    <>
      {/* Filtros rápidos por estado */}
      <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
        {FILTROS_ESTADO.map((f) => {
          const activo = f.clave === claveEstado;
          return (
            <button
              key={f.clave}
              type="button"
              aria-pressed={activo}
              onClick={() => irAEstado(f.clave)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${
                activo
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {f.etiqueta}
              <span
                className={`rounded-full px-1.5 text-xs tabular-nums ${
                  activo ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {conteos[f.clave]}
              </span>
            </button>
          );
        })}
      </nav>

      <BarraFiltros datos={datos} filtros={filtros} onCambio={setFiltros} />

      {seleccionadas.length > 0 && (
        <BarraLote
          cantidad={seleccionadas.length}
          onCambiarEstado={cambiarEstadoLote}
          onTareas={() => crearTareasBuscar(idsSeleccionados)}
          onLimpiar={() => setSeleccion(new Set())}
        />
      )}

      {visibles.length === 0 ? (
        <SinResultados
          conFiltros={hayFiltros(filtros)}
          estado={filtroEstado.etiqueta}
          onLimpiar={limpiarTodo}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[1200px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Seleccionar todas las empresas visibles"
                    className="size-4 rounded border-slate-300 accent-indigo-600"
                    checked={seleccionadas.length === visibles.length}
                    ref={(el) => {
                      if (el) el.indeterminate = seleccionadas.length > 0 && seleccionadas.length < visibles.length;
                    }}
                    onChange={alternarTodas}
                  />
                </th>
                <th scope="col" className="px-3 py-2.5">Empresa</th>
                <th scope="col" className="px-3 py-2.5">Industria</th>
                <th scope="col" className="px-3 py-2.5">Tamaño</th>
                <th scope="col" className="px-3 py-2.5">País</th>
                <th scope="col" className="px-3 py-2.5">Fuente</th>
                <th scope="col" className="px-3 py-2.5">Estado</th>
                <th scope="col" className="px-3 py-2.5 text-right">Contactos</th>
                <th scope="col" className="px-3 py-2.5">Por qué encaja</th>
                <th scope="col" className="px-3 py-2.5">Última actividad</th>
                <th scope="col" className="px-3 py-2.5">Próximo paso</th>
                <th scope="col" className="w-10 px-3 py-2.5">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibles.map((x) => (
                <Fila
                  key={x.empresa.id}
                  fila={x}
                  datos={datos}
                  seleccionada={seleccion.has(x.empresa.id)}
                  destacada={x.empresa.id === idParam}
                  expandida={expandida === x.empresa.id}
                  onSeleccionar={() => alternarSeleccion(x.empresa.id)}
                  onExpandir={() => setExpandida((e) => (e === x.empresa.id ? null : x.empresa.id))}
                  onTareaBuscar={() => crearTareasBuscar([x.empresa.id])}
                  onDescartar={() => setDescarte({ ids: [x.empresa.id] })}
                  onRestaurar={() => restaurar(x.empresa.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {visibles.length > 0 && (
        <p className="text-xs text-slate-500">
          Mostrando {plural(visibles.length, "empresa", "empresas")}
          {visibles.length !== datos.empresas.length && ` de ${datos.empresas.length}`}.
        </p>
      )}

      {descarte && (
        <DialogoDescartar
          nombres={descarteNombres}
          oportunidadesAbiertas={descarteAbiertas}
          onConfirmar={confirmarDescarte}
          onCancelar={() => setDescarte(null)}
        />
      )}
    </>
  );
}

/* ---------- Barra de filtros ---------- */

function BarraFiltros({
  datos,
  filtros,
  onCambio,
}: {
  datos: Datos;
  filtros: Filtros;
  onCambio: (f: Filtros) => void;
}) {
  const industrias = valoresUnicos(datos.empresas, "industria");
  const paises = valoresUnicos(datos.empresas, "pais");
  const tamanos = valoresUnicos(datos.empresas, "tamano");
  const set = (k: keyof Filtros) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onCambio({ ...filtros, [k]: e.target.value });
  const claseSelect = `${claseInput} w-auto py-1.5`;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
      <div className="relative min-w-52 flex-1">
        <svg viewBox="0 0 20 20" fill="currentColor" className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden>
          <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z" clipRule="evenodd" />
        </svg>
        <input
          type="search"
          aria-label="Buscar por nombre"
          placeholder="Buscar por nombre…"
          className={`${claseInput} py-1.5 pl-8`}
          value={filtros.texto}
          onChange={set("texto")}
        />
      </div>
      <select aria-label="Industria" className={claseSelect} value={filtros.industria} onChange={set("industria")}>
        <option value="">Todas las industrias</option>
        {industrias.map((i) => (
          <option key={i}>{i}</option>
        ))}
      </select>
      <select aria-label="País" className={claseSelect} value={filtros.pais} onChange={set("pais")}>
        <option value="">Todos los países</option>
        {paises.map((p) => (
          <option key={p} value={p}>
            {nombrePais(p)}
          </option>
        ))}
      </select>
      <select aria-label="Tamaño" className={claseSelect} value={filtros.tamano} onChange={set("tamano")}>
        <option value="">Todos los tamaños</option>
        {tamanos.map((t) => (
          <option key={t} value={t}>
            {t} personas
          </option>
        ))}
      </select>
      <select aria-label="Fuente" className={claseSelect} value={filtros.fuente} onChange={set("fuente")}>
        <option value="">Todas las fuentes</option>
        {config.fuentes.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>
      {hayFiltros(filtros) && (
        <button type="button" className="boton-texto" onClick={() => onCambio({ ...FILTROS_VACIOS, orden: filtros.orden })}>
          Limpiar filtros
        </button>
      )}
      <label className="ml-auto flex items-center gap-2 text-sm text-slate-600">
        Ordenar por
        <select className={claseSelect} value={filtros.orden} onChange={set("orden")}>
          <option value="alta">Fecha de alta</option>
          <option value="actividad">Última actividad</option>
        </select>
      </label>
    </div>
  );
}

/* ---------- Acciones en lote ---------- */

function BarraLote({
  cantidad,
  onCambiarEstado,
  onTareas,
  onLimpiar,
}: {
  cantidad: number;
  onCambiarEstado: (e: EstadoEmpresa) => void;
  onTareas: () => void;
  onLimpiar: () => void;
}) {
  return (
    <div
      role="region"
      aria-label="Acciones en lote"
      className="sticky top-16 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5"
    >
      <p className="text-sm font-medium text-indigo-900">
        {plural(cantidad, "empresa seleccionada", "empresas seleccionadas")}
      </p>
      <select
        aria-label="Cambiar estado"
        className={`${claseInput} w-auto py-1.5`}
        value=""
        onChange={(e) => e.target.value && onCambiarEstado(e.target.value as EstadoEmpresa)}
      >
        <option value="">Cambiar estado…</option>
        {config.estadosEmpresa.map((s) => (
          <option key={s} value={s}>
            {s === "Descartada" ? "Descartada (con motivo)…" : s}
          </option>
        ))}
      </select>
      <button type="button" className="boton-secundario py-1.5" onClick={onTareas}>
        Crear tareas «Buscar contacto»
      </button>
      <button type="button" className="boton-texto ml-auto" onClick={onLimpiar}>
        Quitar selección
      </button>
    </div>
  );
}

/* ---------- Fila ---------- */

const ESTILO_ESTADO: Record<EstadoEmpresa, string> = {
  Identificada: "bg-slate-100 text-slate-700",
  "Con contacto": "bg-sky-50 text-sky-800",
  "En proceso": "bg-amber-50 text-amber-800",
  Cliente: "bg-emerald-50 text-emerald-800",
  Descartada: "bg-slate-100 text-slate-500 line-through decoration-slate-400",
};

function Fila({
  fila,
  datos,
  seleccionada,
  destacada,
  expandida,
  onSeleccionar,
  onExpandir,
  onTareaBuscar,
  onDescartar,
  onRestaurar,
}: {
  fila: FilaEmpresa;
  datos: Datos;
  seleccionada: boolean;
  destacada: boolean;
  expandida: boolean;
  onSeleccionar: () => void;
  onExpandir: () => void;
  onTareaBuscar: () => void;
  onDescartar: () => void;
  onRestaurar: () => void;
}) {
  const { abrirPanel } = useInterfaz();
  const { empresa: e, contactos, ultimaActividad, proximoPaso, tieneTareaBuscar } = fila;
  const descartada = e.estado === "Descartada";
  const dias = Math.max(0, diasEntre(ultimaActividad, HOY));
  const vencida = proximoPaso && proximoPaso.vencimiento < HOY;

  const opciones = [
    { etiqueta: "Agregar contacto", onClick: () => abrirPanel({ tipo: "contacto", empresaId: e.id }) },
    {
      etiqueta: "Crear tarea «Buscar contacto»",
      onClick: onTareaBuscar,
      deshabilitada: descartada
        ? "Restaura la empresa primero"
        : tieneTareaBuscar
          ? "Ya tiene una pendiente"
          : undefined,
    },
    {
      etiqueta: "Crear oportunidad",
      onClick: () => abrirPanel({ tipo: "oportunidad", empresaId: e.id }),
      deshabilitada: descartada
        ? "Restaura la empresa primero"
        : contactos === 0
          ? "Primero agrega un contacto"
          : undefined,
    },
    descartada
      ? { etiqueta: "Restaurar", onClick: onRestaurar }
      : { etiqueta: "Descartar…", onClick: onDescartar, peligro: true },
  ];

  return (
    <>
      <tr
        id={`empresa-${e.id}`}
        className={`scroll-mt-32 align-top ${
          destacada ? "bg-indigo-50/70" : seleccionada ? "bg-indigo-50/40" : "hover:bg-slate-50"
        } ${descartada ? "text-slate-500" : ""}`}
      >
        <td className="px-3 py-3">
          <input
            type="checkbox"
            aria-label={`Seleccionar ${e.nombre}`}
            className="size-4 rounded border-slate-300 accent-indigo-600"
            checked={seleccionada}
            onChange={onSeleccionar}
          />
        </td>
        <td className="max-w-56 px-3 py-3">
          <button
            type="button"
            aria-expanded={expandida}
            onClick={onExpandir}
            className="flex items-center gap-1 text-left font-medium text-slate-900 hover:text-indigo-700"
          >
            <svg
              viewBox="0 0 20 20"
              fill="currentColor"
              className={`size-3.5 shrink-0 text-slate-400 transition-transform ${expandida ? "rotate-90" : ""}`}
              aria-hidden
            >
              <path fillRule="evenodd" d="M7.2 14.8a.75.75 0 0 1 0-1.06L10.94 10 7.2 6.26a.75.75 0 1 1 1.06-1.06l4.27 4.27a.75.75 0 0 1 0 1.06L8.26 14.8a.75.75 0 0 1-1.06 0Z" clipRule="evenodd" />
            </svg>
            {e.nombre}
          </button>
          {e.sitioWeb && (
            <a
              href={urlSitio(e.sitioWeb)}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-[18px] block truncate text-xs text-slate-500 hover:text-indigo-700 hover:underline"
            >
              {e.sitioWeb}
            </a>
          )}
        </td>
        <td className="px-3 py-3 text-slate-700">{e.industria || <Vacio />}</td>
        <td className="whitespace-nowrap px-3 py-3 text-slate-700">{e.tamano || <Vacio />}</td>
        <td className="whitespace-nowrap px-3 py-3 text-slate-700">{e.pais ? nombrePais(e.pais) : <Vacio />}</td>
        <td className="px-3 py-3 text-slate-700">{e.fuente}</td>
        <td className="px-3 py-3">
          <span
            className={`inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium ${ESTILO_ESTADO[e.estado]}`}
            title={e.estado === "Identificada" ? "Sin contacto" : descartada && e.motivoDescarte ? `Motivo: ${e.motivoDescarte}` : undefined}
          >
            {e.estado}
          </span>
        </td>
        <td className="px-3 py-3 text-right tabular-nums">
          {contactos === 0 ? <span className="text-slate-400">0</span> : contactos}
        </td>
        <td className="max-w-64 px-3 py-3">
          {e.porQueEncaja ? (
            <p className="truncate text-slate-600" title={e.porQueEncaja}>
              {e.porQueEncaja}
            </p>
          ) : (
            <Vacio />
          )}
        </td>
        <td className="whitespace-nowrap px-3 py-3 text-slate-600" title={fechaDiaMes(ultimaActividad)}>
          {haceDias(dias).replace(/^./, (c) => c.toUpperCase())}
        </td>
        <td className="max-w-56 px-3 py-3">
          {proximoPaso ? (
            <>
              <p className="truncate text-slate-800" title={proximoPaso.titulo}>
                {proximoPaso.titulo}
              </p>
              <p className={`text-xs ${vencida ? "font-medium text-red-700" : "text-slate-500"}`}>
                {vencimientoRelativo(proximoPaso.vencimiento, HOY)}
              </p>
            </>
          ) : descartada || e.estado === "Cliente" ? (
            <Vacio />
          ) : (
            <span className="text-xs font-medium text-amber-700">Sin próximo paso</span>
          )}
        </td>
        <td className="px-3 py-2">
          <MenuFila etiqueta={`Acciones para ${e.nombre}`} opciones={opciones} />
        </td>
      </tr>
      {expandida && (
        <tr className={destacada ? "bg-indigo-50/70" : "bg-slate-50/60"}>
          <td />
          <td colSpan={COLUMNAS - 1} className="px-3 pb-4 pt-1">
            <Detalle fila={fila} datos={datos} />
          </td>
        </tr>
      )}
    </>
  );
}

function Vacio() {
  return <span className="text-slate-400">—</span>;
}

function Detalle({ fila, datos }: { fila: FilaEmpresa; datos: Datos }) {
  const { abrirPanel } = useInterfaz();
  const e = fila.empresa;
  const contactos = datos.contactos.filter((c) => c.empresaId === e.id);
  const oportunidades = datos.oportunidades
    .filter((o) => o.empresaId === e.id)
    .sort((a, b) => (a.fechaCreacion < b.fechaCreacion ? 1 : -1));

  return (
    <div className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-3">
      <div className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Por qué encaja</h3>
        <p className="text-slate-700">{e.porQueEncaja || "Sin anotar."}</p>
        {e.senalDeCompra && (
          <p className="inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-800">
            Señal: {e.senalDeCompra}
          </p>
        )}
        {e.estado === "Descartada" && e.motivoDescarte && (
          <p className="text-xs text-slate-600">
            <span className="font-medium">Motivo de descarte:</span> {e.motivoDescarte}
          </p>
        )}
        <p className="text-xs text-slate-500">
          Alta: {fechaDiaMes(e.fechaAlta)} · Responsable: {e.responsable || "—"}
        </p>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Contactos ({contactos.length})
          </h3>
          <button type="button" className="boton-texto text-xs" onClick={() => abrirPanel({ tipo: "contacto", empresaId: e.id })}>
            Agregar
          </button>
        </div>
        {contactos.length === 0 ? (
          <p className="text-slate-500">Aún no tienes a quién escribirle.</p>
        ) : (
          <ul className="space-y-2">
            {contactos.map((c) => (
              <li key={c.id}>
                <p className="font-medium text-slate-900">
                  {c.nombre}
                  {c.puesto && <span className="font-normal text-slate-500"> · {c.puesto}</span>}
                </p>
                <p className="text-xs text-slate-500">
                  {[c.correo, c.telefono, c.linkedin].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2 text-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Oportunidades ({oportunidades.length})
        </h3>
        {oportunidades.length === 0 ? (
          <p className="text-slate-500">Sin oportunidades.</p>
        ) : (
          <ul className="space-y-2">
            {oportunidades.map((o) => (
              <li key={o.id} className="flex items-baseline justify-between gap-2">
                <Link href={enlaceOportunidad(o.id)} className="truncate font-medium text-slate-900 hover:text-indigo-700 hover:underline">
                  {o.servicio}
                </Link>
                <span className="shrink-0 text-xs text-slate-500">
                  {o.etapa} · {moneda(o.valor)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ---------- Estados de la página ---------- */

function Vacia() {
  const { abrirPanel } = useInterfaz();
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <h2 className="text-base font-semibold text-slate-900">Aún no tienes empresas</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
        Aquí guardas cualquier empresa que podría necesitar tus servicios, aunque todavía no tengas a quién
        escribirle. Anota por qué encaja y, cuando encuentres un contacto, conviértela en oportunidad.
      </p>
      <button type="button" className="boton-primario mt-5" onClick={() => abrirPanel({ tipo: "empresa" })}>
        Agregar la primera empresa
      </button>
    </div>
  );
}

function SinResultados({
  conFiltros,
  estado,
  onLimpiar,
}: {
  conFiltros: boolean;
  estado: string;
  onLimpiar: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
      <p className="text-sm font-medium text-slate-900">
        {conFiltros
          ? "Ninguna empresa coincide con los filtros."
          : `No hay empresas en «${estado}».`}
      </p>
      <button type="button" className="boton-texto mt-2" onClick={onLimpiar}>
        {conFiltros ? "Limpiar filtros" : "Ver todas las empresas"}
      </button>
    </div>
  );
}

function Cargando() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando empresas">
      <div className="flex animate-pulse gap-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-8 w-28 rounded-full bg-slate-200" />
        ))}
      </div>
      <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 py-3">
            <div className="size-4 rounded bg-slate-200" />
            <div className="h-3 w-40 rounded bg-slate-200" />
            <div className="h-3 flex-1 rounded bg-slate-100" />
            <div className="h-3 w-24 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorCarga({ mensaje }: { mensaje: string }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6">
      <h2 className="text-base font-semibold text-red-900">No se pudieron cargar las empresas</h2>
      <p className="mt-1 text-sm text-red-800">{mensaje}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="boton-primario" onClick={reintentarCarga}>
          Reintentar
        </button>
        <button
          type="button"
          className="boton-secundario"
          onClick={() => {
            if (window.confirm("Se descartarán los cambios guardados en este navegador y se cargarán los datos originales. ¿Continuar?")) {
              restablecerDatos();
            }
          }}
        >
          Restablecer datos originales
        </button>
      </div>
    </div>
  );
}
