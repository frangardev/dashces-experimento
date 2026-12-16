"use client";

import Link from "next/link";
import { useId, useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ChartNoAxesColumn,
  CircleCheck,
  Lightbulb,
  TriangleExclamationPoint,
} from "lucide-react";
import {
  Button,
  Card,
  CardFooter,
  CardHeader,
  ChartLegend,
  EmptyState,
  FunnelChart,
  PageHeader,
  RecordTable,
  SegmentedControl,
  StatCard,
  TextureDefs,
  formatAmount,
  formatCount,
  textureFill,
  textureFor,
  type StatTrend,
} from "@dashces/ui";
import { useCrm, type DatosCrm } from "@/lib/crm";
import { oportunidadesSinProximoPaso } from "@/lib/hoy";
import {
  MINIMO_CERRADAS,
  MINIMO_CONTACTADAS,
  OPCIONES_PERIODO,
  calcularEmbudo,
  calcularIndicadores,
  calcularMotivos,
  calcularPeriodo,
  calcularPorFuente,
  calcularTendencia,
  calcularTiempoPorEtapa,
  enlaceFuente,
  enlaceMotivo,
  generarDiagnostico,
  type ClavePeriodo,
  type Embudo,
  type FilaFuente,
  type FilaMotivo,
  type FilaTiempo,
  type Indicadores,
  type MesTendencia,
  type Periodo,
  type Tasa,
  type TiempoPorEtapa,
} from "@/lib/metricas";
import { EnlaceBoton, claseEnlace } from "@/components/EnlaceBoton";

// ---------------------------------------------------------------------------
// Formato

const formatoPorcentaje = new Intl.NumberFormat("es-MX", { style: "percent", maximumFractionDigits: 0 });
const porcentaje = (v: number) => formatoPorcentaje.format(v);
const MENOS = "−";

function plural(n: number, singular: string, varios: string): string {
  return `${formatCount(n)} ${n === 1 ? singular : varios}`;
}

function conSigno(n: number, texto: string): string {
  if (n > 0) return `+${texto}`;
  if (n < 0) return `${MENOS}${texto}`;
  return texto;
}

type TipoValor = "conteo" | "monto" | "dias" | "tasa";

/**
 * Variación contra el periodo anterior, lista para `StatCard`.
 * Conteos, montos y días en porcentaje (o en absoluto si antes había 0); tasas en puntos.
 */
function variacion(
  actual: number | null,
  anterior: number | null,
  tipo: TipoValor,
  referencia: string,
  menorEsMejor = false,
): StatTrend | undefined {
  if (actual === null) return undefined;
  if (anterior === null) {
    return { direction: "flat", sentiment: "neutral", label: `Sin dato para comparar (${referencia})` };
  }
  const diferencia = actual - anterior;
  const direction = diferencia > 0 ? "up" : diferencia < 0 ? "down" : "flat";
  const sentiment =
    direction === "flat" ? "neutral" : (direction === "up") !== menorEsMejor ? "positive" : "negative";

  let texto: string;
  if (diferencia === 0) {
    texto = "Igual";
  } else if (tipo === "tasa") {
    const puntos = Math.round(Math.abs(diferencia) * 100);
    texto = conSigno(diferencia, `${puntos} ${puntos === 1 ? "pt" : "pts"}`);
  } else if (anterior === 0) {
    const absoluto =
      tipo === "monto" ? formatAmount(Math.abs(diferencia)) : tipo === "dias" ? `${Math.abs(diferencia)} días` : formatCount(Math.abs(diferencia));
    texto = conSigno(diferencia, absoluto);
  } else {
    texto = conSigno(diferencia, porcentaje(Math.abs(diferencia) / anterior));
  }
  return { direction, sentiment, label: `${texto} vs. ${referencia}` };
}

// ---------------------------------------------------------------------------
// Página

export function PaginaMetricas() {
  const { carga, reintentar } = useCrm();
  const [clave, setClave] = useState<ClavePeriodo>("mes");

  const selector = (
    <SegmentedControl<ClavePeriodo>
      aria-label="Periodo"
      options={OPCIONES_PERIODO.map((o) => ({ ...o, disabled: carga.estado !== "listo" }))}
      value={clave}
      onValueChange={setClave}
    />
  );

  if (carga.estado === "cargando") {
    return (
      <>
        <PageHeader title="Métricas" description="Calculando tus métricas…" actions={selector} />
        <Cargando />
      </>
    );
  }

  if (carga.estado === "error") {
    return (
      <>
        <PageHeader title="Métricas" actions={selector} />
        <Card>
          <EmptyState
            role="alert"
            icon={TriangleExclamationPoint}
            title="No se pudieron cargar tus métricas"
            description="Revisa tu conexión y vuelve a intentarlo. Tus cambios guardados en este navegador no se perdieron."
            action={<Button onClick={reintentar}>Reintentar</Button>}
          />
        </Card>
      </>
    );
  }

  return <ContenidoMetricas datos={carga.datos} clave={clave} onCambiarPeriodo={setClave} selector={selector} />;
}

function ContenidoMetricas({
  datos,
  clave,
  onCambiarPeriodo,
  selector,
}: {
  datos: DatosCrm;
  clave: ClavePeriodo;
  onCambiarPeriodo: (clave: ClavePeriodo) => void;
  selector: ReactNode;
}) {
  const { config, hoy } = useCrm();
  const periodo = useMemo(() => calcularPeriodo(clave, hoy), [clave, hoy]);

  const calculos = useMemo(() => {
    const actual = calcularIndicadores(datos, periodo.actual, periodo.meses, config, hoy);
    const anterior = calcularIndicadores(datos, periodo.anterior, periodo.meses, config, hoy);
    const embudo = calcularEmbudo(datos, periodo.actual);
    const fuentes = calcularPorFuente(datos, periodo.actual, config);
    const tiempos = calcularTiempoPorEtapa(datos, periodo.actual, hoy);
    return {
      actual,
      anterior,
      embudo,
      fuentes,
      tiempos,
      diagnostico: generarDiagnostico(embudo, tiempos, fuentes),
      motivos: calcularMotivos(datos, periodo.actual),
    };
  }, [datos, periodo, config, hoy]);
  const tendencia = useMemo(() => calcularTendencia(datos, hoy), [datos, hoy]);
  const disciplina = useMemo(
    () => ({
      vencidas: datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento < hoy).length,
      sinPaso: oportunidadesSinProximoPaso(datos, hoy).length,
    }),
    [datos, hoy],
  );

  const { actual } = calculos;
  const descripcion = `${periodo.descripcion} · ${plural(actual.leadsNuevos, "lead nuevo", "leads nuevos")} · ${plural(
    actual.cierre.total,
    "cerrada",
    "cerradas",
  )}`;

  return (
    <>
      <PageHeader title="Métricas" description={descripcion} actions={selector} />
      <div className="flex flex-col gap-widget">
        <AvisoDatosInsuficientes indicadores={actual} periodo={periodo} onCambiarPeriodo={onCambiarPeriodo} />
        <BloqueIndicadores actual={actual} anterior={calculos.anterior} periodo={periodo} />
        <BloqueEmbudo embudo={calculos.embudo} />
        <BloqueDiagnostico mensajes={calculos.diagnostico} />
        <BloqueFuentes filas={calculos.fuentes} />
        <div className="grid gap-widget lg:grid-cols-2">
          <BloqueTiempos tiempos={calculos.tiempos} />
          <BloqueMotivos filas={calculos.motivos} />
        </div>
        <BloqueTendencia meses={tendencia} />
        <BloqueDisciplina vencidas={disciplina.vencidas} sinPaso={disciplina.sinPaso} />
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Sin datos suficientes

function textoFaltan(t: Tasa, singular: string, varios: string, para: string): string | null {
  if (t.faltan === 0) return null;
  return `${plural(t.faltan, singular, varios)} más para ${para} (llevas ${formatCount(t.total)} de ${formatCount(
    t.faltan + t.total,
  )})`;
}

function AvisoDatosInsuficientes({
  indicadores,
  periodo,
  onCambiarPeriodo,
}: {
  indicadores: Indicadores;
  periodo: Periodo;
  onCambiarPeriodo: (clave: ClavePeriodo) => void;
}) {
  const faltantes = [
    textoFaltan(indicadores.cierre, "oportunidad cerrada", "oportunidades cerradas", "la tasa de cierre"),
    textoFaltan(indicadores.respuesta, "oportunidad contactada", "oportunidades contactadas", "la tasa de respuesta"),
  ].filter((t): t is string => t !== null);

  if (!faltantes.length) return null;

  const masLargo = periodo.clave === "mes" ? "trimestre" : periodo.clave === "trimestre" ? "anio" : null;
  const etiquetaMasLargo = OPCIONES_PERIODO.find((o) => o.value === masLargo)?.label;

  return (
    <Card as="div" role="status">
      <EmptyState
        size="compact"
        icon={ChartNoAxesColumn}
        title="Faltan datos para calcular algunas tasas"
        description={
          <>
            En este periodo hacen falta {faltantes.join(" y ")}. Se necesitan al menos {MINIMO_CERRADAS} cerradas y{" "}
            {MINIMO_CONTACTADAS} contactadas para que el porcentaje sea confiable.
          </>
        }
        action={
          masLargo && etiquetaMasLargo ? (
            <Button variant="secondary" size="sm" onClick={() => onCambiarPeriodo(masLargo)}>
              Ver {etiquetaMasLargo.toLowerCase()}
            </Button>
          ) : undefined
        }
      />
    </Card>
  );
}

// ---------------------------------------------------------------------------
// 1. Indicadores principales

function valorTasa(t: Tasa): string {
  return t.valor === null ? "—" : porcentaje(t.valor);
}

function subtituloTasa(t: Tasa, exito: string, base: string, minimo: number): string {
  if (t.valor === null) return `Faltan ${formatCount(t.faltan)} ${base} (mínimo ${minimo})`;
  return `${formatCount(t.exitos)} de ${formatCount(t.total)} ${exito}`;
}

function BloqueIndicadores({
  actual,
  anterior,
  periodo,
}: {
  actual: Indicadores;
  anterior: Indicadores;
  periodo: Periodo;
}) {
  const ref = periodo.referenciaAnterior;
  const avanceMeta = actual.meta > 0 ? actual.ingresos / actual.meta : 0;

  return (
    <section aria-labelledby="titulo-indicadores">
      <h2 id="titulo-indicadores" className="sr-only">
        Indicadores principales
      </h2>
      <div className="grid gap-widget sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Ingresos ganados"
          value={formatAmount(actual.ingresos)}
          subtitle={`${porcentaje(avanceMeta)} de la meta de ${formatAmount(actual.meta)}`}
          trend={variacion(actual.ingresos, anterior.ingresos, "monto", ref)}
        />
        <StatCard
          label="Tasa de cierre"
          value={valorTasa(actual.cierre)}
          subtitle={subtituloTasa(actual.cierre, "cerradas se ganaron", "cerradas", MINIMO_CERRADAS)}
          trend={variacion(actual.cierre.valor, anterior.cierre.valor, "tasa", ref)}
        />
        <StatCard
          label="Tasa de respuesta"
          value={valorTasa(actual.respuesta)}
          subtitle={subtituloTasa(
            actual.respuesta,
            "contactadas pasaron a Conversación",
            "contactadas",
            MINIMO_CONTACTADAS,
          )}
          trend={variacion(actual.respuesta.valor, anterior.respuesta.valor, "tasa", ref)}
        />
        <StatCard
          label="Ciclo de venta"
          value={actual.cicloVenta === null ? "—" : `${actual.cicloVenta} días`}
          subtitle={
            actual.cicloVenta === null
              ? "Sin oportunidades ganadas en el periodo"
              : `promedio de creación a ganada · ${plural(actual.ganadas, "ganada", "ganadas")}`
          }
          trend={variacion(actual.cicloVenta, anterior.cicloVenta, "dias", ref, true)}
        />
        <StatCard
          label="Leads nuevos"
          value={formatCount(actual.leadsNuevos)}
          subtitle="oportunidades creadas"
          trend={variacion(actual.leadsNuevos, anterior.leadsNuevos, "conteo", ref)}
        />
        <StatCard
          label="Empresas identificadas"
          value={formatCount(actual.empresasIdentificadas)}
          subtitle="agregadas en el periodo"
          trend={variacion(actual.empresasIdentificadas, anterior.empresasIdentificadas, "conteo", ref)}
        />
        <StatCard
          className="sm:col-span-2"
          label="Pipeline abierto"
          value={formatAmount(actual.pipeline.total)}
          subtitle={`${formatAmount(actual.pipeline.ponderado)} ponderado por probabilidad · ${plural(
            actual.pipeline.abiertas,
            "oportunidad abierta",
            "oportunidades abiertas",
          )} hoy`}
          trend={variacion(
            actual.pipeline.total,
            anterior.pipeline.abiertas > 0 ? anterior.pipeline.total : null,
            "monto",
            `cierre de ${ref}`,
          )}
        />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 2. Embudo

function BloqueEmbudo({ embudo }: { embudo: Embudo }) {
  const { pasos, mayorCaida } = embudo;
  const base = pasos[0].cantidad;
  const ganadas = pasos.at(-1)?.cantidad ?? 0;

  return (
    <Card>
      <CardHeader
        title="Embudo completo"
        value={base > 0 ? porcentaje(ganadas / base) : "—"}
        subtitle={
          base > 0
            ? `de las empresas con avance en el periodo terminaron en venta · ${formatCount(ganadas)} de ${formatCount(base)}`
            : "Sin empresas con avance en el periodo"
        }
      />
      {base === 0 ? (
        <EmptyState
          size="compact"
          icon={ChartNoAxesColumn}
          title="Sin movimiento en el periodo"
          description="Ninguna empresa avanzó de paso en este periodo. Prueba con un periodo más largo."
        />
      ) : (
        <>
          <FunnelChart
            label="Embudo de ventas: empresas que llegaron a cada paso"
            stages={pasos.map((p) => ({ label: p.paso, value: p.cantidad }))}
            highlight={mayorCaida ?? "none"}
            highlightLabel="mayor caída"
            tableHeaders={{ stage: "Paso", value: "Empresas", rate: "Pasan desde el paso anterior" }}
          />
          <nav aria-label="Abrir un paso del embudo" className="flex flex-wrap gap-2 px-card-inset-default pt-4">
            {pasos.map((p, i) => (
              <EnlaceBoton
                key={p.paso}
                href={p.enlace}
                variant={i === mayorCaida ? "secondary" : "ghost"}
                size="sm"
                aria-label={`Ver ${p.paso} en ${p.enlace.startsWith("/empresas") ? "Empresas" : "Pipeline"}`}
              >
                {p.paso} · {formatCount(p.cantidad)}
              </EnlaceBoton>
            ))}
          </nav>
        </>
      )}
      <CardFooter>
        <span>
          Cuenta cada empresa que llegó a un paso durante el periodo; si llegó a uno posterior, también pasó por los
          anteriores.
        </span>
      </CardFooter>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// 3. Diagnóstico

function BloqueDiagnostico({ mensajes }: { mensajes: string[] }) {
  return (
    <Card>
      <CardHeader variant="title" title="Diagnóstico" meta="Calculado con reglas sobre tus datos" />
      {mensajes.length ? (
        <ul className="flex flex-col gap-3 px-card-inset-default pb-4">
          {mensajes.map((m) => (
            <li key={m} className="flex items-start gap-3 text-body text-text">
              <Lightbulb aria-hidden className="mt-0.5 size-5 shrink-0 text-text-muted" />
              <span>{m}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          size="compact"
          icon={Lightbulb}
          title="Aún no hay un patrón claro"
          description="Con más oportunidades cerradas en el periodo aparecerán aquí las caídas, los cuellos de botella y las fuentes que mejor cierran."
        />
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// 4. Por fuente

function BloqueFuentes({ filas }: { filas: FilaFuente[] }) {
  const conDatos = filas.filter((f) => f.leads > 0 || f.cerradas > 0);
  return (
    <Card>
      <CardHeader
        variant="title"
        title="Por fuente"
        meta={`${plural(conDatos.length, "fuente activa", "fuentes activas")} en el periodo`}
      />
      <RecordTable<FilaFuente>
        caption="Leads, tasa de cierre e ingresos por fuente"
        rows={conDatos}
        getRowId={(f) => f.fuente}
        getRowLabel={(f) => f.fuente}
        empty={
          <EmptyState
            size="compact"
            icon={ChartNoAxesColumn}
            title="Sin leads ni cierres en el periodo"
            description="Cuando crees o cierres oportunidades verás aquí qué canal trae mejores clientes."
          />
        }
        columns={[
          {
            id: "fuente",
            header: "Fuente",
            rowHeader: true,
            cell: (f) => (
              <Link href={enlaceFuente(f.fuente)} className={`${claseEnlace} text-text`} aria-label={`Ver oportunidades de ${f.fuente} en Pipeline`}>
                {f.fuente}
              </Link>
            ),
          },
          { id: "leads", header: "Leads", align: "end", cell: (f) => formatCount(f.leads) },
          {
            id: "cierre",
            header: "Tasa de cierre",
            align: "end",
            cell: (f) =>
              f.tasaCierre === null ? (
                <span className="text-text-muted">Sin cerradas</span>
              ) : (
                <span>
                  {porcentaje(f.tasaCierre)}{" "}
                  <span className="text-caption text-text-muted">
                    · {formatCount(f.ganadas)} de {formatCount(f.cerradas)}
                  </span>
                </span>
              ),
          },
          { id: "ingresos", header: "Ingresos", align: "end", cell: (f) => formatAmount(f.ingresos) },
        ]}
      />
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Barra horizontal de una sola serie (tiempos y motivos). La cifra va escrita al
// lado, así que la barra es decorativa.

function Barra({ valor, maximo }: { valor: number; maximo: number }) {
  const ancho = maximo > 0 ? Math.max(2, (valor / maximo) * 100) : 0;
  return (
    <span aria-hidden className="block h-2 w-full min-w-16 rounded-full bg-surface-sunken">
      <span className="block h-full rounded-full bg-text-muted" style={{ width: `${ancho}%` }} />
    </span>
  );
}

// ---------------------------------------------------------------------------
// 5. Tiempo en cada etapa

function BloqueTiempos({ tiempos }: { tiempos: TiempoPorEtapa }) {
  const maximo = Math.max(0, ...tiempos.filas.map((f) => f.promedio ?? 0));
  const lenta = tiempos.filas.reduce<FilaTiempo | null>(
    (m, f) => (f.promedio !== null && (m === null || f.promedio > (m.promedio ?? 0)) ? f : m),
    null,
  );

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Tiempo en cada etapa"
        meta={tiempos.promedioGeneral === null ? undefined : `Promedio general: ${tiempos.promedioGeneral} días`}
      />
      <RecordTable<FilaTiempo>
        caption="Días promedio por etapa"
        rows={tiempos.filas}
        getRowId={(f) => f.etapa}
        getRowLabel={(f) => f.etapa}
        columns={[
          {
            id: "etapa",
            header: "Etapa",
            rowHeader: true,
            cell: (f) => (
              <Link
                href={`/pipeline?etapa=${encodeURIComponent(f.etapa)}`}
                className={`${claseEnlace} text-text`}
                aria-label={`Ver ${f.etapa} en Pipeline`}
              >
                {f.etapa}
              </Link>
            ),
          },
          {
            id: "promedio",
            header: "Días promedio",
            align: "end",
            cell: (f) =>
              f.promedio === null ? (
                <span className="text-text-muted">Sin salidas</span>
              ) : (
                <span className="flex items-center justify-end gap-3">
                  <Barra valor={f.promedio} maximo={maximo} />
                  <span className={f === lenta ? "font-semibold text-text tabular-nums" : "tabular-nums"}>
                    {f.promedio} {f.promedio === 1 ? "día" : "días"}
                  </span>
                </span>
              ),
          },
          {
            id: "ahora",
            header: "Ahí hoy",
            align: "end",
            cell: (f) =>
              f.ahora === 0 ? (
                <span className="text-text-muted">—</span>
              ) : (
                <span className="tabular-nums" title={`${f.ahora} abiertas llevan en promedio ${f.promedioAhora} días`}>
                  {formatCount(f.ahora)}{" "}
                  <span className="text-caption text-text-muted">· {f.promedioAhora} d</span>
                </span>
              ),
          },
        ]}
      />
      <CardFooter>
        <span>Días promedio de las oportunidades que salieron de cada etapa en el periodo.</span>
      </CardFooter>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// 6. Motivos de pérdida

function BloqueMotivos({ filas }: { filas: FilaMotivo[] }) {
  const maximo = Math.max(0, ...filas.map((f) => f.oportunidades));
  const totalValor = filas.reduce((s, f) => s + f.valor, 0);
  const total = filas.reduce((s, f) => s + f.oportunidades, 0);

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Motivos de pérdida"
        meta={total ? `${plural(total, "perdida", "perdidas")} · ${formatAmount(totalValor)}` : undefined}
      />
      <RecordTable<FilaMotivo>
        caption="Motivos de pérdida, del más frecuente al menos frecuente"
        rows={filas}
        getRowId={(f) => f.motivo}
        getRowLabel={(f) => f.motivo}
        empty={
          <EmptyState
            size="compact"
            icon={CircleCheck}
            title="Sin oportunidades perdidas"
            description="No marcaste ninguna oportunidad como perdida en este periodo."
          />
        }
        columns={[
          {
            id: "motivo",
            header: "Motivo",
            rowHeader: true,
            cell: (f) => (
              <Link
                href={enlaceMotivo(f.motivo)}
                className={`${claseEnlace} text-text`}
                aria-label={`Ver oportunidades perdidas por ${f.motivo} en Pipeline`}
              >
                {f.motivo}
              </Link>
            ),
          },
          {
            id: "oportunidades",
            header: "Oportunidades",
            align: "end",
            cell: (f) => (
              <span className="flex items-center justify-end gap-3">
                <Barra valor={f.oportunidades} maximo={maximo} />
                <span className="tabular-nums">{formatCount(f.oportunidades)}</span>
              </span>
            ),
          },
          { id: "valor", header: "Valor perdido", align: "end", cell: (f) => formatAmount(f.valor) },
        ]}
      />
    </Card>
  );
}

// ---------------------------------------------------------------------------
// 7. Tendencia: columnas agrupadas, dos series con textura del sistema.

const SERIES = [
  { clave: "leads", nombre: "Leads nuevos", textura: textureFor(0) },
  { clave: "ganadas", nombre: "Ganadas", textura: textureFor(1) },
] as const;

function escalaMaxima(valor: number): number {
  if (valor <= 4) return 4;
  const paso = valor <= 10 ? 2 : valor <= 25 ? 5 : 10;
  return Math.ceil(valor / paso) * paso;
}

function BloqueTendencia({ meses }: { meses: MesTendencia[] }) {
  const idTexturas = useId();
  const [activo, setActivo] = useState<number | null>(null);
  const maximo = escalaMaxima(Math.max(0, ...meses.flatMap((m) => [m.leads, m.ganadas])));
  const marcas = [0, maximo / 2, maximo];
  const totalLeads = meses.reduce((s, m) => s + m.leads, 0);
  const totalGanadas = meses.reduce((s, m) => s + m.ganadas, 0);

  return (
    <Card>
      <CardHeader
        title="Tendencia"
        value={formatCount(totalLeads)}
        subtitle={`leads nuevos y ${plural(totalGanadas, "ganada", "ganadas")} en los últimos 6 meses`}
      />
      <svg aria-hidden width="0" height="0" className="absolute">
        <TextureDefs idPrefix={idTexturas} textures={SERIES.map((s) => s.textura)} />
      </svg>
      <div className="px-card-inset-default">
        <div className="relative h-56" aria-hidden>
          {/* Cuadrícula y eje: recesivos. */}
          {marcas.map((m) => (
            <div
              key={m}
              className="absolute inset-x-0 flex items-center gap-2"
              style={{ bottom: `${(m / maximo) * 100}%`, transform: "translateY(50%)" }}
            >
              <span className="w-6 text-right text-micro text-text-faint tabular-nums">{m}</span>
              <span className={`h-px flex-1 ${m === 0 ? "bg-border-strong" : "bg-border"}`} />
            </div>
          ))}
          <div className="absolute inset-y-0 right-0 left-8 flex items-end gap-2">
            {meses.map((m, i) => (
              <div
                key={m.mes}
                className="relative flex h-full flex-1 items-end justify-center gap-0.5 rounded-sm hover:bg-surface-hover"
                onMouseEnter={() => setActivo(i)}
                onMouseLeave={() => setActivo(null)}
              >
                {SERIES.map((s) => {
                  const valor = m[s.clave];
                  return (
                    <svg
                      key={s.clave}
                      className="w-full max-w-7"
                      style={{ height: `${(valor / maximo) * 100}%`, minHeight: valor > 0 ? 2 : 0 }}
                      preserveAspectRatio="none"
                    >
                      <rect width="100%" height="100%" rx="4" fill={textureFill(idTexturas, s.textura)} />
                    </svg>
                  );
                })}
                {activo === i && (
                  <div className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-row border border-border bg-surface-raised px-3 py-2 text-caption text-text shadow-sm">
                    <div className="font-semibold">
                      {m.etiqueta}
                      {m.enCurso && <span className="font-normal text-text-muted"> · en curso</span>}
                    </div>
                    <div>Leads nuevos: {m.leads}</div>
                    <div>Ganadas: {m.ganadas}</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div aria-hidden className="mt-2 ml-8 flex gap-2">
          {meses.map((m) => (
            <span key={m.mes} className="flex-1 text-center text-caption text-text-muted">
              {m.etiquetaCorta}
              {m.enCurso && "*"}
            </span>
          ))}
        </div>
        {/* Vista en tabla para lectores de pantalla. */}
        <table className="sr-only">
          <caption>Leads nuevos y oportunidades ganadas por mes, últimos 6 meses</caption>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col">Leads nuevos</th>
              <th scope="col">Ganadas</th>
            </tr>
          </thead>
          <tbody>
            {meses.map((m) => (
              <tr key={m.mes}>
                <th scope="row">
                  {m.etiqueta}
                  {m.enCurso ? " (en curso)" : ""}
                </th>
                <td>{m.leads}</td>
                <td>{m.ganadas}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ChartLegend
          className="mt-4"
          aria-hidden
          labelHeader="Serie"
          valueHeaders={["Total 6 meses"]}
          items={SERIES.map((s) => ({
            label: s.nombre,
            texture: s.textura,
            values: [formatCount(s.clave === "leads" ? totalLeads : totalGanadas)],
          }))}
        />
      </div>
      <CardFooter>
        <span>* Mes en curso. Leads por fecha de creación; ganadas por fecha de cierre.</span>
      </CardFooter>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// 8. Disciplina de seguimiento

function BloqueDisciplina({ vencidas, sinPaso }: { vencidas: number; sinPaso: number }) {
  const alDia = vencidas === 0 && sinPaso === 0;
  const dato = (valor: number, etiqueta: string, descripcion: string, href: string) => (
    <Link
      href={href}
      className="flex flex-col gap-1 rounded-row p-4 hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
    >
      <span className="text-label text-text-muted">{etiqueta}</span>
      <span className={`text-headline font-semibold tabular-nums ${valor > 0 ? "text-text" : "text-text-muted"}`}>
        {formatCount(valor)}
      </span>
      <span className="text-caption text-text-muted">{descripcion}</span>
    </Link>
  );

  return (
    <Card>
      <CardHeader variant="title" title="Disciplina de seguimiento" meta="Al día de hoy" />
      <div className="grid gap-2 px-2 sm:grid-cols-2">
        {dato(vencidas, "Tareas vencidas", "Pendientes con fecha anterior a hoy", "/")}
        {dato(
          sinPaso,
          "Oportunidades sin próximo paso",
          "Abiertas sin ninguna tarea pendiente",
          "/#sin-proximo-paso",
        )}
      </div>
      <CardFooter>
        <span>{alDia ? "Todo tu seguimiento está al día." : "Ponte al día desde Hoy."}</span>
        <EnlaceBoton href="/" variant="ghost" size="sm" icon={ArrowRight} iconPosition="end">
          Ir a Hoy
        </EnlaceBoton>
      </CardFooter>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Cargando

function Cargando() {
  const barra = "animate-pulse rounded-row bg-surface-sunken";
  return (
    <div className="flex flex-col gap-widget" aria-busy="true" role="status" aria-label="Cargando métricas">
      <div className="grid gap-widget sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} as="div">
            <div className="flex flex-col gap-3 p-5">
              <div className={`${barra} h-4 w-28`} />
              <div className={`${barra} h-8 w-24`} />
              <div className={`${barra} h-3 w-40`} />
            </div>
          </Card>
        ))}
      </div>
      <Card as="div" aria-hidden>
        <div className="flex flex-col gap-4 p-5">
          <div className={`${barra} h-5 w-40`} />
          <div className={`${barra} h-48 w-full`} />
        </div>
      </Card>
    </div>
  );
}
