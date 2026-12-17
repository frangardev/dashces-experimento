"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { config } from "@/lib/datos";
import { enlaceEmpresa, enlaceOportunidad } from "@/lib/consultas";
import { fechaDiaMes, moneda } from "@/lib/formato";
import {
  FILTROS_VACIOS,
  clientes,
  etapaValida,
  filas,
  filtrar,
  hayFiltros,
  indicadores,
  moverEtapaProyecto,
  ordenar,
  responsables,
  type Alerta,
  type FilaProyecto,
  type FiltrosProyectos,
} from "@/lib/proyectos";
import {
  actualizar,
  obtenerDatos,
  reemplazar,
  reintentarCarga,
  restablecerDatos,
  useEstadoDatos,
  type Datos,
} from "@/lib/store";
import type { EtapaProyecto } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { claseInput } from "@/components/formularios/campos";
import { MenuFila, type OpcionMenu } from "@/components/empresas/menu-fila";

type Vista = "tablero" | "tabla";

const COLOR_ETAPA: Record<EtapaProyecto, string> = {
  Arranque: "bg-sky-50 text-sky-800 ring-sky-200",
  "En curso": "bg-indigo-50 text-indigo-800 ring-indigo-200",
  Revisión: "bg-violet-50 text-violet-800 ring-violet-200",
  Entregado: "bg-emerald-50 text-emerald-800 ring-emerald-200",
};

export function PaginaProyectos() {
  const estado = useEstadoDatos();
  if (estado.estado === "listo") return <Contenido datos={estado.datos} />;
  return (
    <div className="space-y-5">
      <Encabezado subtitulo={estado.estado === "cargando" ? "Cargando proyectos…" : "\u00a0"} />
      {estado.estado === "cargando" ? <Cargando /> : <ErrorCarga mensaje={estado.mensaje} />}
    </div>
  );
}

function Encabezado({ subtitulo }: { subtitulo: string }) {
  return (
    <header>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Proyectos</h1>
      <p className="mt-1 text-sm text-slate-600">{subtitulo}</p>
    </header>
  );
}

/* ---------- Contenido ---------- */

function Contenido({ datos }: { datos: Datos }) {
  const router = useRouter();
  const params = useSearchParams();
  const { avisar } = useInterfaz();

  const vista: Vista = params.get("vista") === "tabla" ? "tabla" : "tablero";
  const filtros: FiltrosProyectos = {
    cliente: params.get("cliente") ?? "",
    responsable: params.get("responsable") ?? "",
    etapa: etapaValida(params.get("etapa")),
  };

  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<EtapaProyecto | null>(null);

  const todas = useMemo(() => filas(datos), [datos]);
  const visibles = ordenar(filtrar(todas, filtros));
  const ind = indicadores(visibles);
  const filtrado = hayFiltros(filtros);

  function irA(cambios: Partial<FiltrosProyectos & { vista: Vista }>) {
    const sig = { ...filtros, vista, ...cambios };
    const p = new URLSearchParams();
    if (sig.vista === "tabla") p.set("vista", "tabla");
    if (sig.cliente) p.set("cliente", sig.cliente);
    if (sig.responsable) p.set("responsable", sig.responsable);
    if (sig.etapa) p.set("etapa", sig.etapa);
    const qs = p.toString();
    router.replace(qs ? `/proyectos?${qs}` : "/proyectos", { scroll: false });
  }

  function mover(id: string, etapa: EtapaProyecto) {
    const x = todas.find((y) => y.proyecto.id === id);
    if (!x || x.proyecto.etapa === etapa) return;
    const antes = obtenerDatos();
    actualizar((d) => moverEtapaProyecto(d, id, etapa));
    avisar(
      `${x.proyecto.nombre} pasó a ${etapa}${etapa === "Entregado" ? " · avance 100%" : ""}`,
      antes ? () => reemplazar(antes) : undefined,
    );
  }

  if (todas.length === 0) {
    return (
      <div className="space-y-5">
        <Encabezado subtitulo="El trabajo que sigue después de ganar una venta." />
        <SinProyectos />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Proyectos</h1>
          <p className="mt-1 text-sm text-slate-600">
            El trabajo que sigue después de ganar una venta.
            {vista === "tablero" && " Arrastra una tarjeta para cambiar su etapa."}
          </p>
        </div>
        <nav aria-label="Vista" className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
          {(
            [
              ["tablero", "Tablero"],
              ["tabla", "Tabla"],
            ] as const
          ).map(([v, etiqueta]) => (
            <button
              key={v}
              type="button"
              aria-pressed={vista === v}
              onClick={() => irA({ vista: v })}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                vista === v ? "bg-indigo-600 text-white" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {etiqueta}
            </button>
          ))}
        </nav>
      </header>

      <dl className="grid gap-3 sm:grid-cols-3">
        <Indicador
          etiqueta="Proyectos activos"
          valor={String(ind.activos)}
          nota={
            ind.conAlerta > 0
              ? `${ind.conAlerta} con entrega vencida o en menos de 7 días`
              : "Ninguno con entrega en riesgo"
          }
          alerta={ind.conAlerta > 0}
        />
        <Indicador
          etiqueta="Entregas de este mes"
          valor={String(ind.entregasMes)}
          nota={
            ind.entregasMes === 0
              ? "Ninguna entrega programada"
              : `${ind.entregadosMes} entregados · ${ind.entregasMes - ind.entregadosMes} pendientes`
          }
        />
        <Indicador
          etiqueta="Valor en curso"
          valor={moneda(ind.valorEnCurso)}
          nota={filtrado ? "Con los filtros aplicados" : "Suma de proyectos sin entregar"}
        />
      </dl>

      <BarraFiltros todas={todas} filtros={filtros} onCambio={(f) => irA(f)} />

      {visibles.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          Ningún proyecto coincide con los filtros.
          <button type="button" className="boton-texto" onClick={() => irA(FILTROS_VACIOS)}>
            Limpiar filtros
          </button>
        </div>
      )}

      {vista === "tablero" ? (
        <Tablero
          filas={visibles}
          etapas={filtros.etapa ? [filtros.etapa] : config.etapasProyecto}
          arrastrando={arrastrando}
          sobre={sobre}
          onArrastrar={setArrastrando}
          onSobre={setSobre}
          onMover={mover}
        />
      ) : (
        visibles.length > 0 && <Tabla filas={visibles} onMover={mover} />
      )}
    </div>
  );
}

function Indicador({
  etiqueta,
  valor,
  nota,
  alerta = false,
}: {
  etiqueta: string;
  valor: string;
  nota: string;
  alerta?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{etiqueta}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{valor}</dd>
      <dd className={`mt-0.5 text-xs ${alerta ? "font-medium text-red-700" : "text-slate-500"}`}>{nota}</dd>
    </div>
  );
}

/* ---------- Filtros ---------- */

function BarraFiltros({
  todas,
  filtros,
  onCambio,
}: {
  todas: FilaProyecto[];
  filtros: FiltrosProyectos;
  onCambio: (f: Partial<FiltrosProyectos>) => void;
}) {
  const claseSelect = `${claseInput} w-auto py-1.5`;
  const listaClientes = clientes(todas);
  const listaResponsables = responsables(todas);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
      <select
        aria-label="Cliente"
        className={claseSelect}
        value={filtros.cliente}
        onChange={(e) => onCambio({ cliente: e.target.value })}
      >
        <option value="">Todos los clientes</option>
        {listaClientes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre}
          </option>
        ))}
      </select>
      <select
        aria-label="Responsable"
        className={claseSelect}
        value={filtros.responsable}
        onChange={(e) => onCambio({ responsable: e.target.value })}
      >
        <option value="">Todos los responsables</option>
        {listaResponsables.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </select>
      <select
        aria-label="Etapa"
        className={claseSelect}
        value={filtros.etapa}
        onChange={(e) => onCambio({ etapa: e.target.value as EtapaProyecto | "" })}
      >
        <option value="">Todas las etapas</option>
        {config.etapasProyecto.map((e) => (
          <option key={e}>{e}</option>
        ))}
      </select>
      {hayFiltros(filtros) && (
        <button type="button" className="boton-texto" onClick={() => onCambio(FILTROS_VACIOS)}>
          Limpiar filtros
        </button>
      )}
    </div>
  );
}

/* ---------- Piezas compartidas ---------- */

function opcionesProyecto(x: FilaProyecto, onMover: (id: string, e: EtapaProyecto) => void): OpcionMenu[] {
  const p = x.proyecto;
  return config.etapasProyecto
    .filter((e) => e !== p.etapa)
    .map((e) => ({ etiqueta: `Mover a ${e}`, onClick: () => onMover(p.id, e) }));
}

function AlertaEntrega({ alerta }: { alerta: Alerta }) {
  if (!alerta) return null;
  const vencida = alerta.tipo === "vencida";
  const texto = vencida
    ? alerta.dias === 1
      ? "Venció ayer"
      : `Venció hace ${alerta.dias} días`
    : alerta.dias === 0
      ? "Vence hoy"
      : alerta.dias === 1
        ? "Vence mañana"
        : `Vence en ${alerta.dias} días`;
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium ${
        vencida ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
      }`}
    >
      <svg viewBox="0 0 20 20" fill="currentColor" className="size-3" aria-hidden>
        <path
          fillRule="evenodd"
          d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
          clipRule="evenodd"
        />
      </svg>
      {texto}
    </span>
  );
}

function BarraAvance({ avance }: { avance: number }) {
  const v = Math.max(0, Math.min(100, avance));
  return (
    <div className="flex items-center gap-2">
      <div
        role="progressbar"
        aria-label="Avance"
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200"
      >
        <div className={`h-full rounded-full ${v === 100 ? "bg-emerald-500" : "bg-indigo-500"}`} style={{ width: `${v}%` }} />
      </div>
      <span className="w-9 text-right text-xs font-medium tabular-nums text-slate-700">{v}%</span>
    </div>
  );
}

function EnlaceOrigen({ x, compacto = false }: { x: FilaProyecto; compacto?: boolean }) {
  const id = x.proyecto.oportunidadId;
  if (!id || !x.oportunidad) {
    return (
      <span className="text-xs text-slate-400" title="Este proyecto no tiene una oportunidad de origen registrada">
        Sin oportunidad
      </span>
    );
  }
  return (
    <Link
      href={enlaceOportunidad(id)}
      draggable={false}
      className="relative z-10 rounded text-xs font-medium text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600"
    >
      {compacto ? "Ver oportunidad" : "Abrir oportunidad de origen"}
    </Link>
  );
}

/* ---------- Tablero ---------- */

function Tablero({
  filas,
  etapas,
  arrastrando,
  sobre,
  onArrastrar,
  onSobre,
  onMover,
}: {
  filas: FilaProyecto[];
  etapas: EtapaProyecto[];
  arrastrando: string | null;
  sobre: EtapaProyecto | null;
  onArrastrar: (id: string | null) => void;
  onSobre: (e: EtapaProyecto | null) => void;
  onMover: (id: string, e: EtapaProyecto) => void;
}) {
  const etapaOrigen = filas.find((x) => x.proyecto.id === arrastrando)?.proyecto.etapa;
  const terminar = () => {
    onArrastrar(null);
    onSobre(null);
  };

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 md:-mx-8 md:px-8">
      <div className="grid min-w-max auto-cols-[18rem] grid-flow-col gap-3 xl:min-w-0 xl:auto-cols-fr">
        {etapas.map((etapa) => {
          const lista = filas.filter((x) => x.proyecto.etapa === etapa);
          const valor = lista.reduce((s, x) => s + x.proyecto.valor, 0);
          const esDestino = arrastrando !== null && etapa !== etapaOrigen;
          const activa = esDestino && sobre === etapa;
          return (
            <section
              key={etapa}
              aria-labelledby={`titulo-${etapa}`}
              onDragOver={(e) => {
                if (!esDestino) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (sobre !== etapa) onSobre(etapa);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null) && sobre === etapa) onSobre(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || arrastrando;
                terminar();
                if (id && esDestino) onMover(id, etapa);
              }}
              className={`flex flex-col rounded-xl border transition-colors ${
                activa ? "border-indigo-400 bg-indigo-50" : "border-slate-200 bg-slate-100/70"
              }`}
            >
              <header className="border-b border-slate-200/80 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 id={`titulo-${etapa}`} className="text-sm font-semibold text-slate-900">
                    {etapa}
                  </h2>
                  <span className="rounded-full bg-white px-2 text-xs font-medium tabular-nums text-slate-600 ring-1 ring-slate-200">
                    {lista.length}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-medium tabular-nums text-slate-700">{moneda(valor)}</p>
              </header>
              <ul className="flex min-h-40 flex-1 flex-col gap-2 p-2">
                {lista.length === 0 ? (
                  <li
                    className={`flex flex-1 items-center justify-center rounded-lg border-2 border-dashed px-3 py-6 text-center text-xs ${
                      activa ? "border-indigo-300 text-indigo-700" : "border-slate-200 text-slate-400"
                    }`}
                  >
                    {esDestino ? "Suelta aquí" : "Sin proyectos en esta etapa"}
                  </li>
                ) : (
                  lista.map((x) => (
                    <Tarjeta
                      key={x.proyecto.id}
                      x={x}
                      arrastrada={arrastrando === x.proyecto.id}
                      onArrastrar={onArrastrar}
                      onFinArrastre={terminar}
                      onMover={onMover}
                    />
                  ))
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Tarjeta({
  x,
  arrastrada,
  onArrastrar,
  onFinArrastre,
  onMover,
}: {
  x: FilaProyecto;
  arrastrada: boolean;
  onArrastrar: (id: string) => void;
  onFinArrastre: () => void;
  onMover: (id: string, e: EtapaProyecto) => void;
}) {
  const p = x.proyecto;
  const cliente = x.empresa?.nombre ?? "Cliente sin nombre";
  const borde =
    x.alerta?.tipo === "vencida" ? "border-red-300" : x.alerta?.tipo === "proxima" ? "border-amber-300" : "border-slate-200";

  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", p.id);
        e.dataTransfer.effectAllowed = "move";
        onArrastrar(p.id);
      }}
      onDragEnd={onFinArrastre}
      className={`cursor-grab rounded-lg border bg-white p-3 shadow-xs transition hover:shadow-sm active:cursor-grabbing ${borde} ${
        arrastrada ? "opacity-40" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium leading-snug text-slate-900">{p.nombre}</p>
          {x.empresa ? (
            <Link
              href={enlaceEmpresa(x.empresa.id)}
              draggable={false}
              className="text-sm text-slate-600 hover:text-indigo-700 hover:underline"
            >
              {cliente}
            </Link>
          ) : (
            <p className="text-sm text-slate-600">{cliente}</p>
          )}
        </div>
        <div className="-mr-1.5 -mt-1 shrink-0">
          <MenuFila etiqueta={`Acciones para ${p.nombre}`} opciones={opcionesProyecto(x, onMover)} />
        </div>
      </div>

      <p className="mt-2 flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold tabular-nums text-slate-900">{moneda(p.valor)}</span>
        <span className="text-xs text-slate-500" title="Fecha de entrega">
          Entrega {fechaDiaMes(p.fechaEntrega)}
        </span>
      </p>

      <div className="mt-2">
        <BarraAvance avance={p.avance} />
      </div>

      {x.alerta && (
        <div className="mt-2">
          <AlertaEntrega alerta={x.alerta} />
        </div>
      )}

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs">
        <span className="truncate text-slate-600" title="Responsable">
          {p.responsable || "Sin responsable"}
        </span>
        <EnlaceOrigen x={x} compacto />
      </div>
    </li>
  );
}

/* ---------- Tabla ---------- */

function Tabla({ filas, onMover }: { filas: FilaProyecto[]; onMover: (id: string, e: EtapaProyecto) => void }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[960px] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-2.5">Proyecto</th>
            <th scope="col" className="px-4 py-2.5">Cliente</th>
            <th scope="col" className="px-4 py-2.5">Etapa</th>
            <th scope="col" className="px-4 py-2.5 text-right">Valor</th>
            <th scope="col" className="px-4 py-2.5">Entrega</th>
            <th scope="col" className="w-40 px-4 py-2.5">Avance</th>
            <th scope="col" className="px-4 py-2.5">Responsable</th>
            <th scope="col" className="px-4 py-2.5">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {filas.map((x) => {
            const p = x.proyecto;
            return (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5">
                  <p className="font-medium text-slate-900">{p.nombre}</p>
                  <EnlaceOrigen x={x} />
                </td>
                <td className="px-4 py-2.5">
                  {x.empresa ? (
                    <Link href={enlaceEmpresa(x.empresa.id)} className="text-slate-700 hover:text-indigo-700 hover:underline">
                      {x.empresa.nombre}
                    </Link>
                  ) : (
                    <span className="text-slate-500">Cliente sin nombre</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <label className="sr-only" htmlFor={`etapa-${p.id}`}>
                    Etapa de {p.nombre}
                  </label>
                  <select
                    id={`etapa-${p.id}`}
                    value={p.etapa}
                    onChange={(e) => onMover(p.id, e.target.value as EtapaProyecto)}
                    className={`rounded-md border-0 py-1 pl-2 pr-7 text-xs font-medium ring-1 ring-inset focus:ring-2 focus:ring-indigo-500 ${COLOR_ETAPA[p.etapa]}`}
                  >
                    {config.etapasProyecto.map((e) => (
                      <option key={e}>{e}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-2.5 text-right font-medium tabular-nums text-slate-900">{moneda(p.valor)}</td>
                <td className="px-4 py-2.5">
                  <p className="whitespace-nowrap text-slate-700">{fechaDiaMes(p.fechaEntrega)}</p>
                  {x.alerta && (
                    <div className="mt-0.5">
                      <AlertaEntrega alerta={x.alerta} />
                    </div>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <BarraAvance avance={p.avance} />
                </td>
                <td className="px-4 py-2.5 text-slate-700">{p.responsable || "—"}</td>
                <td className="px-2 py-2.5 text-right">
                  <MenuFila etiqueta={`Acciones para ${p.nombre}`} opciones={opcionesProyecto(x, onMover)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Estados de la página ---------- */

function SinProyectos() {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <h2 className="text-base font-semibold text-slate-900">Aún no hay proyectos</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
        Los proyectos aparecen aquí cuando ganas una oportunidad: al marcarla como Ganada en el Pipeline se crea su
        proyecto en Arranque, con el valor final y la fecha de entrega.
      </p>
      <div className="mt-5 flex justify-center">
        <Link href="/pipeline" className="boton-primario">
          Ir al Pipeline
        </Link>
      </div>
    </div>
  );
}

function Cargando() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando proyectos">
      <div className="grid animate-pulse gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
      <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="flex animate-pulse gap-3 overflow-hidden">
        {config.etapasProyecto.map((e, i) => (
          <div key={e} className="w-72 shrink-0 space-y-2 rounded-xl border border-slate-200 bg-slate-100/70 p-2">
            <div className="h-10 rounded bg-slate-200" />
            {Array.from({ length: 2 - (i % 2) }, (_, j) => (
              <div key={j} className="h-36 rounded-lg bg-white" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorCarga({ mensaje }: { mensaje: string }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6">
      <h2 className="text-base font-semibold text-red-900">No se pudieron cargar los proyectos</h2>
      <p className="mt-1 text-sm text-red-800">{mensaje}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="boton-primario" onClick={reintentarCarga}>
          Reintentar
        </button>
        <button
          type="button"
          className="boton-secundario"
          onClick={() => {
            if (
              window.confirm(
                "Se descartarán los cambios guardados en este navegador y se cargarán los datos originales. ¿Continuar?",
              )
            ) {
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
