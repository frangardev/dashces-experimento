"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type DragEvent, type ReactNode } from "react";
import { HOY, config } from "@/lib/datos";
import { fechaCorta } from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import {
  clientes,
  filas,
  filtrar,
  filtrosDesdeURL,
  hayFiltros,
  indicadores,
  ordenar,
  porEtapa,
  responsables,
  vistaDesdeURL,
  type Alerta,
  type FilaProyecto,
  type FiltrosProyectos,
  type Indicadores,
  type VistaProyectos,
} from "@/lib/proyectos";
import { rutas } from "@/lib/rutas";
import { instantanea, moverEtapaProyecto, reintentar, restablecer, useCRM, type Datos } from "@/lib/store";
import type { EtapaProyecto } from "@/lib/tipos";
import { Boton, claseCampo } from "@/components/ui";
import { usePanel } from "@/components/panel/PanelProvider";
import { MenuFila, type AccionMenu } from "@/components/empresas/MenuFila";

export function PaginaProyectos() {
  const crm = useCRM();
  if (crm.estado === "cargando") return <CargandoProyectos />;
  if (crm.estado === "error") return <ErrorAlCargar mensaje={crm.mensaje} />;
  return <Contenido datos={crm.datos} />;
}

function Contenedor({ children }: { children: ReactNode }) {
  return <main className="w-full space-y-6 px-6 py-8">{children}</main>;
}

const MIME = "application/x-proyecto";

const fmtMes = new Intl.DateTimeFormat(config.locale, { month: "long", year: "numeric", timeZone: "UTC" });

/** "Auditoría · Tándem RH" con cliente "Tándem RH" → "Auditoría". El cliente ya se muestra aparte. */
function tituloProyecto(f: FilaProyecto) {
  const sufijo = f.cliente ? ` · ${f.cliente.nombre}` : "";
  const n = f.proyecto.nombre;
  return sufijo && n.endsWith(sufijo) && n.length > sufijo.length ? n.slice(0, -sufijo.length) : n;
}

function nombreCliente(f: FilaProyecto) {
  return f.cliente?.nombre ?? "Cliente sin nombre";
}

// ─── Contenido ────────────────────────────────────────────────────────────

function Contenido({ datos }: { datos: Datos }) {
  const { avisar } = usePanel();
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();

  const vista = vistaDesdeURL(params.get("vista"));
  const filtros = filtrosDesdeURL(params);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<EtapaProyecto | null>(null);

  function cambiarURL(cambios: Record<string, string | null>) {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(cambios)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    const q = p.toString();
    router.replace(q ? `${ruta}?${q}` : ruta, { scroll: false });
  }

  const limpiarFiltros = () => cambiarURL({ cliente: null, responsable: null, etapa: null });

  const todas = filas(datos, HOY);
  const filtradas = filtrar(todas, filtros);
  const filtrosActivos = hayFiltros(filtros);
  const ind = indicadores(filtradas, HOY);

  function mover(id: string, etapa: EtapaProyecto) {
    const f = todas.find((x) => x.proyecto.id === id);
    if (!f || f.proyecto.etapa === etapa) return;
    const antes = instantanea();
    moverEtapaProyecto(id, etapa);
    avisar(
      `${tituloProyecto(f)} · ${nombreCliente(f)} pasó a ${etapa}${etapa === "Entregado" ? " · avance 100%" : ""}`,
      antes,
    );
  }

  return (
    <Contenedor>
      <Encabezado indicadores={ind} filtrado={filtrosActivos} total={todas.length} />

      {todas.length === 0 ? (
        <SinProyectos />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
            <BarraFiltros
              filas={todas}
              filtros={filtros}
              onCambio={(k, v) => cambiarURL({ [k]: v || null })}
              onLimpiar={filtrosActivos ? limpiarFiltros : undefined}
            />
            <SelectorVista vista={vista} onCambio={(v) => cambiarURL({ vista: v === "tablero" ? null : v })} />
          </div>

          {filtradas.length === 0 ? (
            <SinResultados onLimpiar={limpiarFiltros} />
          ) : vista === "tablero" ? (
            <Tablero
              columnas={porEtapa(filtradas)}
              etapas={filtros.etapa ? [filtros.etapa] : config.etapasProyecto}
              arrastrando={arrastrando}
              sobre={sobre}
              setSobre={setSobre}
              onInicio={setArrastrando}
              onFin={() => {
                setArrastrando(null);
                setSobre(null);
              }}
              onMover={mover}
            />
          ) : (
            <Tabla lista={ordenar(filtradas)} onMover={mover} />
          )}
        </>
      )}
    </Contenedor>
  );
}

// ─── Encabezado e indicadores ─────────────────────────────────────────────

function Encabezado({ indicadores: i, filtrado, total }: { indicadores: Indicadores; filtrado: boolean; total: number }) {
  const pendientesMes = i.entregasMes - i.entregadosMes;
  return (
    <header className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Proyectos</h1>
        <p className="mt-1 text-sm text-zinc-600">
          El trabajo que sigue después de ganar una venta. Mueve cada proyecto de etapa conforme avanza.
        </p>
      </div>
      {total > 0 && (
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          <Dato
            etiqueta="Proyectos activos"
            valor={String(i.activos)}
            ayuda={
              i.conAlerta > 0
                ? `${plural(i.conAlerta, "entrega", "entregas")} vencida${i.conAlerta === 1 ? "" : "s"} o en menos de 7 días`
                : "Sin entregas en riesgo"
            }
            alerta={i.conAlerta > 0}
          />
          <Dato
            etiqueta="Entregas de este mes"
            valor={String(i.entregasMes)}
            ayuda={`${fmtMes.format(new Date(`${HOY}T00:00:00Z`))} · ${i.entregadosMes} ${
              i.entregadosMes === 1 ? "entregado" : "entregados"
            }, ${pendientesMes} ${pendientesMes === 1 ? "pendiente" : "pendientes"}`}
          />
          <Dato etiqueta="Valor en curso" valor={moneda(i.valorEnCurso)} ayuda="Suma de los proyectos no entregados" />
        </dl>
      )}
      {filtrado && <p className="text-xs text-zinc-500">Los indicadores reflejan los filtros aplicados.</p>}
    </header>
  );
}

function Dato({ etiqueta, valor, ayuda, alerta }: { etiqueta: string; valor: string; ayuda?: string; alerta?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">{etiqueta}</dt>
      <dd className="mt-0.5 text-xl font-semibold tabular-nums text-zinc-900">{valor}</dd>
      {ayuda && <dd className={`text-xs ${alerta ? "font-medium text-red-700" : "text-zinc-500"}`}>{ayuda}</dd>}
    </div>
  );
}

// ─── Filtros y vista ──────────────────────────────────────────────────────

function BarraFiltros({
  filas: lista,
  filtros,
  onCambio,
  onLimpiar,
}: {
  filas: FilaProyecto[];
  filtros: FiltrosProyectos;
  onCambio: (clave: keyof FiltrosProyectos, valor: string) => void;
  onLimpiar?: () => void;
}) {
  const claseSelect = `${claseCampo} w-auto! py-1.5`;
  return (
    <div className="flex flex-wrap items-center gap-2" role="search" aria-label="Filtrar proyectos">
      <select
        aria-label="Cliente"
        className={claseSelect}
        value={filtros.cliente}
        onChange={(e) => onCambio("cliente", e.target.value)}
      >
        <option value="">Todos los clientes</option>
        {clientes(lista).map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre}
          </option>
        ))}
      </select>
      <select
        aria-label="Responsable"
        className={claseSelect}
        value={filtros.responsable}
        onChange={(e) => onCambio("responsable", e.target.value)}
      >
        <option value="">Todos los responsables</option>
        {responsables(lista).map((r) => (
          <option key={r}>{r}</option>
        ))}
      </select>
      <select
        aria-label="Etapa"
        className={claseSelect}
        value={filtros.etapa}
        onChange={(e) => onCambio("etapa", e.target.value)}
      >
        <option value="">Todas las etapas</option>
        {config.etapasProyecto.map((e) => (
          <option key={e}>{e}</option>
        ))}
      </select>
      {onLimpiar && (
        <Boton variante="fantasma" tamano="sm" onClick={onLimpiar}>
          Quitar filtros
        </Boton>
      )}
    </div>
  );
}

function SelectorVista({ vista, onCambio }: { vista: VistaProyectos; onCambio: (v: VistaProyectos) => void }) {
  return (
    <div role="tablist" aria-label="Cómo ver los proyectos" className="flex gap-1 rounded-lg bg-zinc-100 p-1">
      {(
        [
          ["tablero", "Tablero"],
          ["tabla", "Tabla"],
        ] as const
      ).map(([v, etiqueta]) => (
        <button
          key={v}
          type="button"
          role="tab"
          aria-selected={vista === v}
          onClick={() => onCambio(v)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 ${
            vista === v ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          {etiqueta}
        </button>
      ))}
    </div>
  );
}

// ─── Piezas comunes ───────────────────────────────────────────────────────

function useAcciones() {
  const router = useRouter();
  return (f: FilaProyecto, onMover: (id: string, etapa: EtapaProyecto) => void): AccionMenu[] => {
    const p = f.proyecto;
    return [
      {
        etiqueta: "Abrir oportunidad de origen",
        onSelect: () => p.oportunidadId && router.push(rutas.oportunidad(p.oportunidadId)),
        deshabilitada: p.oportunidadId ? undefined : "Este proyecto no viene de una oportunidad",
      },
      ...config.etapasProyecto
        .filter((e) => e !== p.etapa)
        .map<AccionMenu>((e) => ({ etiqueta: `Mover a ${e}`, onSelect: () => onMover(p.id, e) })),
    ];
  };
}

function AvisoEntrega({ alerta }: { alerta: Alerta }) {
  if (!alerta) return null;
  const texto =
    alerta.tipo === "vencida"
      ? `Venció hace ${plural(alerta.dias, "día", "días")}`
      : alerta.dias === 0
        ? "Se entrega hoy"
        : alerta.dias === 1
          ? "Se entrega mañana"
          : `Se entrega en ${alerta.dias} días`;
  const clase =
    alerta.tipo === "vencida"
      ? "bg-red-50 text-red-700 ring-red-600/20"
      : "bg-amber-50 text-amber-800 ring-amber-600/20";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${clase}`}
    >
      <span aria-hidden="true">⚠</span> {texto}
    </span>
  );
}

function BarraAvance({ avance, nombre }: { avance: number; nombre: string }) {
  const v = Math.max(0, Math.min(100, Math.round(avance)));
  return (
    <div className="flex items-center gap-2">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={v}
        aria-label={`Avance de ${nombre}`}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200"
      >
        <div className={`h-full rounded-full ${v === 100 ? "bg-emerald-500" : "bg-indigo-500"}`} style={{ width: `${v}%` }} />
      </div>
      <span className="w-9 text-right text-xs tabular-nums text-zinc-600">{v}%</span>
    </div>
  );
}

// ─── Tablero ──────────────────────────────────────────────────────────────

function idArrastrado(e: DragEvent) {
  return e.dataTransfer.getData(MIME) || e.dataTransfer.getData("text/plain");
}

function Tablero({
  columnas,
  etapas,
  arrastrando,
  sobre,
  setSobre,
  onInicio,
  onFin,
  onMover,
}: {
  columnas: Record<EtapaProyecto, FilaProyecto[]>;
  etapas: EtapaProyecto[];
  arrastrando: string | null;
  sobre: EtapaProyecto | null;
  setSobre: (e: EtapaProyecto | null) => void;
  onInicio: (id: string) => void;
  onFin: () => void;
  onMover: (id: string, etapa: EtapaProyecto) => void;
}) {
  const etapaArrastrada = arrastrando
    ? config.etapasProyecto.find((e) => columnas[e].some((f) => f.proyecto.id === arrastrando))
    : undefined;

  return (
    <div className="-mx-6 overflow-x-auto px-6 pb-4">
      <div className="grid auto-cols-[minmax(16rem,1fr)] grid-flow-col gap-3">
        {etapas.map((etapa) => {
          const lista = columnas[etapa];
          const total = lista.reduce((s, f) => s + f.proyecto.valor, 0);
          const esDestino = Boolean(arrastrando) && etapa !== etapaArrastrada;
          const activo = sobre === etapa && esDestino;
          return (
            <section
              key={etapa}
              aria-label={`${etapa}: ${plural(lista.length, "proyecto")}, ${moneda(total)}`}
              onDragOver={(e) => {
                if (!esDestino) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (sobre !== etapa) setSobre(etapa);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null) && sobre === etapa) setSobre(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const id = idArrastrado(e);
                onFin();
                if (id && esDestino) onMover(id, etapa);
              }}
              className={`flex min-h-64 flex-col rounded-xl border p-2 transition-colors ${
                activo ? "border-indigo-400 bg-indigo-50" : "border-zinc-200 bg-zinc-50"
              }`}
            >
              <header className="px-1.5 pt-1 pb-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="text-sm font-semibold text-zinc-900">{etapa}</h2>
                  <span className="rounded-full bg-zinc-200/70 px-2 text-xs font-medium tabular-nums text-zinc-700">
                    {lista.length}
                  </span>
                </div>
                <p className="mt-0.5 text-sm tabular-nums text-zinc-600">{moneda(total)}</p>
              </header>
              <ul className="flex flex-1 flex-col gap-2">
                {lista.map((f) => (
                  <li key={f.proyecto.id}>
                    <TarjetaProyecto
                      fila={f}
                      arrastrandose={arrastrando === f.proyecto.id}
                      onInicio={onInicio}
                      onFin={onFin}
                      onMover={onMover}
                    />
                  </li>
                ))}
                {lista.length === 0 && (
                  <li
                    className={`flex flex-1 items-center justify-center rounded-lg border border-dashed px-3 py-8 text-center text-sm ${
                      activo ? "border-indigo-400 text-indigo-700" : "border-zinc-300 text-zinc-500"
                    }`}
                  >
                    {esDestino ? "Suelta aquí" : "Sin proyectos en esta etapa"}
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function TarjetaProyecto({
  fila,
  arrastrandose,
  onInicio,
  onFin,
  onMover,
}: {
  fila: FilaProyecto;
  arrastrandose: boolean;
  onInicio: (id: string) => void;
  onFin: () => void;
  onMover: (id: string, etapa: EtapaProyecto) => void;
}) {
  const acciones = useAcciones();
  const p = fila.proyecto;
  const titulo = tituloProyecto(fila);
  const cliente = nombreCliente(fila);
  const borde =
    fila.alerta?.tipo === "vencida"
      ? "border-l-4 border-zinc-200 border-l-red-400"
      : fila.alerta
        ? "border-l-4 border-zinc-200 border-l-amber-400"
        : "border-zinc-200";

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(MIME, p.id);
        e.dataTransfer.setData("text/plain", p.id);
        e.dataTransfer.effectAllowed = "move";
        setTimeout(() => onInicio(p.id), 0);
      }}
      onDragEnd={onFin}
      className={`cursor-grab rounded-lg border bg-white p-3 shadow-xs transition hover:border-indigo-300 hover:shadow-sm
        active:cursor-grabbing ${borde} ${arrastrandose ? "opacity-40" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-zinc-900" title={p.nombre}>
            {titulo}
          </h3>
          <p className="truncate text-xs text-zinc-600">{cliente}</p>
        </div>
        <div className="-mt-1 -mr-1.5 shrink-0">
          <MenuFila etiqueta={`Acciones de ${p.nombre}`} acciones={acciones(fila, onMover)} />
        </div>
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums text-zinc-900">{moneda(p.valor)}</span>
        <span className="text-xs text-zinc-500">Entrega {fechaCorta(p.fechaEntrega)}</span>
      </div>

      <div className="mt-2">
        <BarraAvance avance={p.avance} nombre={p.nombre} />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2 text-xs">
        <span className="text-zinc-500">
          Responsable: <span className="font-medium text-zinc-700">{p.responsable}</span>
        </span>
        <AvisoEntrega alerta={fila.alerta} />
      </div>

      {p.oportunidadId && (
        <Link
          href={rutas.oportunidad(p.oportunidadId)}
          draggable={false}
          className="mt-2 inline-block text-xs font-medium text-indigo-700 hover:underline"
        >
          Ver oportunidad de origen →
        </Link>
      )}
    </article>
  );
}

// ─── Tabla ────────────────────────────────────────────────────────────────

function Tabla({ lista, onMover }: { lista: FilaProyecto[]; onMover: (id: string, etapa: EtapaProyecto) => void }) {
  const acciones = useAcciones();
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-500">
          <tr>
            <th className="px-4 py-2.5">Proyecto</th>
            <th className="px-4 py-2.5">Cliente</th>
            <th className="px-4 py-2.5">Etapa</th>
            <th className="px-4 py-2.5 text-right">Valor</th>
            <th className="px-4 py-2.5">Entrega</th>
            <th className="w-40 px-4 py-2.5">Avance</th>
            <th className="px-4 py-2.5">Responsable</th>
            <th className="px-4 py-2.5">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {lista.map((f) => {
            const p = f.proyecto;
            return (
              <tr key={p.id} className="hover:bg-zinc-50">
                <td className="px-4 py-3 font-medium text-zinc-900">
                  {p.oportunidadId ? (
                    <Link href={rutas.oportunidad(p.oportunidadId)} className="hover:underline" title="Abrir oportunidad de origen">
                      {tituloProyecto(f)}
                    </Link>
                  ) : (
                    tituloProyecto(f)
                  )}
                </td>
                <td className="px-4 py-3 text-zinc-700">{nombreCliente(f)}</td>
                <td className="px-4 py-3">
                  <select
                    aria-label={`Etapa de ${p.nombre}`}
                    className={`${claseCampo} w-auto! py-1 text-xs`}
                    value={p.etapa}
                    onChange={(e) => onMover(p.id, e.target.value as EtapaProyecto)}
                  >
                    {config.etapasProyecto.map((e) => (
                      <option key={e}>{e}</option>
                    ))}
                  </select>
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-zinc-900">{moneda(p.valor)}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col items-start gap-1">
                    <span className="whitespace-nowrap text-zinc-700">{fechaCorta(p.fechaEntrega)}</span>
                    <AvisoEntrega alerta={f.alerta} />
                  </div>
                </td>
                <td className="px-4 py-3">
                  <BarraAvance avance={p.avance} nombre={p.nombre} />
                </td>
                <td className="px-4 py-3 text-zinc-700">{p.responsable}</td>
                <td className="px-2 py-3 text-right">
                  <MenuFila etiqueta={`Acciones de ${p.nombre}`} acciones={acciones(f, onMover)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ─── Estados ──────────────────────────────────────────────────────────────

function SinProyectos() {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 px-6 py-16 text-center">
      <h2 className="text-lg font-semibold text-zinc-900">Todavía no hay proyectos</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-zinc-600">
        Los proyectos aparecen aquí cuando ganas una oportunidad: al marcarla como ganada se crea su proyecto en
        Arranque.
      </p>
      <div className="mt-5 flex justify-center">
        <Link
          href={rutas.pipeline}
          className="inline-flex items-center rounded-md bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs hover:bg-indigo-700"
        >
          Ir al Pipeline
        </Link>
      </div>
    </div>
  );
}

function SinResultados({ onLimpiar }: { onLimpiar: () => void }) {
  return (
    <div className="rounded-lg border border-dashed border-zinc-300 px-6 py-12 text-center">
      <p className="font-medium text-zinc-900">Ningún proyecto coincide con estos filtros</p>
      <p className="mt-1 text-sm text-zinc-600">Prueba con otro cliente, responsable o etapa.</p>
      <Boton className="mt-4" onClick={onLimpiar}>
        Quitar todos los filtros
      </Boton>
    </div>
  );
}

export function CargandoProyectos() {
  return (
    <Contenedor>
      <div aria-busy="true" aria-live="polite" className="space-y-6">
        <span className="sr-only">Cargando proyectos…</span>
        <div className="space-y-3">
          <div className="h-7 w-36 animate-pulse rounded bg-zinc-200" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-zinc-100" />
          <div className="flex gap-10">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="h-10 w-32 animate-pulse rounded bg-zinc-100" />
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-9 w-40 animate-pulse rounded-md bg-zinc-100" />
          ))}
        </div>
        <div className="grid auto-cols-[minmax(16rem,1fr)] grid-flow-col gap-3 overflow-hidden">
          {config.etapasProyecto.map((e) => (
            <div key={e} className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2">
              <div className="h-10 animate-pulse rounded bg-zinc-100" />
              {Array.from({ length: 2 }, (_, i) => (
                <div key={i} className="h-36 animate-pulse rounded-lg bg-white ring-1 ring-zinc-200" />
              ))}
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
        <h1 className="text-lg font-semibold text-red-900">No pudimos cargar tus proyectos</h1>
        <p className="mt-1 text-sm text-red-800">{mensaje}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Boton variante="primario" onClick={reintentar}>
            Reintentar
          </Boton>
          <Boton
            onClick={() => {
              if (
                window.confirm(
                  "Se borrarán los cambios guardados en este navegador y se cargarán los datos originales. ¿Continuar?",
                )
              ) {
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
