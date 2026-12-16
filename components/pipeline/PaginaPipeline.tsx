"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type DragEvent, type ReactNode } from "react";
import { HOY, config } from "@/lib/datos";
import { fechaCorta, fechaRelativa } from "@/lib/fechas";
import { moneda, plural, tituloLegible } from "@/lib/formato";
import {
  RANGOS_VALOR,
  etapaDesdeURL,
  filtrar,
  filtrosDesdeURL,
  hayFiltros,
  porEtapa,
  responsables,
  resumir,
  tarjetas,
  type Filtros,
  type Tarjeta,
  type Vista,
} from "@/lib/pipeline";
import { rutas } from "@/lib/rutas";
import { instantanea, moverEtapa, reintentar, restablecer, useCRM, type Datos } from "@/lib/store";
import type { EtapaAbierta } from "@/lib/tipos";
import { Boton, claseCampo } from "@/components/ui";
import { usePanel } from "@/components/panel/PanelProvider";
import { MenuFila, type AccionMenu } from "@/components/empresas/MenuFila";
import { DialogoGanada, DialogoPerdida } from "@/components/pipeline/DialogosCierre";

export function PaginaPipeline() {
  const crm = useCRM();
  if (crm.estado === "cargando") return <CargandoPipeline />;
  if (crm.estado === "error") return <ErrorAlCargar mensaje={crm.mensaje} />;
  return <Contenido datos={crm.datos} />;
}

function Contenedor({ children }: { children: ReactNode }) {
  return <main className="w-full space-y-6 px-6 py-8">{children}</main>;
}

type Cierre = { tipo: "Ganada" | "Perdida"; id: string };
type Destino = EtapaAbierta | "Ganada" | "Perdida";

const MIME = "application/x-oportunidad";

// ─── Contenido ────────────────────────────────────────────────────────────

function Contenido({ datos }: { datos: Datos }) {
  const { abrir, avisar } = usePanel();
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();

  const { vista, columna: columnaSenalada } = etapaDesdeURL(params.get("etapa"));
  const [busqueda, setBusqueda] = useState("");
  const filtros: Filtros = { ...filtrosDesdeURL(params), busqueda };

  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<Destino | null>(null);
  const [cierre, setCierre] = useState<Cierre | null>(null);

  function cambiarURL(cambios: Record<string, string | null>) {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(cambios)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    const q = p.toString();
    router.replace(q ? `${ruta}?${q}` : ruta, { scroll: false });
  }

  function elegirVista(v: Vista) {
    cambiarURL({ etapa: v === "abiertas" ? null : v, motivo: v === "Perdida" ? filtros.motivo : null });
  }

  function limpiarFiltros() {
    setBusqueda("");
    cambiarURL({ servicio: null, fuente: null, responsable: null, valor: null, motivo: null });
  }

  // Al llegar con ?etapa=<etapa abierta> (desde Métricas) se lleva esa columna a la vista.
  useEffect(() => {
    if (columnaSenalada) {
      document
        .getElementById(idColumna(columnaSenalada))
        ?.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }, [columnaSenalada]);

  const todas = tarjetas(datos, HOY);
  const filtradas = filtrar(todas, filtros);
  const abiertas = filtradas.filter((t) => t.oportunidad.estado === "Abierta");
  const resumen = resumir(abiertas);
  const totalAbiertas = todas.filter((t) => t.oportunidad.estado === "Abierta").length;
  const ganadas = filtradas.filter((t) => t.oportunidad.estado === "Ganada");
  const perdidas = filtradas.filter(
    (t) => t.oportunidad.estado === "Perdida" && (!filtros.motivo || t.oportunidad.motivoPerdida === filtros.motivo),
  );
  const filtrosActivos = hayFiltros(filtros);

  const nombreEmpresa = (empresaId: string) => datos.empresas.find((e) => e.id === empresaId)?.nombre ?? "Empresa";

  function mover(id: string, etapa: EtapaAbierta) {
    const o = datos.oportunidades.find((x) => x.id === id);
    if (!o || o.estado !== "Abierta" || o.etapa === etapa) return;
    const antes = instantanea();
    moverEtapa(id, etapa);
    avisar(
      `${nombreEmpresa(o.empresaId)} pasó a ${etapa} · probabilidad ${config.probabilidadPorEtapa[etapa]}%`,
      antes,
    );
  }

  function soltar(destino: Destino, id: string) {
    setArrastrando(null);
    setSobre(null);
    if (destino === "Ganada" || destino === "Perdida") setCierre({ tipo: destino, id });
    else mover(id, destino);
  }

  const enCierre = cierre ? datos.oportunidades.find((o) => o.id === cierre.id) : undefined;

  return (
    <Contenedor>
      <Encabezado
        resumen={resumen}
        filtrado={filtrosActivos}
        totalAbiertas={totalAbiertas}
        onNueva={() => abrir({ tipo: "nueva-oportunidad" })}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div role="tablist" aria-label="Qué oportunidades ver" className="flex gap-1 rounded-lg bg-zinc-100 p-1">
          {(
            [
              ["abiertas", "Abiertas", abiertas.length],
              ["Ganada", "Ganadas", ganadas.length],
              ["Perdida", "Perdidas", perdidas.length],
            ] as const
          ).map(([v, etiqueta, n]) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={vista === v}
              onClick={() => elegirVista(v)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                vista === v ? "bg-white text-zinc-900 shadow-xs" : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              {etiqueta} <span className="text-zinc-400">{n}</span>
            </button>
          ))}
        </div>
        {vista !== "abiertas" && (
          <p className="text-sm text-zinc-500">Las cerradas no están en el tablero; se consultan aquí.</p>
        )}
      </div>

      <BarraFiltros
        datos={datos}
        filtros={filtros}
        vista={vista}
        onBusqueda={setBusqueda}
        onCambio={(k, v) => cambiarURL({ [k]: v || null })}
        onLimpiar={filtrosActivos ? limpiarFiltros : undefined}
      />

      {vista === "abiertas" ? (
        totalAbiertas === 0 ? (
          <PipelineVacio onNueva={() => abrir({ tipo: "nueva-oportunidad" })} />
        ) : abiertas.length === 0 ? (
          <SinResultados onLimpiar={limpiarFiltros} />
        ) : (
          <Tablero
            columnas={porEtapa(abiertas)}
            senalada={columnaSenalada}
            arrastrando={arrastrando}
            sobre={sobre}
            setSobre={setSobre}
            onInicio={setArrastrando}
            onFin={() => {
              setArrastrando(null);
              setSobre(null);
            }}
            onSoltar={soltar}
            onMover={mover}
            onCerrar={(tipo, id) => setCierre({ tipo, id })}
          />
        )
      ) : (
        <ListaCerradas
          vista={vista}
          lista={vista === "Ganada" ? ganadas : perdidas}
          filtrado={filtrosActivos}
          onLimpiar={limpiarFiltros}
        />
      )}

      {arrastrando && <ZonasCierre sobre={sobre} setSobre={setSobre} onSoltar={soltar} />}

      {cierre && enCierre && enCierre.estado === "Abierta" && (
        cierre.tipo === "Ganada" ? (
          <DialogoGanada
            oportunidad={enCierre}
            empresa={nombreEmpresa(enCierre.empresaId)}
            onCerrar={() => setCierre(null)}
          />
        ) : (
          <DialogoPerdida
            oportunidad={enCierre}
            empresa={nombreEmpresa(enCierre.empresaId)}
            onCerrar={() => setCierre(null)}
          />
        )
      )}
    </Contenedor>
  );
}

// ─── Encabezado ───────────────────────────────────────────────────────────

function Encabezado({
  resumen,
  filtrado,
  totalAbiertas,
  onNueva,
}: {
  resumen: ReturnType<typeof resumir>;
  filtrado: boolean;
  totalAbiertas: number;
  onNueva: () => void;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Pipeline</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Tus oportunidades abiertas por etapa. Arrastra una tarjeta para moverla o ciérrala desde su menú.
          </p>
        </div>
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          <Dato etiqueta="Valor abierto" valor={moneda(resumen.valor)} />
          <Dato
            etiqueta="Valor ponderado"
            valor={moneda(Math.round(resumen.ponderado))}
            ayuda="Valor × probabilidad de cada oportunidad"
          />
          <Dato
            etiqueta="Oportunidades"
            valor={String(resumen.cantidad)}
            ayuda={filtrado ? `de ${totalAbiertas} abiertas, con los filtros` : undefined}
          />
        </dl>
      </div>
      <Boton variante="primario" onClick={onNueva}>
        + Nueva oportunidad
      </Boton>
    </header>
  );
}

function Dato({ etiqueta, valor, ayuda }: { etiqueta: string; valor: string; ayuda?: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">{etiqueta}</dt>
      <dd className="mt-0.5 text-xl font-semibold tabular-nums text-zinc-900">{valor}</dd>
      {ayuda && <dd className="text-xs text-zinc-500">{ayuda}</dd>}
    </div>
  );
}

// ─── Filtros ──────────────────────────────────────────────────────────────

function BarraFiltros({
  datos,
  filtros,
  vista,
  onBusqueda,
  onCambio,
  onLimpiar,
}: {
  datos: Datos;
  filtros: Filtros;
  vista: Vista;
  onBusqueda: (q: string) => void;
  onCambio: (clave: keyof Omit<Filtros, "busqueda">, valor: string) => void;
  onLimpiar?: () => void;
}) {
  const claseSelect = `${claseCampo} w-auto! py-1.5`;
  const personas = responsables(datos);
  return (
    <div className="flex flex-wrap items-center gap-2" role="search" aria-label="Filtrar oportunidades">
      <input
        type="search"
        aria-label="Buscar por empresa, contacto u oportunidad"
        placeholder="Buscar empresa, contacto…"
        className={`${claseCampo} w-64! py-1.5`}
        value={filtros.busqueda}
        onChange={(e) => onBusqueda(e.target.value)}
      />
      <select
        aria-label="Servicio"
        className={claseSelect}
        value={filtros.servicio}
        onChange={(e) => onCambio("servicio", e.target.value)}
      >
        <option value="">Todos los servicios</option>
        {config.servicios.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      <select
        aria-label="Fuente"
        className={claseSelect}
        value={filtros.fuente}
        onChange={(e) => onCambio("fuente", e.target.value)}
      >
        <option value="">Todas las fuentes</option>
        {config.fuentes.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>
      <select
        aria-label="Responsable"
        className={claseSelect}
        value={filtros.responsable}
        onChange={(e) => onCambio("responsable", e.target.value)}
      >
        <option value="">Todos los responsables</option>
        {personas.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </select>
      <select
        aria-label="Rango de valor"
        className={claseSelect}
        value={filtros.valor}
        onChange={(e) => onCambio("valor", e.target.value)}
      >
        <option value="">Cualquier valor</option>
        {RANGOS_VALOR.map((r) => (
          <option key={r.id} value={r.id}>
            {r.etiqueta}
          </option>
        ))}
      </select>
      {vista === "Perdida" && (
        <select
          aria-label="Motivo de pérdida"
          className={claseSelect}
          value={filtros.motivo}
          onChange={(e) => onCambio("motivo", e.target.value)}
        >
          <option value="">Todos los motivos</option>
          {config.motivosPerdida.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      )}
      {onLimpiar && (
        <Boton variante="fantasma" tamano="sm" onClick={onLimpiar}>
          Quitar filtros
        </Boton>
      )}
    </div>
  );
}

// ─── Tablero ──────────────────────────────────────────────────────────────

function idColumna(etapa: EtapaAbierta) {
  return `columna-${etapa.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, "-")}`;
}

function idArrastrado(e: DragEvent) {
  return e.dataTransfer.getData(MIME) || e.dataTransfer.getData("text/plain");
}

function Tablero({
  columnas,
  senalada,
  arrastrando,
  sobre,
  setSobre,
  onInicio,
  onFin,
  onSoltar,
  onMover,
  onCerrar,
}: {
  columnas: Record<EtapaAbierta, Tarjeta[]>;
  senalada: EtapaAbierta | null;
  arrastrando: string | null;
  sobre: Destino | null;
  setSobre: (d: Destino | null) => void;
  onInicio: (id: string) => void;
  onFin: () => void;
  onSoltar: (destino: Destino, id: string) => void;
  onMover: (id: string, etapa: EtapaAbierta) => void;
  onCerrar: (tipo: "Ganada" | "Perdida", id: string) => void;
}) {
  const etapaArrastrada = arrastrando
    ? config.etapas.find((e) => columnas[e].some((t) => t.oportunidad.id === arrastrando))
    : undefined;

  return (
    <div className={`-mx-6 overflow-x-auto px-6 ${arrastrando ? "pb-36" : "pb-4"}`}>
      <div className="grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-3">
        {config.etapas.map((etapa) => {
          const lista = columnas[etapa];
          const total = lista.reduce((s, t) => s + t.oportunidad.valor, 0);
          const esDestino = Boolean(arrastrando) && etapa !== etapaArrastrada;
          const activo = sobre === etapa && esDestino;
          return (
            <section
              key={etapa}
              id={idColumna(etapa)}
              aria-label={`${etapa}: ${plural(lista.length, "oportunidad", "oportunidades")}, ${moneda(total)}`}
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
                if (id && esDestino) onSoltar(etapa, id);
              }}
              className={`flex min-h-64 flex-col rounded-xl border p-2 transition-colors ${
                activo
                  ? "border-indigo-400 bg-indigo-50"
                  : senalada === etapa
                    ? "border-indigo-300 bg-indigo-50/40 ring-2 ring-indigo-200"
                    : "border-zinc-200 bg-zinc-50"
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
                <p className="text-xs text-zinc-400">Probabilidad {config.probabilidadPorEtapa[etapa]}%</p>
              </header>
              <ul className="flex flex-1 flex-col gap-2">
                {lista.map((t) => (
                  <li key={t.oportunidad.id}>
                    <TarjetaOportunidad
                      tarjeta={t}
                      arrastrandose={arrastrando === t.oportunidad.id}
                      onInicio={onInicio}
                      onFin={onFin}
                      onMover={onMover}
                      onCerrar={onCerrar}
                    />
                  </li>
                ))}
                {lista.length === 0 && (
                  <li
                    className={`flex flex-1 items-center justify-center rounded-lg border border-dashed px-3 py-8 text-center text-sm ${
                      activo ? "border-indigo-400 text-indigo-700" : "border-zinc-300 text-zinc-500"
                    }`}
                  >
                    {esDestino ? "Suelta aquí" : "Sin oportunidades en esta etapa"}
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

function TarjetaOportunidad({
  tarjeta,
  arrastrandose,
  onInicio,
  onFin,
  onMover,
  onCerrar,
}: {
  tarjeta: Tarjeta;
  arrastrandose: boolean;
  onInicio: (id: string) => void;
  onFin: () => void;
  onMover: (id: string, etapa: EtapaAbierta) => void;
  onCerrar: (tipo: "Ganada" | "Perdida", id: string) => void;
}) {
  const router = useRouter();
  const { oportunidad: o, empresa, proximoPaso, diasEnEtapa, diasSinActividad, estancada } = tarjeta;
  const nombre = empresa?.nombre ?? "Empresa sin nombre";
  const vencido = proximoPaso && proximoPaso.vencimiento < HOY;

  const acciones: AccionMenu[] = [
    { etiqueta: "Abrir detalle", onSelect: () => router.push(rutas.oportunidad(o.id)) },
    ...config.etapas
      .filter((e) => e !== o.etapa)
      .map<AccionMenu>((e) => ({ etiqueta: `Mover a ${e}`, onSelect: () => onMover(o.id, e) })),
    { etiqueta: "Marcar como ganada", onSelect: () => onCerrar("Ganada", o.id) },
    { etiqueta: "Marcar como perdida", onSelect: () => onCerrar("Perdida", o.id), peligro: true },
  ];

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(MIME, o.id);
        e.dataTransfer.setData("text/plain", o.id);
        e.dataTransfer.effectAllowed = "move";
        // Después del dragstart: así la imagen de arrastre sale sin atenuar y el
        // navegador no cancela el arrastre por cambios en el DOM.
        setTimeout(() => onInicio(o.id), 0);
      }}
      onDragEnd={onFin}
      className={`group relative cursor-grab rounded-lg border bg-white p-3 shadow-xs transition
        hover:border-indigo-300 hover:shadow-sm active:cursor-grabbing ${
          estancada ? "border-l-4 border-zinc-200 border-l-red-400" : "border-zinc-200"
        } ${arrastrandose ? "opacity-40" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-sm font-semibold text-zinc-900">
          <Link
            href={rutas.oportunidad(o.id)}
            draggable={false}
            className="block truncate after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none
              focus-visible:after:outline-2 focus-visible:after:outline-indigo-600"
          >
            {nombre}
          </Link>
        </h3>
        <div className="relative z-10 -mt-1 -mr-1.5">
          <MenuFila etiqueta={`Acciones de ${nombre}`} acciones={acciones} />
        </div>
      </div>
      <p className="text-xs text-zinc-600">{o.servicio}</p>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums text-zinc-900">{moneda(o.valor)}</span>
        <span className="text-xs text-zinc-500" title={`En ${o.etapa}`}>
          {diasEnEtapa === 0 ? "Desde hoy" : `${plural(diasEnEtapa, "día", "días")} en la etapa`}
        </span>
      </div>

      <div className="mt-2 border-t border-zinc-100 pt-2 text-xs">
        {proximoPaso ? (
          <p className="line-clamp-2 text-zinc-700">
            <span className={`font-medium ${vencido ? "text-red-700" : "text-zinc-900"}`}>
              {fechaRelativa(proximoPaso.vencimiento)}
              {vencido && " · vencido"}
            </span>
            <span className="text-zinc-400"> · </span>
            {tituloLegible(proximoPaso.titulo)}
          </p>
        ) : (
          <p className="font-medium text-amber-700">⚠ Sin próximo paso</p>
        )}
      </div>

      {estancada && (
        <p className="mt-2 inline-flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-red-600/20 ring-inset">
          Estancada · {diasSinActividad} días sin actividad
        </p>
      )}
    </article>
  );
}

function ZonasCierre({
  sobre,
  setSobre,
  onSoltar,
}: {
  sobre: Destino | null;
  setSobre: (d: Destino | null) => void;
  onSoltar: (destino: Destino, id: string) => void;
}) {
  const zonas = [
    {
      destino: "Ganada" as const,
      texto: "Suelta para marcar como Ganada",
      clase: "border-emerald-300 bg-emerald-50 text-emerald-800",
      activa: "border-emerald-500 bg-emerald-100 ring-4 ring-emerald-200",
    },
    {
      destino: "Perdida" as const,
      texto: "Suelta para marcar como Perdida",
      clase: "border-red-300 bg-red-50 text-red-800",
      activa: "border-red-500 bg-red-100 ring-4 ring-red-200",
    },
  ];
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-6 pb-6 md:left-56">
      <div className="pointer-events-auto mx-auto grid max-w-3xl grid-cols-2 gap-4 rounded-2xl bg-white/90 p-3 shadow-xl ring-1 ring-zinc-200 backdrop-blur">
        {zonas.map((z) => (
          <div
            key={z.destino}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (sobre !== z.destino) setSobre(z.destino);
            }}
            onDragLeave={() => sobre === z.destino && setSobre(null)}
            onDrop={(e) => {
              e.preventDefault();
              const id = idArrastrado(e);
              if (id) onSoltar(z.destino, id);
            }}
            className={`flex h-20 items-center justify-center rounded-xl border-2 border-dashed text-sm font-semibold transition ${
              z.clase
            } ${sobre === z.destino ? z.activa : ""}`}
          >
            {z.texto}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Cerradas ─────────────────────────────────────────────────────────────

function ListaCerradas({
  vista,
  lista,
  filtrado,
  onLimpiar,
}: {
  vista: "Ganada" | "Perdida";
  lista: Tarjeta[];
  filtrado: boolean;
  onLimpiar: () => void;
}) {
  const router = useRouter();
  if (lista.length === 0) {
    return filtrado ? (
      <SinResultados onLimpiar={onLimpiar} />
    ) : (
      <div className="rounded-lg border border-dashed border-zinc-300 px-6 py-12 text-center">
        <p className="font-medium text-zinc-900">
          {vista === "Ganada" ? "Todavía no hay oportunidades ganadas" : "No hay oportunidades perdidas"}
        </p>
        <p className="mt-1 text-sm text-zinc-600">
          Cuando cierres una desde el tablero aparecerá aquí.
        </p>
      </div>
    );
  }
  const ordenadas = [...lista].sort((a, b) =>
    (b.oportunidad.fechaCierre ?? "").localeCompare(a.oportunidad.fechaCierre ?? ""),
  );
  const total = lista.reduce((s, t) => s + t.oportunidad.valor, 0);

  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-600">
        {plural(lista.length, vista === "Ganada" ? "oportunidad ganada" : "oportunidad perdida", vista === "Ganada" ? "oportunidades ganadas" : "oportunidades perdidas")}{" "}
        · <span className="font-semibold tabular-nums text-zinc-900">{moneda(total)}</span>
      </p>
      <div className="overflow-x-auto rounded-lg border border-zinc-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-2.5">Empresa</th>
              <th className="px-4 py-2.5">Servicio</th>
              <th className="px-4 py-2.5 text-right">Valor</th>
              <th className="px-4 py-2.5">Fuente</th>
              <th className="px-4 py-2.5">{vista === "Ganada" ? "Ganada el" : "Perdida el"}</th>
              {vista === "Perdida" && <th className="px-4 py-2.5">Motivo</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {ordenadas.map(({ oportunidad: o, empresa }) => (
              <tr
                key={o.id}
                onClick={() => router.push(rutas.oportunidad(o.id))}
                className="cursor-pointer hover:bg-zinc-50"
              >
                <td className="px-4 py-3 font-medium text-zinc-900">
                  <Link href={rutas.oportunidad(o.id)} className="hover:underline" onClick={(e) => e.stopPropagation()}>
                    {empresa?.nombre ?? "Empresa sin nombre"}
                  </Link>
                </td>
                <td className="px-4 py-3 text-zinc-700">{o.servicio}</td>
                <td className="px-4 py-3 text-right tabular-nums text-zinc-900">{moneda(o.valor)}</td>
                <td className="px-4 py-3 text-zinc-700">{o.fuente}</td>
                <td className="px-4 py-3 text-zinc-700">{o.fechaCierre ? fechaCorta(o.fechaCierre) : "—"}</td>
                {vista === "Perdida" && <td className="px-4 py-3 text-zinc-700">{o.motivoPerdida ?? "—"}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Estados ──────────────────────────────────────────────────────────────

function PipelineVacio({ onNueva }: { onNueva: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 px-6 py-16 text-center">
      <h2 className="text-lg font-semibold text-zinc-900">Tu pipeline está vacío</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-zinc-600">
        Crea una oportunidad para una empresa con la que ya tengas contacto, o ve a Empresas para elegir con quién
        empezar.
      </p>
      <div className="mt-5 flex justify-center gap-2">
        <Boton variante="primario" onClick={onNueva}>
          Crear la primera oportunidad
        </Boton>
        <Link
          href={rutas.empresas}
          className="inline-flex items-center rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-800 shadow-xs hover:bg-zinc-50"
        >
          Ir a Empresas
        </Link>
      </div>
    </div>
  );
}

function SinResultados({ onLimpiar }: { onLimpiar: () => void }) {
  return (
    <div className="rounded-lg border border-dashed border-zinc-300 px-6 py-12 text-center">
      <p className="font-medium text-zinc-900">Ninguna oportunidad coincide con estos filtros</p>
      <p className="mt-1 text-sm text-zinc-600">Prueba con otra búsqueda o quita algún filtro.</p>
      <Boton className="mt-4" onClick={onLimpiar}>
        Quitar todos los filtros
      </Boton>
    </div>
  );
}

export function CargandoPipeline() {
  return (
    <Contenedor>
      <div aria-busy="true" aria-live="polite" className="space-y-6">
        <span className="sr-only">Cargando pipeline…</span>
        <div className="flex items-start justify-between">
          <div className="space-y-3">
            <div className="h-7 w-32 animate-pulse rounded bg-zinc-200" />
            <div className="h-4 w-96 max-w-full animate-pulse rounded bg-zinc-100" />
            <div className="flex gap-10">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="h-10 w-32 animate-pulse rounded bg-zinc-100" />
              ))}
            </div>
          </div>
          <div className="h-9 w-44 animate-pulse rounded-md bg-zinc-200" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-64 animate-pulse rounded-md bg-zinc-100" />
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-9 w-36 animate-pulse rounded-md bg-zinc-100" />
          ))}
        </div>
        <div className="grid auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-3 overflow-hidden">
          {config.etapas.map((e) => (
            <div key={e} className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-2">
              <div className="h-12 animate-pulse rounded bg-zinc-100" />
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-lg bg-white ring-1 ring-zinc-200" />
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
        <h1 className="text-lg font-semibold text-red-900">No pudimos cargar tu pipeline</h1>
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
