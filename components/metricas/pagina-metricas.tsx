"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HOY, config } from "@/lib/datos";
import { fechaDiaMes, moneda, plural } from "@/lib/formato";
import {
  MINIMO_PARA_TASA,
  PERIODOS,
  calcularDisciplina,
  calcularEmbudo,
  calcularIndicadores,
  calcularMotivos,
  calcularPeriodo,
  calcularPorFuente,
  calcularTendencia,
  calcularTiempos,
  cuelloDeBotella,
  enlacePipeline,
  esClavePeriodo,
  generarDiagnostico,
  type ClavePeriodo,
  type Embudo,
  type FilaFuente,
  type FilaMotivo,
  type Indicadores,
  type Periodo,
  type Rango,
  type Tasa,
  type TiempoEtapa,
} from "@/lib/metricas";
import { reintentarCarga, restablecerDatos, useEstadoDatos, type Datos } from "@/lib/store";
import { Tendencia } from "./tendencia";

const PERIODO_POR_DEFECTO: ClavePeriodo = "3m";
/** Color de serie única (embudo, tiempos, motivos). */
export const COLOR_SERIE = "#257de0";

export function PaginaMetricas() {
  const estado = useEstadoDatos();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const valor = params.get("periodo");
  const clave: ClavePeriodo = esClavePeriodo(valor) ? valor : PERIODO_POR_DEFECTO;
  const periodo = calcularPeriodo(clave, HOY);

  function cambiarPeriodo(c: ClavePeriodo) {
    const p = new URLSearchParams(params.toString());
    p.set("periodo", c);
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Métricas</h1>
          <p className="mt-1 text-sm text-slate-600">
            {textoRango(periodo.actual)} · comparado con {textoRango(periodo.anterior)}
          </p>
        </div>
        <SelectorPeriodo actual={clave} onCambio={cambiarPeriodo} />
      </header>

      {estado.estado === "cargando" && <Cargando />}
      {estado.estado === "error" && <ErrorCarga mensaje={estado.mensaje} />}
      {estado.estado === "listo" && <Contenido datos={estado.datos} periodo={periodo} />}
    </div>
  );
}

function textoRango(r: Rango): string {
  return `${fechaDiaMes(r.inicio)} – ${fechaDiaMes(r.fin)}`;
}

function SelectorPeriodo({ actual, onCambio }: { actual: ClavePeriodo; onCambio: (c: ClavePeriodo) => void }) {
  return (
    <div role="radiogroup" aria-label="Periodo" className="inline-flex rounded-md border border-slate-300 bg-white p-0.5 shadow-xs">
      {PERIODOS.map((p) => {
        const activo = p.clave === actual;
        return (
          <button
            key={p.clave}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => onCambio(p.clave)}
            className={`rounded px-3 py-1.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-indigo-600 ${
              activo ? "bg-indigo-600 text-white" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            {p.etiqueta}
          </button>
        );
      })}
    </div>
  );
}

function Contenido({ datos, periodo }: { datos: Datos; periodo: Periodo }) {
  const actual = calcularIndicadores(datos, periodo.actual, HOY);
  const anterior = calcularIndicadores(datos, periodo.anterior, HOY);
  const embudo = calcularEmbudo(datos, periodo.actual);
  const tiempos = calcularTiempos(datos, periodo.actual, HOY);
  const fuentes = calcularPorFuente(datos, periodo.actual);
  const motivos = calcularMotivos(datos, periodo.actual);
  const diagnostico = generarDiagnostico(embudo, tiempos, fuentes);

  return (
    <>
      <AvisoDatosInsuficientes indicadores={actual} />
      <BloqueIndicadores actual={actual} anterior={anterior} periodo={periodo} />
      <BloqueEmbudo embudo={embudo} />
      <BloqueDiagnostico mensajes={diagnostico} embudo={embudo} />
      <div className="grid gap-8 lg:grid-cols-2">
        <BloqueFuentes filas={fuentes} />
        <BloqueTiempos tiempos={tiempos} />
      </div>
      <BloqueMotivos filas={motivos} />
      <Tendencia meses={calcularTendencia(datos, HOY)} />
      <BloqueDisciplina datos={datos} />
    </>
  );
}

/* ---------- Componentes comunes ---------- */

function Seccion({
  id,
  titulo,
  descripcion,
  children,
  accion,
}: {
  id: string;
  titulo: string;
  descripcion?: string;
  children: React.ReactNode;
  accion?: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-5 py-3">
        <div>
          <h2 id={id} className="text-base font-semibold text-slate-900">
            {titulo}
          </h2>
          {descripcion && <p className="text-xs text-slate-500">{descripcion}</p>}
        </div>
        {accion}
      </div>
      {children}
    </section>
  );
}

function pct(x: number): string {
  return `${Math.round(x * 100)}%`;
}

function faltan(t: Tasa): number {
  return Math.max(0, MINIMO_PARA_TASA - t.base);
}

/* ---------- Estado: datos insuficientes ---------- */

function AvisoDatosInsuficientes({ indicadores }: { indicadores: Indicadores }) {
  const { cierre, respuesta } = indicadores;
  const partes: string[] = [];
  if (cierre.valor === null) {
    partes.push(
      `la tasa de cierre necesita ${MINIMO_PARA_TASA} oportunidades cerradas (ganadas o perdidas) y hay ${cierre.base}: faltan ${faltan(cierre)}`,
    );
  }
  if (respuesta.valor === null) {
    partes.push(
      `la tasa de respuesta necesita ${MINIMO_PARA_TASA} oportunidades contactadas y hay ${respuesta.base}: faltan ${faltan(respuesta)}`,
    );
  }
  if (!partes.length) return null;
  return (
    <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
      <p className="font-semibold">Sin datos suficientes en este periodo</p>
      <p className="mt-1">
        Para que las tasas sean confiables, {partes.join("; ")}. Prueba con un periodo más largo.
      </p>
    </div>
  );
}

/* ---------- 1. Indicadores ---------- */

type Tono = "bien" | "mal" | "neutro";

interface Variacion {
  texto: string;
  tono: Tono;
  direccion: "sube" | "baja" | "igual";
}

function variacion(diff: number, texto: string, menorEsMejor = false): Variacion {
  const direccion = diff > 0 ? "sube" : diff < 0 ? "baja" : "igual";
  let tono: Tono = "neutro";
  if (diff !== 0) tono = (diff > 0) !== menorEsMejor ? "bien" : "mal";
  return { texto, tono, direccion };
}

function varConteo(act: number, ant: number, fmt: (n: number) => string = String): Variacion {
  const diff = act - ant;
  if (diff === 0) return variacion(0, "Sin cambio");
  const signo = diff > 0 ? "+" : "−";
  const rel = ant > 0 ? ` (${signo}${Math.round((Math.abs(diff) / ant) * 100)}%)` : "";
  return variacion(diff, `${signo}${fmt(Math.abs(diff))}${rel}`);
}

function varTasa(act: Tasa, ant: Tasa): Variacion | null {
  if (act.valor === null || ant.valor === null) return null;
  const puntos = Math.round((act.valor - ant.valor) * 100);
  if (puntos === 0) return variacion(0, "Sin cambio");
  return variacion(puntos, `${puntos > 0 ? "+" : "−"}${Math.abs(puntos)} pts`);
}

function varDias(act: number | null, ant: number | null): Variacion | null {
  if (act === null || ant === null) return null;
  const diff = Math.round(act) - Math.round(ant);
  if (diff === 0) return variacion(0, "Sin cambio");
  return variacion(diff, `${diff > 0 ? "+" : "−"}${plural(Math.abs(diff), "día", "días")}`, true);
}

function BloqueIndicadores({ actual: a, anterior: b, periodo }: { actual: Indicadores; anterior: Indicadores; periodo: Periodo }) {
  const meta = config.metaMensualIngresos * periodo.mesesMeta;
  const avanceMeta = meta > 0 ? a.ingresos / meta : 0;
  const nombreMeta = periodo.mesesMeta === 1 ? "meta mensual" : periodo.mesesMeta === 12 ? "meta anual" : `meta de ${periodo.mesesMeta} meses`;

  return (
    <section aria-labelledby="titulo-indicadores">
      <h2 id="titulo-indicadores" className="sr-only">
        Indicadores principales
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Indicador titulo="Empresas identificadas" valor={String(a.empresas)} variacion={varConteo(a.empresas, b.empresas)} />
        <Indicador
          titulo="Leads nuevos"
          valor={String(a.leads)}
          detalle="Oportunidades creadas"
          variacion={varConteo(a.leads, b.leads)}
        />
        <Indicador
          titulo="Tasa de respuesta"
          valor={a.respuesta.valor === null ? "—" : pct(a.respuesta.valor)}
          detalle={
            a.respuesta.valor === null
              ? `Faltan ${faltan(a.respuesta)} contactadas para calcularla`
              : `${a.respuesta.exitos} de ${a.respuesta.base} contactadas llegaron a Conversación`
          }
          variacion={varTasa(a.respuesta, b.respuesta)}
        />
        <Indicador
          titulo="Tasa de cierre"
          valor={a.cierre.valor === null ? "—" : pct(a.cierre.valor)}
          detalle={
            a.cierre.valor === null
              ? `Faltan ${faltan(a.cierre)} cerradas para calcularla`
              : `${a.cierre.exitos} ganadas de ${a.cierre.base} cerradas`
          }
          variacion={varTasa(a.cierre, b.cierre)}
        />
        <Indicador
          titulo="Ingresos ganados"
          valor={moneda(a.ingresos)}
          detalle={`${pct(avanceMeta)} de la ${nombreMeta} (${moneda(meta)})`}
          variacion={varConteo(a.ingresos, b.ingresos, moneda)}
        >
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label={`Avance de la ${nombreMeta}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(avanceMeta * 100)}
          >
            <div className="h-full rounded-full" style={{ width: `${Math.min(100, avanceMeta * 100)}%`, backgroundColor: COLOR_SERIE }} />
          </div>
        </Indicador>
        <Indicador
          titulo="Pipeline abierto"
          valor={moneda(a.pipelineTotal)}
          detalle={`${moneda(a.pipelinePonderado)} ponderado · ${plural(a.pipelineAbiertas, "oportunidad", "oportunidades")}`}
          variacion={varConteo(a.pipelineTotal, b.pipelineTotal, moneda)}
          notaVariacion="al cierre de cada periodo"
        />
        <Indicador
          titulo="Ciclo de venta"
          valor={a.ciclo === null ? "—" : plural(Math.round(a.ciclo), "día", "días")}
          detalle={
            a.ciclo === null
              ? "Sin oportunidades ganadas en el periodo"
              : `Promedio de creación a ganada (${plural(a.ganadas, "ganada", "ganadas")})`
          }
          variacion={varDias(a.ciclo, b.ciclo)}
        />
      </div>
    </section>
  );
}

const ESTILO_TONO: Record<Tono, string> = {
  bien: "text-emerald-700",
  mal: "text-red-700",
  neutro: "text-slate-500",
};

const FLECHA = { sube: "▲", baja: "▼", igual: "■" } as const;

function Indicador({
  titulo,
  valor,
  detalle,
  variacion: v,
  notaVariacion,
  children,
}: {
  titulo: string;
  valor: string;
  detalle?: string;
  variacion: Variacion | null;
  notaVariacion?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs font-medium text-slate-500">{titulo}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{valor}</p>
      {detalle && <p className="mt-0.5 text-xs text-slate-500">{detalle}</p>}
      {children}
      <p className={`mt-2 text-xs ${v ? ESTILO_TONO[v.tono] : "text-slate-400"}`}>
        {v ? (
          <>
            <span aria-hidden className="mr-1 text-[10px]">
              {FLECHA[v.direccion]}
            </span>
            <span className="font-medium">{v.texto}</span>
            <span className="text-slate-500"> vs. periodo anterior{notaVariacion ? `, ${notaVariacion}` : ""}</span>
          </>
        ) : (
          "Sin comparación: faltan datos en algún periodo"
        )}
      </p>
    </div>
  );
}

/* ---------- 2. Embudo ---------- */

function BloqueEmbudo({ embudo }: { embudo: Embudo }) {
  const max = Math.max(1, ...embudo.pasos.map((p) => p.n));
  const vacio = embudo.pasos[0].n === 0;

  return (
    <Seccion
      id="titulo-embudo"
      titulo="Embudo completo"
      descripcion="Empresas identificadas en el periodo y hasta dónde llegaron sus oportunidades. Las abiertas aún pueden avanzar."
    >
      {vacio ? (
        <p className="px-5 py-6 text-center text-sm text-slate-500">
          No se identificaron empresas en este periodo, así que no hay embudo que medir. Prueba con un periodo más largo.
        </p>
      ) : (
        <ol className="px-5 py-3">
          {embudo.pasos.map((p, i) => {
            const caida = embudo.mayorCaida === i;
            return (
              <li key={p.etiqueta}>
                <Link
                  href={p.href}
                  className="group grid grid-cols-[9rem_1fr_6rem] items-center gap-3 rounded-md px-2 py-1.5 hover:bg-slate-50 sm:grid-cols-[11rem_1fr_7rem]"
                  title={`Ver ${p.etiqueta.toLowerCase()} en ${p.href.startsWith("/empresas") ? "Empresas" : "Pipeline"}`}
                >
                  <span className="text-sm font-medium text-slate-800 group-hover:text-indigo-700 group-hover:underline">
                    {p.etiqueta}
                  </span>
                  <span className="h-5 rounded-r bg-slate-50">
                    <span
                      className="block h-full rounded-r"
                      style={{ width: `${Math.max(p.n > 0 ? 1.5 : 0, (p.n / max) * 100)}%`, backgroundColor: COLOR_SERIE }}
                    />
                  </span>
                  <span className="text-right text-sm tabular-nums text-slate-900">
                    {p.n} <span className="text-xs text-slate-500">{p.unidad === "empresas" ? "emp." : "opp."}</span>
                  </span>
                </Link>
                {p.pasaAlSiguiente !== null && (
                  <p
                    className={`ml-2 flex items-center gap-1.5 py-0.5 pl-[9rem] text-xs sm:pl-[11rem] ${
                      caida ? "font-semibold text-red-700" : "text-slate-500"
                    }`}
                  >
                    <span aria-hidden>↓</span>
                    pasa {pct(p.pasaAlSiguiente)}
                    {caida && (
                      <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">
                        <span aria-hidden>⚠ </span>Mayor caída
                      </span>
                    )}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </Seccion>
  );
}

/* ---------- 3. Diagnóstico ---------- */

function BloqueDiagnostico({ mensajes, embudo }: { mensajes: string[]; embudo: Embudo }) {
  return (
    <Seccion id="titulo-diagnostico" titulo="Diagnóstico" descripcion="Generado con reglas a partir de los datos del periodo.">
      {mensajes.length ? (
        <ul className="space-y-2 px-5 py-4">
          {mensajes.map((m) => (
            <li key={m} className="flex gap-2 text-sm text-slate-800">
              <span aria-hidden className="mt-0.5 text-indigo-600">
                ●
              </span>
              {m}.
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 py-4 text-sm text-slate-500">
          {embudo.pasos[0].n < MINIMO_PARA_TASA
            ? `Aún no hay suficientes datos para un diagnóstico: hacen falta al menos ${MINIMO_PARA_TASA} empresas identificadas en el periodo (hay ${embudo.pasos[0].n}).`
            : "No se detectaron caídas, cuellos de botella ni diferencias marcadas entre fuentes en este periodo."}
        </p>
      )}
    </Seccion>
  );
}

/* ---------- 4. Por fuente ---------- */

function BloqueFuentes({ filas }: { filas: FilaFuente[] }) {
  return (
    <Seccion id="titulo-fuentes" titulo="Por fuente" descripcion="Qué canal trae mejores clientes.">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500">
              <th className="px-5 py-2 font-medium">Fuente</th>
              <th className="px-2 py-2 text-right font-medium">Leads</th>
              <th className="px-2 py-2 text-right font-medium">Tasa de cierre</th>
              <th className="px-5 py-2 text-right font-medium">Ingresos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filas.map((f) => (
              <tr key={f.fuente} className="hover:bg-slate-50">
                <td className="px-5 py-2">
                  <Link href={enlacePipeline({ fuente: f.fuente })} className="font-medium text-slate-800 hover:text-indigo-700 hover:underline">
                    {f.fuente}
                  </Link>
                </td>
                <td className="px-2 py-2 text-right tabular-nums text-slate-700">{f.leads}</td>
                <td className="px-2 py-2 text-right tabular-nums text-slate-700">
                  {f.tasaCierre === null ? (
                    <span className="text-slate-400">—</span>
                  ) : (
                    <span title={`${f.ganadas} ganadas de ${f.cerradas} cerradas`}>
                      {pct(f.tasaCierre)} <span className="text-xs text-slate-400">({f.ganadas}/{f.cerradas})</span>
                    </span>
                  )}
                </td>
                <td className="px-5 py-2 text-right tabular-nums text-slate-900">{moneda(f.ingresos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Seccion>
  );
}

/* ---------- 5. Tiempo en cada etapa ---------- */

function BloqueTiempos({ tiempos }: { tiempos: TiempoEtapa[] }) {
  const max = Math.max(1, ...tiempos.map((t) => t.promedio ?? 0));
  const cuello = cuelloDeBotella(tiempos);
  return (
    <Seccion id="titulo-tiempos" titulo="Tiempo en cada etapa" descripcion="Días promedio por etapa. Incluye las que siguen ahí hoy.">
      <ul className="space-y-1 px-5 py-3">
        {tiempos.map((t) => {
          const esCuello = cuello?.etapa === t.etapa;
          return (
            <li key={t.etapa}>
              <Link
                href={enlacePipeline({ etapa: t.etapa })}
                className="group grid grid-cols-[8.5rem_1fr_4.5rem] items-center gap-3 rounded-md px-2 py-1.5 hover:bg-slate-50"
                title={t.n ? `${plural(t.n, "oportunidad", "oportunidades")}, ${t.enCurso} aún en la etapa` : "Sin oportunidades en el periodo"}
              >
                <span className="text-sm text-slate-800 group-hover:text-indigo-700 group-hover:underline">{t.etapa}</span>
                <span className="h-4">
                  {t.promedio !== null && (
                    <span
                      className="block h-full rounded-r"
                      style={{ width: `${Math.max(1.5, (t.promedio / max) * 100)}%`, backgroundColor: COLOR_SERIE }}
                    />
                  )}
                </span>
                <span className={`text-right text-sm tabular-nums ${esCuello ? "font-semibold text-red-700" : "text-slate-900"}`}>
                  {t.promedio === null ? <span className="text-slate-400">—</span> : plural(Math.round(t.promedio), "día", "días")}
                </span>
              </Link>
              {esCuello && (
                <p className="pl-[9rem] text-xs font-semibold text-red-700">
                  <span aria-hidden>⚠ </span>Cuello de botella
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Seccion>
  );
}

/* ---------- 6. Motivos de pérdida ---------- */

function BloqueMotivos({ filas }: { filas: FilaMotivo[] }) {
  const max = Math.max(1, ...filas.map((f) => f.n));
  const total = filas.reduce((s, f) => s + f.valor, 0);
  return (
    <Seccion
      id="titulo-motivos"
      titulo="Motivos de pérdida"
      descripcion={filas.length ? `${moneda(total)} perdidos en el periodo` : undefined}
    >
      {filas.length === 0 ? (
        <p className="px-5 py-6 text-center text-sm text-slate-500">No se perdieron oportunidades en este periodo.</p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {filas.map((f, i) => (
            <li key={f.motivo}>
              <Link
                href={enlacePipeline({ estado: "perdida", motivo: f.motivo })}
                className="group grid grid-cols-[1.5rem_11rem_1fr_7rem] items-center gap-3 px-5 py-2 hover:bg-slate-50"
              >
                <span className="text-xs tabular-nums text-slate-400">{i + 1}</span>
                <span className="text-sm font-medium text-slate-800 group-hover:text-indigo-700 group-hover:underline">{f.motivo}</span>
                <span className="flex items-center gap-2">
                  <span className="h-3 rounded-r" style={{ width: `${(f.n / max) * 100}%`, backgroundColor: COLOR_SERIE }} />
                  <span className="shrink-0 text-xs tabular-nums text-slate-600">{plural(f.n, "oportunidad", "oportunidades")}</span>
                </span>
                <span className="text-right text-sm tabular-nums text-slate-900">{moneda(f.valor)}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </Seccion>
  );
}

/* ---------- 8. Disciplina ---------- */

function BloqueDisciplina({ datos }: { datos: Datos }) {
  const d = calcularDisciplina(datos, HOY);
  const alDia = d.vencidas === 0 && d.sinProximoPaso === 0;
  return (
    <Seccion
      id="titulo-disciplina"
      titulo="Disciplina de seguimiento"
      descripcion="Al día de hoy, sin importar el periodo."
      accion={
        <Link href="/" className="text-sm font-medium text-indigo-700 hover:underline">
          Ir a Hoy
        </Link>
      }
    >
      {alDia ? (
        <p className="px-5 py-4 text-sm text-slate-600">
          <span aria-hidden className="text-emerald-700">✓ </span>Sin tareas vencidas y todas las oportunidades tienen próximo paso.
        </p>
      ) : (
        <div className="grid gap-px bg-slate-100 sm:grid-cols-2">
          <Link href="/" className="bg-white px-5 py-4 hover:bg-slate-50">
            <p className={`text-2xl font-semibold ${d.vencidas ? "text-red-700" : "text-slate-900"}`}>{d.vencidas}</p>
            <p className="text-sm text-slate-600">{d.vencidas === 1 ? "Tarea vencida" : "Tareas vencidas"}</p>
          </Link>
          <Link href="/#sin-proximo-paso" className="bg-white px-5 py-4 hover:bg-slate-50">
            <p className={`text-2xl font-semibold ${d.sinProximoPaso ? "text-amber-700" : "text-slate-900"}`}>{d.sinProximoPaso}</p>
            <p className="text-sm text-slate-600">
              {d.sinProximoPaso === 1 ? "Oportunidad sin próximo paso" : "Oportunidades sin próximo paso"}
              {d.sinProximoPaso > 0 && <span className="text-slate-500"> · {moneda(d.valorSinProximoPaso)}</span>}
            </p>
          </Link>
        </div>
      )}
    </Seccion>
  );
}

/* ---------- Estados ---------- */

function Cargando() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Cargando métricas">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="animate-pulse rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-3 h-6 w-20 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-32 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      {[7, 3].map((filas, i) => (
        <div key={i} className="animate-pulse rounded-xl border border-slate-200 bg-white p-5">
          <div className="h-4 w-40 rounded bg-slate-200" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: filas }, (_, j) => (
              <div key={j} className="flex items-center gap-3">
                <div className="h-3 w-28 rounded bg-slate-200" />
                <div className="h-4 rounded bg-slate-100" style={{ width: `${70 - j * 8}%` }} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ErrorCarga({ mensaje }: { mensaje: string }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6">
      <h2 className="text-base font-semibold text-red-900">No se pudieron calcular las métricas</h2>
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
