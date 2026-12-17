"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { HOY, config } from "@/lib/datos";
import { enlaceEmpresa, enlaceOportunidad } from "@/lib/consultas";
import { fechaDiaMes, moneda, plural, vencimientoRelativo } from "@/lib/formato";
import {
  FILTROS_VACIOS,
  RANGOS_VALOR,
  filtrar,
  filtrosDesdeUrl,
  hayFiltros,
  marcarGanada,
  marcarPerdida,
  moverEtapa,
  ordenarColumna,
  responsables,
  tarjetas,
  totales,
  vistaValida,
  type DatosProyecto,
  type FiltrosPipeline,
  type TarjetaOportunidad,
  type Vista,
} from "@/lib/pipeline";
import {
  actualizar,
  obtenerDatos,
  reemplazar,
  reintentarCarga,
  restablecerDatos,
  useEstadoDatos,
  type Datos,
} from "@/lib/store";
import type { EtapaAbierta, MotivoPerdida } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { claseInput } from "@/components/formularios/campos";
import { MenuFila, type OpcionMenu } from "@/components/empresas/menu-fila";
import { DialogoGanada, DialogoPerdida, type ResumenCierre } from "./dialogos-cierre";

const ICONO_MAS =
  "M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z";

export function PaginaPipeline() {
  const estado = useEstadoDatos();
  const { abrirPanel } = useInterfaz();

  if (estado.estado === "listo") return <Contenido datos={estado.datos} />;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Pipeline</h1>
          <p className="mt-1 text-sm text-slate-600">
            {estado.estado === "cargando" ? "Cargando oportunidades…" : "\u00a0"}
          </p>
        </div>
        <button type="button" className="boton-primario" disabled onClick={() => abrirPanel({ tipo: "oportunidad" })}>
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-4" aria-hidden>
            <path d={ICONO_MAS} />
          </svg>
          Nueva oportunidad
        </button>
      </header>
      {estado.estado === "cargando" ? <Cargando /> : <ErrorCarga mensaje={estado.mensaje} />}
    </div>
  );
}

/* ---------- Contenido ---------- */

type Cierre = { tipo: "ganada" | "perdida"; op: ResumenCierre } | null;
type Destino = EtapaAbierta | "ganada" | "perdida";

function Contenido({ datos }: { datos: Datos }) {
  const router = useRouter();
  const params = useSearchParams();
  const { abrirPanel, avisar } = useInterfaz();

  const vista = vistaValida(params.get("estado"));
  const etapaDestacada = config.etapas.find((e) => e === params.get("etapa")) ?? null;

  const [filtros, setFiltros] = useState<FiltrosPipeline>(() => filtrosDesdeUrl(params));
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<Destino | null>(null);
  const [cierre, setCierre] = useState<Cierre>(null);

  // Si la URL cambia (p. ej. un enlace desde Métricas), reaplicar sus filtros.
  const clave = params.toString();
  const [clavePrevia, setClavePrevia] = useState(clave);
  if (clave !== clavePrevia) {
    setClavePrevia(clave);
    setFiltros(filtrosDesdeUrl(params));
  }

  useEffect(() => {
    if (etapaDestacada) {
      document.getElementById(`columna-${etapaDestacada}`)?.scrollIntoView({ inline: "center", block: "nearest" });
    }
  }, [etapaDestacada]);

  const todas = useMemo(() => tarjetas(datos), [datos]);
  const porEstado = useMemo(
    () => ({
      abiertas: todas.filter((t) => t.oportunidad.estado === "Abierta"),
      ganada: todas.filter((t) => t.oportunidad.estado === "Ganada"),
      perdida: todas.filter((t) => t.oportunidad.estado === "Perdida"),
    }),
    [todas],
  );
  const abiertas = useMemo(() => filtrar(porEstado.abiertas, filtros, "abiertas"), [porEstado, filtros]);
  const cerradas = useMemo(
    () => (vista === "abiertas" ? [] : filtrar(porEstado[vista], filtros, vista)),
    [porEstado, filtros, vista],
  );
  const t = totales(abiertas);
  const filtrado = hayFiltros({ ...filtros, motivo: "" });

  function irAVista(v: Vista) {
    const p = new URLSearchParams();
    if (v !== "abiertas") p.set("estado", v);
    if (filtros.fuente) p.set("fuente", filtros.fuente);
    if (filtros.servicio) p.set("servicio", filtros.servicio);
    if (v === "perdida" && filtros.motivo) p.set("motivo", filtros.motivo);
    const qs = p.toString();
    router.replace(qs ? `/pipeline?${qs}` : "/pipeline", { scroll: false });
  }

  /* --- Acciones --- */

  function conDeshacer(mensaje: string, cambio: (d: Datos) => Datos) {
    const antes = obtenerDatos();
    actualizar(cambio);
    avisar(mensaje, antes ? () => reemplazar(antes) : undefined);
  }

  function resumen(id: string): ResumenCierre | null {
    const x = todas.find((y) => y.oportunidad.id === id);
    if (!x) return null;
    return {
      id,
      empresa: x.empresa?.nombre ?? "Empresa",
      servicio: x.oportunidad.servicio,
      valor: x.oportunidad.valor,
      tareasPendientes: x.tareasPendientes,
    };
  }

  function mover(id: string, etapa: EtapaAbierta) {
    const x = todas.find((y) => y.oportunidad.id === id);
    if (!x || x.oportunidad.etapa === etapa) return;
    conDeshacer(
      `${x.empresa?.nombre ?? "Oportunidad"} pasó a ${etapa} · ${config.probabilidadPorEtapa[etapa]}%`,
      (d) => moverEtapa(d, id, etapa),
    );
  }

  function soltarEn(destino: Destino, id: string) {
    setArrastrando(null);
    setSobre(null);
    if (destino === "ganada" || destino === "perdida") {
      const op = resumen(id);
      if (op) setCierre({ tipo: destino, op });
    } else {
      mover(id, destino);
    }
  }

  function confirmarPerdida(motivo: MotivoPerdida, cancelar: boolean) {
    if (!cierre) return;
    const { op } = cierre;
    conDeshacer(`${op.empresa} marcada como perdida · ${motivo}`, (d) =>
      marcarPerdida(d, op.id, motivo, { cancelarTareas: cancelar }),
    );
    setCierre(null);
  }

  function confirmarGanada(valor: number, proyecto: DatosProyecto | null, cancelar: boolean) {
    if (!cierre) return;
    const { op } = cierre;
    conDeshacer(
      `¡Ganada! ${op.empresa} · ${moneda(valor)}${proyecto ? " · proyecto creado en Arranque" : ""}`,
      (d) => marcarGanada(d, op.id, valor, { proyecto, cancelarTareas: cancelar }).datos,
    );
    setCierre(null);
  }

  const acciones: AccionesTarjeta = {
    mover,
    cerrar: (tipo, id) => {
      const op = resumen(id);
      if (op) setCierre({ tipo, op });
    },
    agendar: (x) =>
      abrirPanel({
        tipo: "tarea",
        oportunidadId: x.oportunidad.id,
        empresaId: x.oportunidad.empresaId,
        titulo: "Agendar próximo paso",
      }),
  };

  const sinNada = porEstado.abiertas.length === 0;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Pipeline</h1>
          <p className="mt-1 text-sm text-slate-600">
            Arrastra una tarjeta para cambiar su etapa; suéltala en Ganada o Perdida para cerrarla.
          </p>
        </div>
        <button type="button" className="boton-primario" onClick={() => abrirPanel({ tipo: "oportunidad" })}>
          <svg viewBox="0 0 20 20" fill="currentColor" className="size-4" aria-hidden>
            <path d={ICONO_MAS} />
          </svg>
          Nueva oportunidad
        </button>
      </header>

      <dl className="grid gap-3 sm:grid-cols-3">
        <Indicador etiqueta="Valor abierto" valor={moneda(t.valor)} nota={filtrado ? "Con los filtros aplicados" : "Suma de oportunidades abiertas"} />
        <Indicador
          etiqueta="Valor ponderado"
          valor={moneda(Math.round(t.ponderado))}
          nota="Valor × probabilidad de cada etapa"
        />
        <Indicador
          etiqueta="Oportunidades abiertas"
          valor={String(t.cantidad)}
          nota={
            filtrado && t.cantidad !== porEstado.abiertas.length
              ? `de ${porEstado.abiertas.length} en total`
              : `${abiertas.filter((x) => x.estancada).length} estancadas · ${abiertas.filter((x) => !x.proximoPaso).length} sin próximo paso`
          }
        />
      </dl>

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Qué oportunidades ver" className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
          {(
            [
              ["abiertas", "Abiertas", porEstado.abiertas.length],
              ["ganada", "Ganadas", porEstado.ganada.length],
              ["perdida", "Perdidas", porEstado.perdida.length],
            ] as const
          ).map(([v, etiqueta, n]) => (
            <button
              key={v}
              type="button"
              aria-pressed={vista === v}
              onClick={() => irAVista(v)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${
                vista === v ? "bg-indigo-600 text-white" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {etiqueta}
              <span className={`rounded-full px-1.5 text-xs tabular-nums ${vista === v ? "bg-white/20" : "bg-slate-100 text-slate-600"}`}>
                {n}
              </span>
            </button>
          ))}
        </nav>
      </div>

      <BarraFiltros datos={datos} vista={vista} filtros={filtros} onCambio={setFiltros} />

      {vista === "abiertas" ? (
        sinNada ? (
          <PipelineVacio />
        ) : (
          <>
            {abiertas.length === 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
                Ninguna oportunidad abierta coincide con los filtros.
                <button type="button" className="boton-texto" onClick={() => setFiltros(FILTROS_VACIOS)}>
                  Limpiar filtros
                </button>
              </div>
            )}
            <Tablero
              tarjetas={abiertas}
              destacada={etapaDestacada}
              arrastrando={arrastrando}
              sobre={sobre}
              onArrastrar={setArrastrando}
              onSobre={setSobre}
              onSoltar={soltarEn}
              acciones={acciones}
            />
          </>
        )
      ) : (
        <ListaCerradas
          vista={vista}
          tarjetas={cerradas}
          total={porEstado[vista].length}
          onLimpiar={() => setFiltros(FILTROS_VACIOS)}
        />
      )}

      {arrastrando && <ZonasCierre sobre={sobre} onSobre={setSobre} onSoltar={soltarEn} />}

      {cierre?.tipo === "perdida" && (
        <DialogoPerdida op={cierre.op} onConfirmar={confirmarPerdida} onCancelar={() => setCierre(null)} />
      )}
      {cierre?.tipo === "ganada" && (
        <DialogoGanada op={cierre.op} onConfirmar={confirmarGanada} onCancelar={() => setCierre(null)} />
      )}
    </div>
  );
}

function Indicador({ etiqueta, valor, nota }: { etiqueta: string; valor: string; nota: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{etiqueta}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">{valor}</dd>
      <dd className="mt-0.5 text-xs text-slate-500">{nota}</dd>
    </div>
  );
}

/* ---------- Filtros ---------- */

function BarraFiltros({
  datos,
  vista,
  filtros,
  onCambio,
}: {
  datos: Datos;
  vista: Vista;
  filtros: FiltrosPipeline;
  onCambio: (f: FiltrosPipeline) => void;
}) {
  const set = (k: keyof FiltrosPipeline) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onCambio({ ...filtros, [k]: e.target.value });
  const claseSelect = `${claseInput} w-auto py-1.5`;
  const listaResponsables = responsables(datos);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
      <div className="relative min-w-52 flex-1">
        <svg viewBox="0 0 20 20" fill="currentColor" className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden>
          <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.45 4.39l3.08 3.08a.75.75 0 1 1-1.06 1.06l-3.08-3.08A7 7 0 0 1 2 9Z" clipRule="evenodd" />
        </svg>
        <input
          type="search"
          aria-label="Buscar oportunidades"
          placeholder="Buscar empresa, contacto u oportunidad…"
          className={`${claseInput} py-1.5 pl-8`}
          value={filtros.texto}
          onChange={set("texto")}
        />
      </div>
      <select aria-label="Servicio" className={claseSelect} value={filtros.servicio} onChange={set("servicio")}>
        <option value="">Todos los servicios</option>
        {config.servicios.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <select aria-label="Fuente" className={claseSelect} value={filtros.fuente} onChange={set("fuente")}>
        <option value="">Todas las fuentes</option>
        {config.fuentes.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>
      <select aria-label="Responsable" className={claseSelect} value={filtros.responsable} onChange={set("responsable")}>
        <option value="">Todos los responsables</option>
        {listaResponsables.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </select>
      <select aria-label="Rango de valor" className={claseSelect} value={filtros.rango} onChange={set("rango")}>
        <option value="">Cualquier valor</option>
        {RANGOS_VALOR.map((r) => (
          <option key={r.clave} value={r.clave}>
            {r.etiqueta}
          </option>
        ))}
      </select>
      {vista === "perdida" && (
        <select aria-label="Motivo de pérdida" className={claseSelect} value={filtros.motivo} onChange={set("motivo")}>
          <option value="">Todos los motivos</option>
          {config.motivosPerdida.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      )}
      {hayFiltros(filtros) && (
        <button type="button" className="boton-texto" onClick={() => onCambio(FILTROS_VACIOS)}>
          Limpiar filtros
        </button>
      )}
    </div>
  );
}

/* ---------- Tablero ---------- */

interface AccionesTarjeta {
  mover: (id: string, etapa: EtapaAbierta) => void;
  cerrar: (tipo: "ganada" | "perdida", id: string) => void;
  agendar: (x: TarjetaOportunidad) => void;
}

function Tablero({
  tarjetas,
  destacada,
  arrastrando,
  sobre,
  onArrastrar,
  onSobre,
  onSoltar,
  acciones,
}: {
  tarjetas: TarjetaOportunidad[];
  destacada: EtapaAbierta | null;
  arrastrando: string | null;
  sobre: Destino | null;
  onArrastrar: (id: string | null) => void;
  onSobre: (d: Destino | null) => void;
  onSoltar: (d: Destino, id: string) => void;
  acciones: AccionesTarjeta;
}) {
  const etapaOrigen = tarjetas.find((x) => x.oportunidad.id === arrastrando)?.oportunidad.etapa;

  return (
    <div className={`-mx-4 overflow-x-auto px-4 md:-mx-8 md:px-8 ${arrastrando ? "pb-28" : "pb-2"}`}>
      <div className="flex min-w-max gap-3">
        {config.etapas.map((etapa) => {
          const lista = ordenarColumna(tarjetas.filter((x) => x.oportunidad.etapa === etapa));
          const valor = lista.reduce((s, x) => s + x.oportunidad.valor, 0);
          const esDestino = arrastrando !== null && etapa !== etapaOrigen;
          const activa = sobre === etapa && esDestino;
          return (
            <section
              key={etapa}
              id={`columna-${etapa}`}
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
                if (id && esDestino) onSoltar(etapa, id);
              }}
              className={`flex w-72 shrink-0 flex-col rounded-xl border transition-colors ${
                activa
                  ? "border-indigo-400 bg-indigo-50"
                  : destacada === etapa
                    ? "border-indigo-300 bg-indigo-50/50"
                    : "border-slate-200 bg-slate-100/70"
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
                <p className="mt-0.5 flex justify-between text-xs text-slate-500">
                  <span className="font-medium tabular-nums text-slate-700">{moneda(valor)}</span>
                  <span>{config.probabilidadPorEtapa[etapa]}%</span>
                </p>
              </header>
              <ul className="flex min-h-40 flex-1 flex-col gap-2 p-2">
                {lista.length === 0 ? (
                  <li
                    className={`flex flex-1 items-center justify-center rounded-lg border-2 border-dashed px-3 py-6 text-center text-xs ${
                      activa ? "border-indigo-300 text-indigo-700" : "border-slate-200 text-slate-400"
                    }`}
                  >
                    {esDestino ? "Suelta aquí" : "Sin oportunidades en esta etapa"}
                  </li>
                ) : (
                  lista.map((x) => (
                    <Tarjeta
                      key={x.oportunidad.id}
                      t={x}
                      arrastrada={arrastrando === x.oportunidad.id}
                      onArrastrar={onArrastrar}
                      onFinArrastre={() => {
                        onArrastrar(null);
                        onSobre(null);
                      }}
                      acciones={acciones}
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
  t,
  arrastrada,
  onArrastrar,
  onFinArrastre,
  acciones,
}: {
  t: TarjetaOportunidad;
  arrastrada: boolean;
  onArrastrar: (id: string) => void;
  onFinArrastre: () => void;
  acciones: AccionesTarjeta;
}) {
  const o = t.oportunidad;
  const nombre = t.empresa?.nombre ?? "Empresa sin nombre";
  const vencida = t.proximoPaso && t.proximoPaso.vencimiento < HOY;

  const opciones: OpcionMenu[] = [
    ...config.etapas
      .filter((e) => e !== o.etapa)
      .map((e) => ({ etiqueta: `Mover a ${e}`, onClick: () => acciones.mover(o.id, e) })),
    { etiqueta: "Marcar como ganada…", onClick: () => acciones.cerrar("ganada", o.id) },
    { etiqueta: "Marcar como perdida…", onClick: () => acciones.cerrar("perdida", o.id), peligro: true },
  ];

  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", o.id);
        e.dataTransfer.effectAllowed = "move";
        onArrastrar(o.id);
      }}
      onDragEnd={onFinArrastre}
      className={`group relative cursor-grab rounded-lg border bg-white p-3 shadow-xs transition hover:border-slate-300 hover:shadow-sm active:cursor-grabbing ${
        t.estancada ? "border-amber-300" : "border-slate-200"
      } ${arrastrada ? "opacity-40" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={enlaceOportunidad(o.id)}
          draggable={false}
          className="min-w-0 font-medium leading-snug text-slate-900 after:absolute after:inset-0 after:rounded-lg hover:text-indigo-700 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-indigo-500"
        >
          {nombre}
        </Link>
        <div className="relative z-10 -mr-1.5 -mt-1">
          <MenuFila etiqueta={`Acciones para ${nombre}`} opciones={opciones} />
        </div>
      </div>
      <p className="mt-0.5 flex items-baseline justify-between gap-2 text-sm">
        <span className="truncate text-slate-600">{o.servicio}</span>
        <span className="shrink-0 font-semibold tabular-nums text-slate-900">{moneda(o.valor)}</span>
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600" title={`En ${o.etapa} desde ${fechaDiaMes(o.historialEtapas.at(-1)?.desde ?? o.fechaCreacion)}`}>
          {t.diasEnEtapa === 0 ? "Hoy en la etapa" : `${plural(t.diasEnEtapa, "día", "días")} en la etapa`}
        </span>
        {t.estancada && (
          <span
            className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-800"
            title={`${t.diasSinActividad} días sin actividad`}
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="size-3" aria-hidden>
              <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-13a.75.75 0 0 0-1.5 0v5c0 .2.08.39.22.53l3 3a.75.75 0 1 0 1.06-1.06l-2.78-2.78V5Z" clipRule="evenodd" />
            </svg>
            Estancada · {t.diasSinActividad} d
          </span>
        )}
      </div>

      <div className="mt-2 border-t border-slate-100 pt-2 text-xs">
        {t.proximoPaso ? (
          <>
            <p className="truncate text-slate-700" title={t.proximoPaso.titulo}>
              {t.proximoPaso.titulo}
            </p>
            <p className={vencida ? "font-medium text-red-700" : "text-slate-500"}>
              {vencimientoRelativo(t.proximoPaso.vencimiento, HOY)}
              {t.proximoPaso.hora && ` · ${t.proximoPaso.hora}`}
            </p>
          </>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-amber-700">Sin próximo paso</span>
            <button
              type="button"
              className="relative z-10 rounded px-1.5 py-0.5 font-medium text-indigo-700 hover:bg-indigo-50"
              onClick={() => acciones.agendar(t)}
            >
              Agendar
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

function ZonasCierre({
  sobre,
  onSobre,
  onSoltar,
}: {
  sobre: Destino | null;
  onSobre: (d: Destino | null) => void;
  onSoltar: (d: Destino, id: string) => void;
}) {
  const zonas = [
    { destino: "ganada" as const, etiqueta: "Ganada", detalle: "Confirmar valor y crear proyecto", clase: "border-emerald-400 bg-emerald-50 text-emerald-800", activa: "bg-emerald-100 ring-4 ring-emerald-200" },
    { destino: "perdida" as const, etiqueta: "Perdida", detalle: "Pedirá el motivo", clase: "border-red-300 bg-red-50 text-red-800", activa: "bg-red-100 ring-4 ring-red-200" },
  ];
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center gap-4 px-4 md:pl-60">
      {zonas.map((z) => (
        <div
          key={z.destino}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            if (sobre !== z.destino) onSobre(z.destino);
          }}
          onDragLeave={() => sobre === z.destino && onSobre(null)}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData("text/plain");
            if (id) onSoltar(z.destino, id);
          }}
          className={`pointer-events-auto flex h-20 w-full max-w-xs flex-col items-center justify-center rounded-xl border-2 border-dashed shadow-lg transition ${z.clase} ${
            sobre === z.destino ? z.activa : ""
          }`}
        >
          <span className="pointer-events-none text-sm font-semibold">{z.etiqueta}</span>
          <span className="pointer-events-none text-xs opacity-80">{z.detalle}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------- Cerradas ---------- */

function ListaCerradas({
  vista,
  tarjetas,
  total,
  onLimpiar,
}: {
  vista: "ganada" | "perdida";
  tarjetas: TarjetaOportunidad[];
  total: number;
  onLimpiar: () => void;
}) {
  const ganadas = vista === "ganada";
  const lista = [...tarjetas].sort((a, b) =>
    (b.oportunidad.fechaCierre ?? "").localeCompare(a.oportunidad.fechaCierre ?? ""),
  );
  const valor = lista.reduce((s, x) => s + x.oportunidad.valor, 0);

  if (total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-600">
        {ganadas ? "Aún no hay oportunidades ganadas." : "No hay oportunidades perdidas."}
      </div>
    );
  }
  if (lista.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-900">
          Ninguna oportunidad {ganadas ? "ganada" : "perdida"} coincide con los filtros.
        </p>
        <button type="button" className="boton-texto mt-2" onClick={onLimpiar}>
          Limpiar filtros
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600">
        {plural(lista.length, ganadas ? "oportunidad ganada" : "oportunidad perdida", ganadas ? "oportunidades ganadas" : "oportunidades perdidas")}
        {" · "}
        <span className="font-medium tabular-nums text-slate-900">{moneda(valor)}</span>
      </p>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-2.5">Empresa</th>
              <th scope="col" className="px-4 py-2.5">Servicio</th>
              <th scope="col" className="px-4 py-2.5 text-right">Valor</th>
              <th scope="col" className="px-4 py-2.5">Cerrada</th>
              <th scope="col" className="px-4 py-2.5">{ganadas ? "Fuente" : "Motivo"}</th>
              <th scope="col" className="px-4 py-2.5">Última etapa abierta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lista.map(({ oportunidad: o, empresa }) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5">
                  <Link href={enlaceOportunidad(o.id)} className="font-medium text-slate-900 hover:text-indigo-700 hover:underline">
                    {empresa?.nombre ?? "Empresa"}
                  </Link>
                  {empresa && (
                    <Link href={enlaceEmpresa(empresa.id)} className="ml-2 text-xs text-slate-400 hover:text-indigo-700 hover:underline">
                      ver empresa
                    </Link>
                  )}
                </td>
                <td className="px-4 py-2.5 text-slate-700">{o.servicio}</td>
                <td className="px-4 py-2.5 text-right font-medium tabular-nums text-slate-900">{moneda(o.valor)}</td>
                <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">{o.fechaCierre ? fechaDiaMes(o.fechaCierre) : "—"}</td>
                <td className="px-4 py-2.5">
                  {ganadas ? (
                    <span className="text-slate-700">{o.fuente}</span>
                  ) : (
                    <span className="rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-800">
                      {o.motivoPerdida ?? "Sin motivo"}
                    </span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-slate-600">{o.historialEtapas.at(-1)?.etapa ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Estados de la página ---------- */

function PipelineVacio() {
  const { abrirPanel } = useInterfaz();
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <h2 className="text-base font-semibold text-slate-900">No tienes oportunidades abiertas</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
        Una oportunidad es una conversación de venta con una empresa: un servicio, un valor estimado y un próximo paso.
        Crea una o busca en Empresas a quién escribirle.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <button type="button" className="boton-primario" onClick={() => abrirPanel({ tipo: "oportunidad" })}>
          Crear la primera oportunidad
        </button>
        <Link href="/empresas" className="boton-secundario">
          Ir a Empresas
        </Link>
      </div>
    </div>
  );
}

function Cargando() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Cargando pipeline">
      <div className="grid animate-pulse gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
      <div className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="flex animate-pulse gap-3 overflow-hidden">
        {config.etapas.map((e, i) => (
          <div key={e} className="w-72 shrink-0 space-y-2 rounded-xl border border-slate-200 bg-slate-100/70 p-2">
            <div className="h-10 rounded bg-slate-200" />
            {Array.from({ length: 3 - (i % 3) }, (_, j) => (
              <div key={j} className="h-28 rounded-lg bg-white" />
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
      <h2 className="text-base font-semibold text-red-900">No se pudo cargar el pipeline</h2>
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
