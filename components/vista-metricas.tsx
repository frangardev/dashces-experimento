"use client";

// Página Métricas: salud comercial del periodo y dónde se pierden las oportunidades.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, ChartNoAxesColumn, Lightbulb, TriangleAlert } from "lucide-react";
import {
  Button,
  Card,
  CardFooter,
  CardHeader,
  EmptyState,
  FunnelChart,
  getFunnelSteps,
  getLargestDrop,
  PageHeader,
  ProgressBar,
  RecordTable,
  SegmentedControl,
  StatCard,
  TextureDefs,
  textureFill,
  textureFor,
  TextureSwatch,
  type RecordTableColumn,
  type SegmentedOption,
  type StatTrend,
} from "@dashces/ui";
import { useCRM, type DatosCRM } from "@/lib/estado";
import { formatoMoneda } from "@/lib/consultas";
import { plural } from "@/lib/fechas";
import {
  diagnostico,
  disciplina,
  embudo,
  indicadores,
  MINIMO_PARA_TASA,
  motivosDePerdida,
  porFuente,
  rangosDe,
  rutas,
  tendencia,
  textoRango,
  tiemposPorEtapa,
  type FilaFuente,
  type FilaMotivo,
  type Indicadores,
  type MesTendencia,
  type Periodo,
  type Periodos,
  type PasoEmbudo,
  type TiempoEtapa,
} from "@/lib/metricas";

const OPCIONES: SegmentedOption<Periodo>[] = [
  { value: "mes", label: "Este mes" },
  { value: "tres-meses", label: "Últimos 3 meses" },
  { value: "anio", label: "Este año" },
];

const PERIODO_INICIAL: Periodo = "tres-meses";

const fmtEntero = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 });
const fmtDecimal = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 });
const MENOS = "−";

function porcentaje(fraccion: number): string {
  return `${fmtDecimal.format(fraccion * 100)}%`;
}

function conSigno(n: number, texto: string): string {
  return `${n > 0 ? "+" : n < 0 ? MENOS : "±"}${texto}`;
}

// ─── Variaciones contra el periodo anterior ──────────────────────────────────

function direccion(diferencia: number): StatTrend["direction"] {
  return diferencia > 0 ? "up" : diferencia < 0 ? "down" : "flat";
}

/** Cambio porcentual de un conteo o monto. */
function variacion(actual: number, anterior: number, ref: string, formato: (n: number) => string = fmtEntero.format): StatTrend {
  if (anterior === 0) {
    if (actual === 0) return { direction: "flat", label: `Sin cambio vs. ${ref}` };
    return { direction: "up", label: `+${formato(actual)} vs. ${ref}, que tuvo 0` };
  }
  const cambio = ((actual - anterior) / anterior) * 100;
  return { direction: direccion(cambio), label: `${conSigno(cambio, `${fmtDecimal.format(Math.abs(cambio))}%`)} vs. ${ref}` };
}

/** Cambio en puntos de una tasa. */
function variacionTasa(actual: number | null, anterior: number | null, ref: string): StatTrend {
  if (actual === null || anterior === null) {
    return { direction: "flat", label: `Sin comparación: faltan datos en ${actual === null ? "este periodo" : ref}` };
  }
  const puntos = (actual - anterior) * 100;
  return {
    direction: direccion(Math.round(puntos * 10)),
    label: `${conSigno(puntos, fmtDecimal.format(Math.abs(puntos)))} puntos vs. ${ref}`,
  };
}

/** Cambio en días del ciclo de venta: bajar es bueno. */
function variacionDias(actual: number | null, anterior: number | null, ref: string): StatTrend {
  if (actual === null || anterior === null) {
    return { direction: "flat", label: `Sin comparación: sin ventas ganadas en ${actual === null ? "este periodo" : ref}` };
  }
  const dias = Math.round(actual) - Math.round(anterior);
  return {
    direction: direccion(dias),
    sentiment: dias < 0 ? "positive" : dias > 0 ? "negative" : "neutral",
    label: `${conSigno(dias, plural(Math.abs(dias), "día", "días"))} vs. ${ref}`,
  };
}

// ─── Vista ───────────────────────────────────────────────────────────────────

export function VistaMetricas() {
  const { datos, carga, reintentar, restablecer } = useCRM();
  const [periodo, setPeriodo] = useState<Periodo>(PERIODO_INICIAL);
  const periodos = rangosDe(periodo);

  const encabezado = (
    <PageHeader
      title="Métricas"
      description={`${textoRango(periodos.actual)} · comparado con ${textoRango(periodos.anterior)}`}
      actions={<SegmentedControl aria-label="Periodo" options={OPCIONES} value={periodo} onValueChange={setPeriodo} />}
    />
  );

  if (carga === "cargando") {
    return (
      <div role="status" aria-label="Cargando métricas" className="flex flex-col gap-4">
        {encabezado}
        <div className="grid animate-pulse gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-widget rounded-card bg-surface" />
          ))}
        </div>
      </div>
    );
  }

  if (carga === "error") {
    return (
      <>
        {encabezado}
        <Card>
          <EmptyState
            icon={TriangleAlert}
            title="No se pudieron calcular las métricas"
            description="Los cambios guardados en este navegador no se pueden leer. Intenta de nuevo o vuelve a los datos de ejemplo (se pierden los cambios)."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={reintentar}>Reintentar</Button>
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

  return (
    <>
      {encabezado}
      <Contenido datos={datos} periodo={periodo} periodos={periodos} alCambiarPeriodo={setPeriodo} />
    </>
  );
}

function Contenido({
  datos,
  periodo,
  periodos,
  alCambiarPeriodo,
}: {
  datos: DatosCRM;
  periodo: Periodo;
  periodos: Periodos;
  alCambiarPeriodo: (p: Periodo) => void;
}) {
  const m = useMemo(() => {
    const pasos = embudo(datos, periodos.actual);
    const tiempos = tiemposPorEtapa(datos, periodos.actual);
    const fuentes = porFuente(datos, periodos.actual);
    return {
      actual: indicadores(datos, periodos.actual, periodos.meses),
      anterior: indicadores(datos, periodos.anterior, periodos.meses),
      pasos,
      tiempos,
      fuentes,
      motivos: motivosDePerdida(datos, periodos.actual),
      mensajes: diagnostico(pasos, tiempos, fuentes),
      tendencia: tendencia(datos),
      disciplina: disciplina(datos),
    };
  }, [datos, periodos.actual, periodos.anterior, periodos.meses]);

  const masLargo: Periodo | null = periodo === "tres-meses" ? null : "tres-meses";

  return (
    <>
      <AvisoDatos ind={m.actual} masLargo={masLargo} alCambiarPeriodo={alCambiarPeriodo} />
      <IndicadoresPrincipales actual={m.actual} anterior={m.anterior} referencia={periodos.referencia} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TarjetaEmbudo pasos={m.pasos} masLargo={masLargo} alCambiarPeriodo={alCambiarPeriodo} />
        </div>
        <TarjetaDiagnostico mensajes={m.mensajes} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <TarjetaFuentes filas={m.fuentes} />
        <TarjetaTiempos tiempos={m.tiempos} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <TarjetaMotivos filas={m.motivos} />
        <TarjetaTendencia meses={m.tendencia} />
      </div>
      <TarjetaDisciplina {...m.disciplina} />
    </>
  );
}

// ─── Aviso de datos insuficientes ────────────────────────────────────────────

function AvisoDatos({
  ind,
  masLargo,
  alCambiarPeriodo,
}: {
  ind: Indicadores;
  masLargo: Periodo | null;
  alCambiarPeriodo: (p: Periodo) => void;
}) {
  const cerradas = ind.ganadas + ind.perdidas;
  const faltantes = [
    ind.tasaCierre === null &&
      `${plural(cerradas, "oportunidad cerrada", "oportunidades cerradas")} para la tasa de cierre (faltan ${MINIMO_PARA_TASA - cerradas})`,
    ind.tasaRespuesta === null &&
      `${plural(ind.contactadas, "oportunidad contactada", "oportunidades contactadas")} para la tasa de respuesta (faltan ${MINIMO_PARA_TASA - ind.contactadas})`,
  ].filter(Boolean);
  if (faltantes.length === 0) return null;

  return (
    <Card aria-label="Datos insuficientes en el periodo">
      <EmptyState
        size="compact"
        headingLevel={2}
        icon={ChartNoAxesColumn}
        title="No hay datos suficientes para calcular todas las tasas"
        description={`Cada tasa necesita al menos ${MINIMO_PARA_TASA} oportunidades en el periodo. Hay ${faltantes.join(" y ")}.`}
        action={
          masLargo && (
            <Button variant="secondary" onClick={() => alCambiarPeriodo(masLargo)}>
              Ver últimos 3 meses
            </Button>
          )
        }
      />
    </Card>
  );
}

// ─── 1. Indicadores principales ──────────────────────────────────────────────

function IndicadoresPrincipales({
  actual: a,
  anterior: p,
  referencia: ref,
}: {
  actual: Indicadores;
  anterior: Indicadores;
  referencia: string;
}) {
  const cerradas = a.ganadas + a.perdidas;
  const avance = a.meta > 0 ? a.ingresos / a.meta : 0;

  return (
    <section aria-label="Indicadores principales" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Empresas identificadas"
        value={fmtEntero.format(a.empresasIdentificadas)}
        subtitle="nuevas en el periodo"
        trend={variacion(a.empresasIdentificadas, p.empresasIdentificadas, ref)}
      />
      <StatCard
        label="Leads nuevos"
        value={fmtEntero.format(a.leads)}
        subtitle="oportunidades creadas"
        trend={variacion(a.leads, p.leads, ref)}
      />
      <StatCard
        label="Tasa de respuesta"
        value={a.tasaRespuesta === null ? "—" : porcentaje(a.tasaRespuesta)}
        subtitle={
          a.tasaRespuesta === null
            ? `${a.contactadas} de ${MINIMO_PARA_TASA} contactadas necesarias`
            : `${a.respondieron} de ${a.contactadas} contactadas pasaron a Conversación`
        }
        trend={variacionTasa(a.tasaRespuesta, p.tasaRespuesta, ref)}
      />
      <StatCard
        label="Tasa de cierre"
        value={a.tasaCierre === null ? "—" : porcentaje(a.tasaCierre)}
        subtitle={
          a.tasaCierre === null
            ? `${cerradas} de ${MINIMO_PARA_TASA} cerradas necesarias`
            : `${a.ganadas} ganadas de ${cerradas} cerradas`
        }
        trend={variacionTasa(a.tasaCierre, p.tasaCierre, ref)}
      />
      <StatCard
        label="Ingresos ganados"
        value={formatoMoneda(a.ingresos)}
        subtitle={`de ${formatoMoneda(a.meta)} de meta`}
        trend={variacion(a.ingresos, p.ingresos, ref, formatoMoneda)}
        footer={
          <ProgressBar
            label="Avance hacia la meta de ingresos"
            value={a.ingresos}
            max={a.meta}
            valueText={`${fmtEntero.format(avance * 100)}% de la meta`}
          />
        }
      />
      <StatCard
        label="Pipeline abierto"
        value={formatoMoneda(a.pipelineTotal)}
        subtitle={`${formatoMoneda(a.pipelinePonderado)} ponderado · ${plural(a.pipelineCuenta, "oportunidad", "oportunidades")}`}
        trend={variacion(a.pipelineTotal, p.pipelineTotal, `cierre de ${ref}`, formatoMoneda)}
      />
      <StatCard
        label="Ciclo de venta"
        value={a.cicloDias === null ? "—" : plural(Math.round(a.cicloDias), "día", "días")}
        subtitle={
          a.cicloDias === null
            ? "sin ventas ganadas en el periodo"
            : `promedio de creación a ganada · ${plural(a.ganadas, "venta", "ventas")}`
        }
        trend={variacionDias(a.cicloDias, p.cicloDias, ref)}
      />
    </section>
  );
}

// ─── 2. Embudo completo ──────────────────────────────────────────────────────

function TarjetaEmbudo({
  pasos,
  masLargo,
  alCambiarPeriodo,
}: {
  pasos: PasoEmbudo[];
  masLargo: Periodo | null;
  alCambiarPeriodo: (p: Periodo) => void;
}) {
  const router = useRouter();
  const base = pasos[0].value;
  const ganadas = pasos[pasos.length - 1].value;

  if (base < MINIMO_PARA_TASA) {
    return (
      <Card>
        <CardHeader title="Embudo completo" />
        <EmptyState
          icon={ChartNoAxesColumn}
          title={base === 0 ? "Sin empresas identificadas en el periodo" : "Pocas empresas para calcular el embudo"}
          description={`El embudo sigue a las empresas identificadas en el periodo hasta que se ganan. Hacen falta al menos ${MINIMO_PARA_TASA} para calcular porcentajes; hay ${base} (faltan ${MINIMO_PARA_TASA - base}).`}
          action={
            masLargo && (
              <Button variant="secondary" onClick={() => alCambiarPeriodo(masLargo)}>
                Ver últimos 3 meses
              </Button>
            )
          }
        />
      </Card>
    );
  }

  const i = getLargestDrop(pasos);
  const rate = i !== null ? getFunnelSteps(pasos)[i].rate : null;

  return (
    <Card>
      <CardHeader
        title="Embudo completo"
        value={porcentaje(ganadas / base)}
        subtitle={`de las empresas identificadas terminan en venta · ${ganadas} de ${base}`}
        actions={<span className="text-caption text-text-muted">% = pasan desde el paso anterior</span>}
      />
      <FunnelChart label="Embudo de las empresas identificadas en el periodo" stages={pasos} />
      <nav aria-label="Abrir un paso del embudo" className="flex flex-wrap gap-2 px-5 pt-4">
        {pasos.map((p) => (
          <Button key={p.label} variant="secondary" size="sm" onClick={() => router.push(p.ruta)}>
            {`${p.label} · ${fmtEntero.format(p.value)}`}
          </Button>
        ))}
      </nav>
      <CardFooter>
        {i !== null && rate !== null ? (
          <span>
            La mayor caída está entre {pasos[i - 1].label} y {pasos[i].label}:{" "}
            <strong className="text-text">
              solo {pasos[i].value} de {pasos[i - 1].value} avanzan ({porcentaje(rate)})
            </strong>
            .
          </span>
        ) : (
          <span>Sin caídas que comparar.</span>
        )}
      </CardFooter>
    </Card>
  );
}

// ─── 3. Diagnóstico ──────────────────────────────────────────────────────────

function TarjetaDiagnostico({ mensajes }: { mensajes: ReturnType<typeof diagnostico> }) {
  const router = useRouter();
  return (
    <Card>
      <CardHeader title="Diagnóstico" variant="title" meta="Generado con reglas" />
      {mensajes.length === 0 ? (
        <EmptyState
          size="compact"
          icon={Lightbulb}
          title="Sin hallazgos en el periodo"
          description="No hay una caída, una demora o una diferencia entre fuentes lo bastante clara con estos datos."
        />
      ) : (
        <ul className="flex flex-col gap-3 px-5 pb-4">
          {mensajes.map((msg) => (
            <li key={msg.id} className="flex flex-col items-start gap-2 rounded-panel bg-surface-raised p-4">
              <p className="text-body-strong text-text">{msg.texto}</p>
              <Button variant="ghost" size="sm" icon={ArrowRight} iconPosition="end" onClick={() => router.push(msg.accion.ruta)}>
                {msg.accion.etiqueta}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

// ─── 4. Por fuente ───────────────────────────────────────────────────────────

function TarjetaFuentes({ filas }: { filas: FilaFuente[] }) {
  const router = useRouter();
  const totalLeads = filas.reduce((s, f) => s + f.leads, 0);
  const totalIngresos = filas.reduce((s, f) => s + f.ingresos, 0);
  const ordenadas = [...filas].sort((a, b) => b.ingresos - a.ingresos || b.leads - a.leads);
  const mejor = ordenadas[0];

  const columnas: RecordTableColumn<FilaFuente>[] = [
    {
      id: "fuente",
      header: "Fuente",
      rowHeader: true,
      cell: (f) => (
        <Link href={rutas.fuente(f.fuente)} className="text-body-strong text-text hover:underline focus-visible:underline">
          {f.fuente}
        </Link>
      ),
    },
    { id: "leads", header: "Leads", align: "end", cell: (f) => fmtEntero.format(f.leads) },
    {
      id: "cierre",
      header: "Tasa de cierre",
      align: "end",
      cell: (f) =>
        f.tasaCierre === null ? (
          <span className="text-text-faint">Sin cerradas</span>
        ) : (
          <span className="flex flex-col items-end">
            <span>{porcentaje(f.tasaCierre)}</span>
            <span className="text-caption text-text-muted">
              {f.ganadas} de {f.cerradas}
            </span>
          </span>
        ),
    },
    { id: "ingresos", header: "Ingresos", align: "end", cell: (f) => formatoMoneda(f.ingresos) },
  ];

  return (
    <Card>
      <CardHeader title="Por fuente" value={fmtEntero.format(totalLeads)} subtitle={`leads · ${formatoMoneda(totalIngresos)} ganados`} />
      <RecordTable
        caption="Leads, tasa de cierre e ingresos por fuente"
        columns={columnas}
        rows={ordenadas}
        getRowId={(f) => f.fuente}
        rowAction={{
          icon: ArrowUpRight,
          label: (f) => `Ver oportunidades de ${f.fuente} en Pipeline`,
          onAction: (f) => router.push(rutas.fuente(f.fuente)),
        }}
      />
      <CardFooter>
        {mejor && mejor.ingresos > 0 ? (
          <span>
            <strong className="text-text">{mejor.fuente}</strong> trae más ingresos en el periodo:{" "}
            {formatoMoneda(mejor.ingresos)}.
          </span>
        ) : (
          <span>Ninguna fuente generó ingresos en el periodo.</span>
        )}
      </CardFooter>
    </Card>
  );
}

// ─── 5. Tiempo en cada etapa ─────────────────────────────────────────────────

const TEXTURA_TIEMPO = textureFor(3);

function TarjetaTiempos({ tiempos }: { tiempos: { etapas: TiempoEtapa[]; promedioGeneral: number | null } }) {
  const id = useId();
  const conDatos = tiempos.etapas.filter((t) => t.promedio !== null);
  const maximo = Math.max(1, ...conDatos.map((t) => t.promedio ?? 0));
  const lenta = [...conDatos].sort((a, b) => (b.promedio ?? 0) - (a.promedio ?? 0))[0];

  return (
    <Card>
      <CardHeader
        title="Tiempo en cada etapa"
        value={tiempos.promedioGeneral === null ? "—" : plural(Math.round(tiempos.promedioGeneral), "día", "días")}
        subtitle="promedio por etapa en el periodo"
      />
      {conDatos.length === 0 ? (
        <EmptyState
          size="compact"
          icon={ChartNoAxesColumn}
          title="Sin cambios de etapa en el periodo"
          description="El tiempo se mide cuando una oportunidad sale de una etapa: avanza, se gana o se pierde."
        />
      ) : (
        <ul aria-label="Días promedio por etapa" className="flex flex-col gap-3 px-5 pb-4">
          {tiempos.etapas.map((t) => {
            const esLenta = t === lenta;
            const ancho = t.promedio === null ? 0 : Math.max(2, (t.promedio / maximo) * 100);
            return (
              <li key={t.etapa} className="grid grid-cols-3 items-center gap-3">
                <Link
                  href={rutas.etapa(t.etapa)}
                  className="truncate text-label text-text hover:underline focus-visible:underline"
                >
                  {t.etapa}
                </Link>
                <svg aria-hidden className="h-3 w-full overflow-hidden rounded-swatch bg-surface-sunken">
                  <TextureDefs idPrefix={id} textures={[TEXTURA_TIEMPO]} />
                  {t.promedio !== null && <rect width={`${ancho}%`} height="100%" fill={textureFill(id, TEXTURA_TIEMPO)} />}
                </svg>
                <span className={`text-right text-label tabular-nums ${esLenta ? "text-accent" : "text-text-muted"}`}>
                  {t.promedio === null ? "Sin datos" : plural(Math.round(t.promedio), "día", "días")}
                  <span className="sr-only">
                    {` · ${plural(t.muestras, "oportunidad", "oportunidades")}`}
                    {esLenta ? " · la etapa más lenta" : ""}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <CardFooter>
        {lenta?.promedio != null ? (
          <span>
            El cuello de botella está en <strong className="text-text">{lenta.etapa}</strong>:{" "}
            {plural(Math.round(lenta.promedio), "día", "días")} en promedio.
          </span>
        ) : (
          <span>Se mide con las oportunidades que cambiaron de etapa en el periodo.</span>
        )}
      </CardFooter>
    </Card>
  );
}

// ─── 6. Motivos de pérdida ───────────────────────────────────────────────────

function TarjetaMotivos({ filas }: { filas: FilaMotivo[] }) {
  const router = useRouter();
  const total = filas.reduce((s, f) => s + f.oportunidades, 0);
  const valor = filas.reduce((s, f) => s + f.valor, 0);

  const columnas: RecordTableColumn<FilaMotivo>[] = [
    {
      id: "motivo",
      header: "Motivo",
      rowHeader: true,
      cell: (f) => (
        <Link href={rutas.motivo(f.motivo)} className="text-body-strong text-text hover:underline focus-visible:underline">
          {f.motivo}
        </Link>
      ),
    },
    { id: "oportunidades", header: "Oportunidades", align: "end", cell: (f) => fmtEntero.format(f.oportunidades) },
    { id: "valor", header: "Valor perdido", align: "end", cell: (f) => formatoMoneda(f.valor) },
  ];

  return (
    <Card>
      <CardHeader title="Motivos de pérdida" value={fmtEntero.format(total)} subtitle={`perdidas · ${formatoMoneda(valor)}`} />
      <RecordTable
        caption="Motivos de pérdida, de más a menos frecuente"
        columns={columnas}
        rows={filas}
        getRowId={(f) => f.motivo}
        rowAction={{
          icon: ArrowUpRight,
          label: (f) => `Ver oportunidades perdidas por “${f.motivo}” en Pipeline`,
          onAction: (f) => router.push(rutas.motivo(f.motivo)),
        }}
        empty={
          <EmptyState
            size="compact"
            title="Sin oportunidades perdidas en el periodo"
            description="Cuando marques una como Perdida, su motivo aparecerá aquí."
          />
        }
      />
      {filas[0] && (
        <CardFooter>
          <span>
            <strong className="text-text">{filas[0].motivo}</strong> explica{" "}
            {plural(filas[0].oportunidades, "pérdida", "pérdidas")} de {total}.
          </span>
        </CardFooter>
      )}
    </Card>
  );
}

// ─── 7. Tendencia ────────────────────────────────────────────────────────────

const SERIES = [
  { clave: "leads", nombre: "Leads nuevos", textura: textureFor(0) },
  { clave: "ganadas", nombre: "Ganadas", textura: textureFor(1) },
] as const;

const COLUMNAS_TENDENCIA: RecordTableColumn<MesTendencia>[] = [
  { id: "mes", header: "Mes", rowHeader: true, cell: (m) => m.etiquetaLarga },
  { id: "leads", header: "Leads nuevos", align: "end", cell: (m) => m.leads },
  { id: "ganadas", header: "Ganadas", align: "end", cell: (m) => m.ganadas },
];

function TarjetaTendencia({ meses }: { meses: ReturnType<typeof tendencia> }) {
  const id = useId();
  const maximo = Math.max(1, ...meses.flatMap((m) => [m.leads, m.ganadas]));
  const ancho = 100 / meses.length;
  const barra = ancho * 0.3;
  const totalLeads = meses.reduce((s, m) => s + m.leads, 0);
  const totalGanadas = meses.reduce((s, m) => s + m.ganadas, 0);
  const ultimo = meses[meses.length - 1];

  return (
    <Card>
      <CardHeader
        title="Tendencia"
        value={fmtEntero.format(totalLeads)}
        subtitle={`leads y ${plural(totalGanadas, "ganada", "ganadas")} en 6 meses`}
        actions={
          <ul aria-label="Series" className="flex flex-wrap gap-4">
            {SERIES.map((s) => (
              <li key={s.clave} className="flex items-center gap-2 text-caption text-text-muted">
                <TextureSwatch texture={s.textura} />
                {s.nombre}
              </li>
            ))}
          </ul>
        }
      />
      <div className="flex flex-col gap-2 px-5 pb-4">
        <svg role="img" aria-label="Leads nuevos y ganadas por mes" className="h-chart-height w-full">
          <TextureDefs idPrefix={id} textures={SERIES.map((s) => s.textura)} />
          {[0, 0.5, 1].map((f) => (
            <line key={f} x1="0" x2="100%" y1={`${8 + (1 - f) * 84}%`} y2={`${8 + (1 - f) * 84}%`} className="stroke-border" />
          ))}
          {meses.map((m, i) =>
            SERIES.map((s, j) => {
              const valor = m[s.clave];
              const alto = (valor / maximo) * 84;
              const x = i * ancho + ancho / 2 - barra + j * barra;
              return (
                <g key={`${m.clave}-${s.clave}`}>
                  {valor > 0 && (
                    <rect
                      x={`${x}%`}
                      width={`${barra * 0.9}%`}
                      y={`${92 - alto}%`}
                      height={`${alto}%`}
                      fill={textureFill(id, s.textura)}
                      className="stroke-border-strong"
                    />
                  )}
                  <text
                    x={`${x + (barra * 0.9) / 2}%`}
                    y={`${92 - alto - 2}%`}
                    textAnchor="middle"
                    className="fill-text-muted text-micro tabular-nums"
                  >
                    {valor}
                  </text>
                </g>
              );
            }),
          )}
        </svg>
        <div aria-hidden className="grid grid-cols-6 text-center text-caption text-text-muted">
          {meses.map((m) => (
            <span key={m.clave}>{m.etiqueta}</span>
          ))}
        </div>
        <div className="sr-only">
          <RecordTable
            caption="Leads nuevos y ganadas por mes, últimos 6 meses"
            columns={COLUMNAS_TENDENCIA}
            rows={meses}
            getRowId={(m) => m.clave}
          />
        </div>
      </div>
      <CardFooter>
        <span>
          En {ultimo.etiquetaLarga.split(" ")[0]} van <strong className="text-text">{plural(ultimo.leads, "lead", "leads")}</strong> y{" "}
          {plural(ultimo.ganadas, "ganada", "ganadas")} (mes en curso).
        </span>
      </CardFooter>
    </Card>
  );
}

// ─── 8. Disciplina de seguimiento ────────────────────────────────────────────

function TarjetaDisciplina({ tareasVencidas, sinProximoPaso }: { tareasVencidas: number; sinProximoPaso: number }) {
  const router = useRouter();
  const todoBien = tareasVencidas === 0 && sinProximoPaso === 0;

  return (
    <Card>
      <CardHeader title="Disciplina de seguimiento" variant="title" meta="Hoy, sin importar el periodo" />
      <div className="grid gap-4 px-5 pb-4 sm:grid-cols-2">
        <Link
          href={rutas.tareasVencidas()}
          className="flex flex-col gap-1 rounded-panel bg-surface-raised p-panel-padding hover:bg-surface-hover focus-visible:bg-surface-hover"
        >
          <span className="text-label text-text-muted">Tareas vencidas</span>
          <span className={`text-headline tabular-nums ${tareasVencidas > 0 ? "text-danger" : "text-text"}`}>
            {fmtEntero.format(tareasVencidas)}
          </span>
          <span className="text-caption text-text-muted">pendientes con fecha anterior a hoy</span>
        </Link>
        <Link
          href={rutas.sinProximoPaso()}
          className="flex flex-col gap-1 rounded-panel bg-surface-raised p-panel-padding hover:bg-surface-hover focus-visible:bg-surface-hover"
        >
          <span className="text-label text-text-muted">Oportunidades sin próximo paso</span>
          <span className="text-headline tabular-nums text-text">{fmtEntero.format(sinProximoPaso)}</span>
          <span className="text-caption text-text-muted">abiertas sin ninguna tarea pendiente</span>
        </Link>
      </div>
      <CardFooter>
        <span>{todoBien ? "Todo al día: cada oportunidad tiene su próximo paso." : "Ponte al día desde Hoy."}</span>
        <Button variant="ghost" size="sm" icon={ArrowRight} iconPosition="end" onClick={() => router.push("/")}>
          Ir a Hoy
        </Button>
      </CardFooter>
    </Card>
  );
}
