"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { HOY, config } from "@/lib/datos";
import { moneda, plural } from "@/lib/formato";
import {
  MIN_PASO,
  MIN_TASA,
  PERIODOS,
  PERIODO_POR_DEFECTO,
  diagnostico,
  disciplina,
  embudo,
  esClavePeriodo,
  indicadores,
  motivosDePerdida,
  periodo,
  porFuente,
  tendencia,
  tiempoPorEtapa,
  type ClavePeriodo,
  type Embudo,
  type FilaFuente,
  type FilaMotivo,
  type Indicadores,
  type MesTendencia,
  type PasoEmbudo,
  type Periodo,
  type Rango,
  type TiempoEtapas,
} from "@/lib/metricas";
import { rutas } from "@/lib/rutas";
import { reintentar, restablecer, useCRM, type Datos } from "@/lib/store";
import { Boton } from "@/components/ui";

// Colores de las series (paleta categórica validada: azul y naranja).
const COLOR_LEADS = "#257de0";
const COLOR_GANADAS = "#f47230";
const COLOR_ALERTA = "#dc3c3d";

const fmtPct = new Intl.NumberFormat(config.locale, { style: "percent", maximumFractionDigits: 0 });
const fmtNum = new Intl.NumberFormat(config.locale, { maximumFractionDigits: 0 });
const fmtFecha = new Intl.DateTimeFormat(config.locale, {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const fmtMes = new Intl.DateTimeFormat(config.locale, { month: "short", timeZone: "UTC" });

function fechaCorta(f: string) {
  return fmtFecha.format(new Date(`${f}T00:00:00Z`)).replace(/\./g, "").replace(/ de /g, " ");
}

function rangoTexto(r: Rango) {
  return `${fechaCorta(r.desde)} – ${fechaCorta(r.hasta)}`;
}

function etiquetaMes(mes: string, i: number) {
  const d = new Date(`${mes}-01T00:00:00Z`);
  const nombre = fmtMes.format(d).replace(/\./g, "");
  return i === 0 || mes.endsWith("-01") ? `${nombre} ${mes.slice(0, 4)}` : nombre;
}

// ─── Página ─────────────────────────────────────────────────────────────────

export function PaginaMetricas() {
  const crm = useCRM();
  const params = useSearchParams();
  const crudo = params.get("periodo");
  const clave: ClavePeriodo = esClavePeriodo(crudo) ? crudo : PERIODO_POR_DEFECTO;

  if (crm.estado === "cargando") return <CargandoMetricas />;
  if (crm.estado === "error") return <ErrorAlCargar mensaje={crm.mensaje} />;
  return <Contenido datos={crm.datos} clave={clave} />;
}

function Contenedor({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-5xl space-y-10 px-6 py-8">{children}</main>;
}

function Contenido({ datos, clave }: { datos: Datos; clave: ClavePeriodo }) {
  const p = periodo(clave, HOY);
  const actual = indicadores(datos, p.actual, p.meses, HOY);
  const anterior = indicadores(datos, p.anterior, p.meses, HOY);
  const emb = embudo(datos, p.actual);
  const fuentes = porFuente(datos, p.actual);
  const tiempos = tiempoPorEtapa(datos, p.actual);
  const motivos = motivosDePerdida(datos, p.actual);
  const mensajes = diagnostico(emb, tiempos, fuentes);

  return (
    <Contenedor>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Métricas</h1>
          <p className="mt-1 text-sm text-zinc-600">
            {rangoTexto(p.actual)} · comparado con {rangoTexto(p.anterior)}
          </p>
        </div>
        <FiltroPeriodo actual={clave} />
      </header>

      <AvisoDatosInsuficientes ind={actual} periodo={p} />
      <SeccionIndicadores actual={actual} anterior={anterior} periodo={p} />
      <SeccionEmbudo embudo={emb} />
      <SeccionDiagnostico mensajes={mensajes} />
      <SeccionFuentes filas={fuentes} />
      <SeccionTiempos tiempos={tiempos} />
      <SeccionMotivos filas={motivos} />
      <SeccionTendencia meses={tendencia(datos, HOY)} />
      <SeccionDisciplina datos={datos} />
    </Contenedor>
  );
}

// ─── Filtro de periodo ──────────────────────────────────────────────────────

function FiltroPeriodo({ actual }: { actual: ClavePeriodo }) {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();

  function cambiar(clave: ClavePeriodo) {
    const nuevos = new URLSearchParams(params.toString());
    nuevos.set("periodo", clave);
    router.replace(`${ruta}?${nuevos.toString()}`, { scroll: false });
  }

  return (
    <div role="group" aria-label="Periodo" className="inline-flex rounded-md border border-zinc-300 bg-white p-0.5 shadow-xs">
      {PERIODOS.map((p) => {
        const activo = p.clave === actual;
        return (
          <button
            key={p.clave}
            type="button"
            aria-pressed={activo}
            onClick={() => cambiar(p.clave)}
            className={`rounded px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-600 ${
              activo ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
            }`}
          >
            {p.nombre}
          </button>
        );
      })}
    </div>
  );
}

// ─── Aviso de datos insuficientes ───────────────────────────────────────────

function AvisoDatosInsuficientes({ ind, periodo: p }: { ind: Indicadores; periodo: Periodo }) {
  const cerradas = ind.cierre.ganadas + ind.cierre.perdidas;
  const faltanCierre = Math.max(0, MIN_TASA - cerradas);
  const faltanRespuesta = Math.max(0, MIN_TASA - ind.respuesta.base);
  if (faltanCierre === 0 && faltanRespuesta === 0) return null;

  const partes = [
    faltanCierre > 0 &&
      `para la tasa de cierre hay ${plural(cerradas, "oportunidad cerrada", "oportunidades cerradas")} y hacen falta ${MIN_TASA} (faltan ${faltanCierre})`,
    faltanRespuesta > 0 &&
      `para la tasa de respuesta hay ${plural(ind.respuesta.base, "oportunidad contactada", "oportunidades contactadas")} y hacen falta ${MIN_TASA} (faltan ${faltanRespuesta})`,
  ].filter(Boolean);

  return (
    <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-medium">Sin datos suficientes para calcular todas las tasas en este periodo</p>
      <p className="mt-0.5">
        {partes.join("; ")}.{" "}
        {p.clave !== "3m" && "Prueba con «Últimos 3 meses» para tener más base."}
      </p>
    </div>
  );
}

// ─── Indicadores ────────────────────────────────────────────────────────────

type Comparacion =
  | { tipo: "pct"; actual: number; anterior: number }
  | { tipo: "pts"; actual: number | null; anterior: number | null }
  | { tipo: "dias"; actual: number | null; anterior: number | null };

function Variacion({ c, mejorSiBaja = false }: { c: Comparacion; mejorSiBaja?: boolean }) {
  let delta: number | null = null;
  let texto: string;

  if (c.tipo === "pct") {
    if (c.anterior === 0) {
      texto = c.actual === 0 ? "Igual que el periodo anterior" : "Antes: 0";
    } else {
      delta = (c.actual - c.anterior) / c.anterior;
      texto = `${fmtPct.format(Math.abs(delta))} vs. periodo anterior`;
    }
  } else if (c.actual === null || c.anterior === null) {
    texto = "Sin base para comparar";
  } else if (c.tipo === "pts") {
    delta = Math.round((c.actual - c.anterior) * 100);
    texto = `${plural(Math.abs(delta), "punto", "puntos")} vs. periodo anterior`;
  } else {
    delta = Math.round(c.actual - c.anterior);
    texto = `${plural(Math.abs(delta), "día", "días")} vs. periodo anterior`;
  }

  if (delta === null || Math.abs(delta) < 1e-9) {
    return <p className="text-xs text-zinc-500">{delta === null ? texto : "Igual que el periodo anterior"}</p>;
  }
  const sube = delta > 0;
  const bueno = mejorSiBaja ? !sube : sube;
  return (
    <p className={`text-xs font-medium ${bueno ? "text-emerald-700" : "text-red-700"}`}>
      <span aria-hidden>{sube ? "▲" : "▼"} </span>
      <span className="sr-only">{sube ? "Subió " : "Bajó "}</span>
      {texto}
    </p>
  );
}

function Tarjeta({
  titulo,
  valor,
  detalle,
  comparacion,
  mejorSiBaja,
  children,
}: {
  titulo: string;
  valor: ReactNode;
  detalle?: ReactNode;
  comparacion: Comparacion;
  mejorSiBaja?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-zinc-200 p-4">
      <h3 className="text-sm font-medium text-zinc-600">{titulo}</h3>
      <p className="text-2xl font-semibold tabular-nums tracking-tight text-zinc-900">{valor}</p>
      {detalle && <p className="text-xs text-zinc-500">{detalle}</p>}
      {children}
      <div className="mt-auto pt-1">
        <Variacion c={comparacion} mejorSiBaja={mejorSiBaja} />
      </div>
    </div>
  );
}

function tasa(si: number, base: number): number | null {
  return base >= MIN_TASA ? si / base : null;
}

function SeccionIndicadores({ actual: a, anterior: b, periodo: p }: { actual: Indicadores; anterior: Indicadores; periodo: Periodo }) {
  const cerradasA = a.cierre.ganadas + a.cierre.perdidas;
  const cerradasB = b.cierre.ganadas + b.cierre.perdidas;
  const respuestaA = tasa(a.respuesta.respondieron, a.respuesta.base);
  const respuestaB = tasa(b.respuesta.respondieron, b.respuesta.base);
  const cierreA = tasa(a.cierre.ganadas, cerradasA);
  const cierreB = tasa(b.cierre.ganadas, cerradasB);
  const avanceMeta = a.meta > 0 ? a.ingresos / a.meta : 0;

  return (
    <section aria-labelledby="titulo-indicadores">
      <Encabezado id="titulo-indicadores" titulo="Indicadores principales" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tarjeta
          titulo="Empresas identificadas"
          valor={fmtNum.format(a.empresasIdentificadas)}
          comparacion={{ tipo: "pct", actual: a.empresasIdentificadas, anterior: b.empresasIdentificadas }}
        />
        <Tarjeta
          titulo="Leads nuevos"
          valor={fmtNum.format(a.leads)}
          detalle="Oportunidades creadas"
          comparacion={{ tipo: "pct", actual: a.leads, anterior: b.leads }}
        />
        <Tarjeta
          titulo="Tasa de respuesta"
          valor={respuestaA === null ? "—" : fmtPct.format(respuestaA)}
          detalle={
            respuestaA === null
              ? `Faltan ${MIN_TASA - a.respuesta.base} contactadas para calcularla`
              : `${a.respuesta.respondieron} de ${a.respuesta.base} contactadas pasaron a Conversación`
          }
          comparacion={{ tipo: "pts", actual: respuestaA, anterior: respuestaB }}
        />
        <Tarjeta
          titulo="Tasa de cierre"
          valor={cierreA === null ? "—" : fmtPct.format(cierreA)}
          detalle={
            cierreA === null
              ? `Faltan ${MIN_TASA - cerradasA} cerradas para calcularla`
              : `${plural(a.cierre.ganadas, "ganada")} de ${plural(cerradasA, "cerrada")}`
          }
          comparacion={{ tipo: "pts", actual: cierreA, anterior: cierreB }}
        />
        <Tarjeta
          titulo="Ingresos ganados"
          valor={moneda(a.ingresos)}
          detalle={`${fmtPct.format(avanceMeta)} de la meta de ${moneda(a.meta)}${p.meses > 1 ? ` (${p.meses} meses)` : ""}`}
          comparacion={{ tipo: "pct", actual: a.ingresos, anterior: b.ingresos }}
        >
          <div
            className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-100"
            role="meter"
            aria-label="Avance contra la meta"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(avanceMeta * 100)}
          >
            <div className="h-full rounded-full" style={{ width: `${Math.min(100, avanceMeta * 100)}%`, background: COLOR_LEADS }} />
          </div>
        </Tarjeta>
        <Tarjeta
          titulo="Pipeline abierto"
          valor={moneda(a.pipeline.total)}
          detalle={`Ponderado: ${moneda(a.pipeline.ponderado)} · ${plural(a.pipeline.abiertas, "oportunidad abierta", "oportunidades abiertas")}`}
          comparacion={{ tipo: "pct", actual: a.pipeline.total, anterior: b.pipeline.total }}
        />
        <Tarjeta
          titulo="Ciclo de venta"
          valor={a.ciclo.dias === null ? "—" : plural(Math.round(a.ciclo.dias), "día", "días")}
          detalle={
            a.ciclo.dias === null
              ? "Sin oportunidades ganadas en el periodo"
              : `Promedio de creación a ganada · ${plural(a.ciclo.ganadas, "ganada")}`
          }
          comparacion={{ tipo: "dias", actual: a.ciclo.dias, anterior: b.ciclo.dias }}
          mejorSiBaja
        />
      </div>
    </section>
  );
}

// ─── Embudo ─────────────────────────────────────────────────────────────────

function enlacePaso(paso: PasoEmbudo): string {
  if (paso === "Empresas identificadas") return rutas.empresas;
  if (paso === "Con contacto") return rutas.empresasPorEstado("Con contacto");
  return rutas.pipelinePorEtapa(paso);
}

function SeccionEmbudo({ embudo: e }: { embudo: Embudo }) {
  const max = Math.max(1, e.filas[0].cantidad);
  const base = e.filas[0].cantidad;
  return (
    <section aria-labelledby="titulo-embudo">
      <Encabezado
        id="titulo-embudo"
        titulo="Embudo completo"
        descripcion="Empresas identificadas en el periodo y hasta qué paso llegaron. Las que siguen abiertas aún pueden avanzar."
      />
      {base < MIN_PASO ? (
        <Vacio>
          {base === 0
            ? "No se identificaron empresas en este periodo."
            : `Solo ${plural(base, "empresa identificada", "empresas identificadas")} en este periodo.`}{" "}
          Hacen falta al menos {MIN_PASO} para calcular el paso entre etapas; prueba un periodo más largo.
        </Vacio>
      ) : (
        <ol className="space-y-1 rounded-lg border border-zinc-200 p-4">
          {e.filas.map((f, i) => {
            const caida = e.mayorCaida === i;
            return (
              <li key={f.paso}>
                <Link
                  href={enlacePaso(f.paso)}
                  className="group grid grid-cols-[9.5rem_1fr_2.5rem] items-center gap-3 rounded px-1 py-1 hover:bg-zinc-50 sm:grid-cols-[11rem_1fr_3rem]"
                  title={`${f.paso}: ${f.cantidad} · ver en ${f.paso === "Empresas identificadas" || f.paso === "Con contacto" ? "Empresas" : "Pipeline"}`}
                >
                  <span className="truncate text-sm text-zinc-700 group-hover:text-indigo-700 group-hover:underline">{f.paso}</span>
                  <span className="h-5 rounded-r bg-zinc-50">
                    <span
                      className="block h-full rounded-r"
                      style={{ width: `${(f.cantidad / max) * 100}%`, minWidth: f.cantidad > 0 ? 3 : 0, background: COLOR_LEADS }}
                    />
                  </span>
                  <span className="text-right text-sm font-medium tabular-nums text-zinc-900">{f.cantidad}</span>
                </Link>
                {f.pasan !== null && (
                  <p
                    className={`ml-[10.25rem] py-0.5 text-xs sm:ml-[11.75rem] ${caida ? "font-semibold" : "text-zinc-500"}`}
                    style={caida ? { color: COLOR_ALERTA } : undefined}
                  >
                    {caida && <span aria-hidden>▼ </span>}
                    {caida && "Mayor caída: "}
                    pasa {fmtPct.format(f.pasan)} al siguiente paso
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

// ─── Diagnóstico ────────────────────────────────────────────────────────────

function SeccionDiagnostico({ mensajes }: { mensajes: string[] }) {
  return (
    <section aria-labelledby="titulo-diagnostico">
      <Encabezado id="titulo-diagnostico" titulo="Diagnóstico" descripcion="Generado con reglas a partir de los datos del periodo." />
      {mensajes.length === 0 ? (
        <Vacio>Todavía no hay datos suficientes en el periodo para señalar un problema claro.</Vacio>
      ) : (
        <ul className="space-y-2">
          {mensajes.map((m) => (
            <li key={m} className="rounded-lg border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm text-zinc-900">
              {m}.
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ─── Por fuente ─────────────────────────────────────────────────────────────

function SeccionFuentes({ filas }: { filas: FilaFuente[] }) {
  return (
    <section aria-labelledby="titulo-fuentes">
      <Encabezado id="titulo-fuentes" titulo="Por fuente" descripcion="Qué canal trae mejores clientes. Leads creados y cierres dentro del periodo." />
      {filas.length === 0 ? (
        <Vacio>No hay leads ni cierres en este periodo.</Vacio>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 text-left text-xs font-medium text-zinc-600">
              <tr>
                <th scope="col" className="px-4 py-2">Fuente</th>
                <th scope="col" className="px-4 py-2 text-right">Leads</th>
                <th scope="col" className="px-4 py-2 text-right">Ganadas / cerradas</th>
                <th scope="col" className="px-4 py-2 text-right">Tasa de cierre</th>
                <th scope="col" className="px-4 py-2 text-right">Ingresos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filas.map((f) => {
                const cerradas = f.ganadas + f.perdidas;
                return (
                  <tr key={f.fuente}>
                    <th scope="row" className="px-4 py-2 text-left font-medium">
                      <Link href={rutas.pipelinePorFuente(f.fuente)} className="text-zinc-900 hover:text-indigo-700 hover:underline">
                        {f.fuente}
                      </Link>
                    </th>
                    <td className="px-4 py-2 text-right tabular-nums">{f.leads}</td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {f.ganadas} / {cerradas}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {f.tasaCierre === null ? (
                        <span className="text-zinc-400">—</span>
                      ) : (
                        <>
                          {fmtPct.format(f.tasaCierre)}
                          {cerradas < MIN_PASO && (
                            <span className="ml-1 text-xs text-zinc-500" title={`Menos de ${MIN_PASO} cierres: todavía no es concluyente`}>
                              (pocos cierres)
                            </span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right font-medium tabular-nums">{moneda(f.ingresos)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// ─── Tiempo en cada etapa ───────────────────────────────────────────────────

function SeccionTiempos({ tiempos: t }: { tiempos: TiempoEtapas }) {
  const max = Math.max(1, ...t.filas.map((f) => f.dias ?? 0));
  const hayDatos = t.filas.some((f) => f.casos > 0);
  return (
    <section aria-labelledby="titulo-tiempos">
      <Encabezado
        id="titulo-tiempos"
        titulo="Tiempo en cada etapa"
        descripcion={`Días promedio que pasa una oportunidad en cada etapa antes de avanzar o cerrarse${
          t.promedio !== null ? ` · promedio general: ${plural(Math.round(t.promedio), "día", "días")}` : ""
        }.`}
      />
      {!hayDatos ? (
        <Vacio>Ninguna oportunidad cambió de etapa en este periodo.</Vacio>
      ) : (
        <ul className="space-y-1 rounded-lg border border-zinc-200 p-4">
          {t.filas.map((f, i) => {
            const cuello = t.cuelloDeBotella === i;
            return (
              <li key={f.etapa}>
                <Link
                  href={rutas.pipelinePorEtapa(f.etapa)}
                  className="group grid grid-cols-[9.5rem_1fr_auto] items-center gap-3 rounded px-1 py-1 hover:bg-zinc-50 sm:grid-cols-[11rem_1fr_13rem]"
                  title={`${f.etapa}: ${f.dias === null ? "sin datos" : `${fmtNum.format(f.dias)} días`} · ${plural(f.casos, "caso")} · ver en Pipeline`}
                >
                  <span className="truncate text-sm text-zinc-700 group-hover:text-indigo-700 group-hover:underline">{f.etapa}</span>
                  <span className="h-5 rounded-r bg-zinc-50">
                    {f.dias !== null && (
                      <span
                        className="block h-full rounded-r"
                        style={{ width: `${(f.dias / max) * 100}%`, minWidth: 3, background: cuello ? COLOR_ALERTA : COLOR_LEADS }}
                      />
                    )}
                  </span>
                  <span className="text-right text-sm tabular-nums">
                    <span className="font-medium text-zinc-900">
                      {f.dias === null ? "—" : plural(Math.round(f.dias), "día", "días")}
                    </span>
                    <span className="text-xs text-zinc-500"> · {plural(f.casos, "caso")} · {f.ahora} ahora</span>
                  </span>
                </Link>
                {cuello && (
                  <p className="ml-[10.25rem] text-xs font-semibold sm:ml-[11.75rem]" style={{ color: COLOR_ALERTA }}>
                    <span aria-hidden>▲ </span>Cuello de botella: la etapa más lenta
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ─── Motivos de pérdida ─────────────────────────────────────────────────────

function SeccionMotivos({ filas }: { filas: FilaMotivo[] }) {
  const total = filas.reduce((s, f) => s + f.oportunidades, 0);
  const valorTotal = filas.reduce((s, f) => s + f.valor, 0);
  return (
    <section aria-labelledby="titulo-motivos">
      <Encabezado
        id="titulo-motivos"
        titulo="Motivos de pérdida"
        descripcion={
          total > 0
            ? `${plural(total, "oportunidad perdida", "oportunidades perdidas")} en el periodo · ${moneda(valorTotal)} en total.`
            : "Oportunidades perdidas en el periodo."
        }
      />
      {filas.length === 0 ? (
        <Vacio>No se perdió ninguna oportunidad en este periodo.</Vacio>
      ) : (
        <ol className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
          {filas.map((f, i) => (
            <li key={f.motivo}>
              <Link
                href={rutas.pipelinePorMotivo(f.motivo)}
                className="group flex items-center gap-4 px-4 py-2.5 hover:bg-zinc-50"
              >
                <span className="w-5 text-sm tabular-nums text-zinc-400">{i + 1}</span>
                <span className="flex-1 text-sm font-medium text-zinc-900 group-hover:text-indigo-700 group-hover:underline">
                  {f.motivo}
                </span>
                <span className="text-sm tabular-nums text-zinc-700">{plural(f.oportunidades, "oportunidad", "oportunidades")}</span>
                <span className="w-28 text-right text-sm font-medium tabular-nums text-zinc-900">{moneda(f.valor)}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

// ─── Tendencia ──────────────────────────────────────────────────────────────

function SeccionTendencia({ meses }: { meses: MesTendencia[] }) {
  const max = Math.max(1, ...meses.flatMap((m) => [m.leads, m.ganadas]));
  const ALTO = 160;
  return (
    <section aria-labelledby="titulo-tendencia">
      <Encabezado
        id="titulo-tendencia"
        titulo="Tendencia"
        descripcion="Leads nuevos y oportunidades ganadas por mes, últimos 6 meses (no depende del periodo)."
        accion={
          <div className="flex items-center gap-4 text-xs text-zinc-600">
            <Leyenda color={COLOR_LEADS} texto="Leads nuevos" />
            <Leyenda color={COLOR_GANADAS} texto="Ganadas" />
          </div>
        }
      />
      <div className="rounded-lg border border-zinc-200 p-4">
        <div className="grid grid-cols-6 gap-2" aria-hidden>
          {meses.map((m) => (
            <div key={m.mes} className="flex flex-col items-center" title={`${m.mes}: ${m.leads} leads · ${m.ganadas} ganadas`}>
              <div className="flex items-end gap-0.5 border-b border-zinc-200" style={{ height: ALTO + 18 }}>
                {[
                  { n: m.leads, color: COLOR_LEADS },
                  { n: m.ganadas, color: COLOR_GANADAS },
                ].map((b, i) => (
                  <div key={i} className="flex w-6 flex-col items-center justify-end sm:w-8">
                    <span className="mb-0.5 text-xs tabular-nums text-zinc-700">{b.n}</span>
                    <span
                      className="block w-full rounded-t"
                      style={{ height: (b.n / max) * ALTO, minHeight: b.n > 0 ? 2 : 0, background: b.color }}
                    />
                  </div>
                ))}
              </div>
              <span className="mt-1.5 text-xs text-zinc-600">{etiquetaMes(m.mes, meses.indexOf(m))}</span>
            </div>
          ))}
        </div>
        <table className="sr-only">
          <caption>Leads nuevos y ganadas por mes</caption>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col">Leads nuevos</th>
              <th scope="col">Ganadas</th>
            </tr>
          </thead>
          <tbody>
            {meses.map((m, i) => (
              <tr key={m.mes}>
                <th scope="row">{etiquetaMes(m.mes, i)}</th>
                <td>{m.leads}</td>
                <td>{m.ganadas}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Leyenda({ color, texto }: { color: string; texto: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="size-2.5 rounded-sm" style={{ background: color }} />
      {texto}
    </span>
  );
}

// ─── Disciplina de seguimiento ──────────────────────────────────────────────

function SeccionDisciplina({ datos }: { datos: Datos }) {
  const d = disciplina(datos, HOY);
  return (
    <section aria-labelledby="titulo-disciplina">
      <Encabezado
        id="titulo-disciplina"
        titulo="Disciplina de seguimiento"
        descripcion="Situación de hoy, sin importar el periodo."
        accion={
          <Link href={rutas.hoy} className="text-sm font-medium text-indigo-700 hover:underline">
            Ir a Hoy →
          </Link>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href={rutas.hoy} className="rounded-lg border border-zinc-200 p-4 hover:border-indigo-300 hover:bg-zinc-50">
          <h3 className="text-sm font-medium text-zinc-600">Tareas vencidas</h3>
          <p className={`text-2xl font-semibold tabular-nums ${d.tareasVencidas > 0 ? "text-red-700" : "text-zinc-900"}`}>
            {d.tareasVencidas}
          </p>
          <p className="text-xs text-zinc-500">{d.tareasVencidas === 0 ? "Vas al día." : "Ciérralas o posponlas desde Hoy."}</p>
        </Link>
        <Link href={`${rutas.hoy}#sin-proximo-paso`} className="rounded-lg border border-zinc-200 p-4 hover:border-indigo-300 hover:bg-zinc-50">
          <h3 className="text-sm font-medium text-zinc-600">Oportunidades sin próximo paso</h3>
          <p className={`text-2xl font-semibold tabular-nums ${d.sinProximoPaso > 0 ? "text-red-700" : "text-zinc-900"}`}>
            {d.sinProximoPaso}
          </p>
          <p className="text-xs text-zinc-500">
            {d.sinProximoPaso === 0
              ? "Todas tienen una tarea pendiente."
              : `${moneda(d.valorSinProximoPaso)} en riesgo de enfriarse.`}
          </p>
        </Link>
      </div>
    </section>
  );
}

// ─── Piezas comunes ─────────────────────────────────────────────────────────

function Encabezado({
  id,
  titulo,
  descripcion,
  accion,
}: {
  id: string;
  titulo: string;
  descripcion?: string;
  accion?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 id={id} className="text-lg font-semibold text-zinc-900">
          {titulo}
        </h2>
        {descripcion && <p className="text-sm text-zinc-500">{descripcion}</p>}
      </div>
      {accion}
    </div>
  );
}

function Vacio({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-600">{children}</p>
  );
}

// ─── Estados de carga y error ─────────────────────────────────────────────

export function CargandoMetricas() {
  return (
    <Contenedor>
      <div aria-busy="true" aria-live="polite" className="space-y-10">
        <span className="sr-only">Cargando métricas…</span>
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <div className="h-7 w-32 animate-pulse rounded bg-zinc-200" />
            <div className="h-4 w-72 max-w-full animate-pulse rounded bg-zinc-100" />
          </div>
          <div className="h-9 w-80 animate-pulse rounded bg-zinc-100" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="space-y-2 rounded-lg border border-zinc-200 p-4">
              <div className="h-4 w-24 animate-pulse rounded bg-zinc-100" />
              <div className="h-7 w-20 animate-pulse rounded bg-zinc-200" />
              <div className="h-3 w-32 animate-pulse rounded bg-zinc-100" />
            </div>
          ))}
        </div>
        <div className="space-y-2 rounded-lg border border-zinc-200 p-4">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="h-5 animate-pulse rounded bg-zinc-100" style={{ width: `${100 - i * 12}%` }} />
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
        <h1 className="text-lg font-semibold text-red-900">No pudimos cargar tus métricas</h1>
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
