"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  CardFooter,
  CardHeader,
  EmptyState,
  FunnelChart,
  PageHeader,
  RecordTable,
  SegmentedControl,
  StatCard,
  getFunnelSteps,
  getLargestDrop,
} from "@dashces/ui";
import { ArrowUpRight, ChartColumn, CircleCheck, LoaderCircle } from "lucide-react";
import { HOY } from "@/lib/datos";
import { useCrm, type DatosCrm } from "@/lib/estado";
import { oportunidadesSinProximoPaso } from "@/lib/consultas";
import { formatoMonto, plural } from "@/lib/formato";
import {
  MINIMO_PARA_TASA,
  comparacionFuentes,
  cuelloDeBotella,
  embudo,
  etiquetaRango,
  indicadores,
  motivosDePerdida,
  porFuente,
  rangosDe,
  rutaPipeline,
  tendencia,
  tiemposPorEtapa,
  type EtapaEmbudo,
  type FilaFuente,
  type FilaMotivo,
  type Indicadores,
  type Periodo,
} from "@/lib/metricas";
import {
  formatoDias,
  formatoNumero,
  formatoPorcentaje,
  tendenciaConteo,
  tendenciaDias,
  tendenciaMonto,
  tendenciaTasa,
} from "@/components/metricas/formato";
import { GraficaTendencia } from "@/components/metricas/grafica-tendencia";
import { TiempoEtapas } from "@/components/metricas/tiempo-etapas";
import { EnlaceAccion, EnlaceTexto } from "@/components/enlace";

const PERIODOS: { value: Periodo; label: string }[] = [
  { value: "mes", label: "Este mes" },
  { value: "trimestre", label: "3 meses" },
  { value: "ano", label: "Este año" },
];

const NOMBRE_PERIODO: Record<Periodo, string> = {
  mes: "Este mes",
  trimestre: "Últimos 3 meses",
  ano: "Este año",
};

export function PaginaMetricas() {
  const { estado, datos, reintentar, restablecer } = useCrm();
  const [periodo, setPeriodo] = useState<Periodo>("mes");
  const rangos = useMemo(() => rangosDe(periodo, HOY), [periodo]);
  const refActual = etiquetaRango(rangos.actual, HOY);
  const refAnterior = etiquetaRango(rangos.anterior, HOY);

  const selector = (
    <SegmentedControl<Periodo>
      aria-label="Periodo"
      options={PERIODOS}
      value={periodo}
      onValueChange={setPeriodo}
    />
  );
  const encabezado = (
    <PageHeader
      title="Métricas"
      description={`${NOMBRE_PERIODO[periodo]} · ${refActual} · comparado con ${refAnterior}`}
      actions={estado === "listo" ? selector : undefined}
    />
  );

  if (estado === "cargando") {
    return (
      <>
        {encabezado}
        <Card as="div" aria-busy="true">
          <p role="status" className="flex items-center gap-3 px-5 py-10 text-label text-text-muted">
            <LoaderCircle
              aria-hidden
              strokeWidth={1.5}
              className="size-icon animate-spin motion-reduce:animate-none"
            />
            Calculando tus métricas…
          </p>
        </Card>
      </>
    );
  }

  if (estado === "error") {
    return (
      <>
        {encabezado}
        <Card role="alert">
          <CardHeader variant="title" title="No pudimos calcular tus métricas" />
          <div className="flex flex-col gap-4 px-5 pb-5">
            <p className="text-label text-text-muted">
              Los datos guardados en este navegador no se pudieron leer. Vuelve a intentarlo o
              restablece los datos de ejemplo; esto borra los cambios que hayas hecho.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={reintentar}>Reintentar</Button>
              <Button variant="secondary" onClick={restablecer}>
                Restablecer datos
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  return (
    <>
      {encabezado}
      <Contenido
        datos={datos}
        periodo={periodo}
        alCambiarPeriodo={setPeriodo}
        refAnterior={refAnterior}
        rangos={rangos}
      />
    </>
  );
}

interface ContenidoProps {
  datos: DatosCrm;
  periodo: Periodo;
  alCambiarPeriodo: (p: Periodo) => void;
  refAnterior: string;
  rangos: ReturnType<typeof rangosDe>;
}

function Contenido({ datos, periodo, alCambiarPeriodo, refAnterior, rangos }: ContenidoProps) {
  const router = useRouter();

  const m = useMemo(() => {
    const actual = indicadores(datos, rangos.actual, rangos.meses, true);
    const anterior = indicadores(datos, rangos.anterior, rangos.meses, false);
    const etapasEmbudo = embudo(datos, rangos.actual);
    const tiempos = tiemposPorEtapa(datos, rangos.actual, HOY);
    const fuentes = porFuente(datos, rangos.actual);
    return {
      actual,
      anterior,
      etapasEmbudo,
      tiempos,
      cuello: cuelloDeBotella(tiempos),
      fuentes,
      comparacion: comparacionFuentes(fuentes),
      motivos: motivosDePerdida(datos, rangos.actual),
      meses: tendencia(datos, HOY),
      vencidas: datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento < HOY).length,
      sinPaso: oportunidadesSinProximoPaso(datos, HOY).length,
    };
  }, [datos, rangos]);

  const { actual } = m;
  const sinMovimiento =
    actual.empresasIdentificadas === 0 &&
    actual.leadsNuevos === 0 &&
    actual.cerradas === 0 &&
    actual.contactadas === 0;

  const otroPeriodo: Periodo | null = periodo === "trimestre" ? null : "trimestre";
  const botonOtroPeriodo = otroPeriodo ? (
    <Button variant="secondary" onClick={() => alCambiarPeriodo(otroPeriodo)}>
      Ver últimos 3 meses
    </Button>
  ) : undefined;

  const disciplina = <Disciplina vencidas={m.vencidas} sinPaso={m.sinPaso} />;

  if (sinMovimiento) {
    return (
      <>
        <Card as="div">
          <EmptyState
            icon={ChartColumn}
            title="Sin movimiento en este periodo"
            description={`No hay empresas nuevas, leads ni oportunidades cerradas. Para calcular tasas hacen falta al menos ${MINIMO_PARA_TASA} oportunidades contactadas o cerradas.`}
            action={botonOtroPeriodo}
          />
        </Card>
        {disciplina}
      </>
    );
  }

  const go = (ruta: string) => router.push(ruta);

  return (
    <>
      <AvisoDatos actual={actual} accion={botonOtroPeriodo} />

      <IndicadoresPrincipales actual={actual} anterior={m.anterior} ref_={refAnterior} />

      <div className="grid gap-4 lg:grid-cols-3">
        <Embudo etapas={m.etapasEmbudo} className="lg:col-span-2" />
        <Diagnostico mensajes={mensajesDiagnostico(m)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <PorFuente filas={m.fuentes} comparacion={m.comparacion} alAbrir={go} className="lg:col-span-2" />
        <Card>
          <CardHeader
            title="Tiempo en cada etapa"
            value={m.tiempos.promedio === null ? "—" : formatoDias(m.tiempos.promedio)}
            subtitle="promedio por etapa"
          />
          <TiempoEtapas tiempos={m.tiempos} cuello={m.cuello?.etapa ?? null} />
          <CardFooter>
            <span>
              {m.cuello ? (
                <>
                  <strong className="text-text">{m.cuello.etapa}</strong> es el cuello de botella:{" "}
                  {formatoNumero(Math.round(m.cuello.veces * 10) / 10)} veces el promedio.
                </>
              ) : (
                "Ninguna etapa pasa del doble del promedio."
              )}
            </span>
          </CardFooter>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <MotivosPerdida filas={m.motivos} alAbrir={go} />
        <Card className="lg:col-span-2">
          <CardHeader
            title="Tendencia"
            value={formatoNumero(m.meses.reduce((s, x) => s + x.leads, 0))}
            subtitle={`leads y ${plural(
              m.meses.reduce((s, x) => s + x.ganadas, 0),
              "ganada",
              "ganadas",
            )} en los últimos 6 meses`}
          />
          <GraficaTendencia meses={m.meses} />
        </Card>
      </div>

      {disciplina}
    </>
  );
}

// ---------- Aviso de datos insuficientes ----------

function AvisoDatos({ actual, accion }: { actual: Indicadores; accion: ReactNode }) {
  const faltan: string[] = [];
  if (actual.tasaRespuesta === null) {
    faltan.push(
      `la tasa de respuesta necesita ${MINIMO_PARA_TASA} oportunidades contactadas y hay ${actual.contactadas} (faltan ${
        MINIMO_PARA_TASA - actual.contactadas
      })`,
    );
  }
  if (actual.tasaCierre === null) {
    faltan.push(
      `la tasa de cierre necesita ${MINIMO_PARA_TASA} oportunidades cerradas y hay ${actual.cerradas} (faltan ${
        MINIMO_PARA_TASA - actual.cerradas
      })`,
    );
  }
  if (faltan.length === 0) return null;
  const texto = faltan.join("; ");
  return (
    <Card as="div" role="status">
      <div className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-body-strong text-text">Sin datos suficientes para calcular todas las tasas</p>
          <p className="text-label text-text-muted">{texto.charAt(0).toUpperCase() + texto.slice(1)}.</p>
        </div>
        {accion}
      </div>
    </Card>
  );
}

// ---------- Indicadores ----------

function IndicadoresPrincipales({
  actual: a,
  anterior: p,
  ref_,
}: {
  actual: Indicadores;
  anterior: Indicadores;
  ref_: string;
}) {
  return (
    <section aria-label="Indicadores principales" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Empresas identificadas"
        value={formatoNumero(a.empresasIdentificadas)}
        subtitle="empresas nuevas"
        trend={tendenciaConteo(a.empresasIdentificadas, p.empresasIdentificadas, ref_)}
      />
      <StatCard
        label="Leads nuevos"
        value={formatoNumero(a.leadsNuevos)}
        subtitle="oportunidades creadas"
        trend={tendenciaConteo(a.leadsNuevos, p.leadsNuevos, ref_)}
      />
      <StatCard
        label="Tasa de respuesta"
        value={a.tasaRespuesta === null ? "—" : formatoPorcentaje(a.tasaRespuesta)}
        subtitle={
          a.tasaRespuesta === null
            ? `faltan ${MINIMO_PARA_TASA - a.contactadas} contactadas para calcularla`
            : `${a.respondieron} de ${a.contactadas} pasaron de Contactado a Conversación`
        }
        trend={tendenciaTasa(a.tasaRespuesta, p.tasaRespuesta, ref_)}
      />
      <StatCard
        label="Tasa de cierre"
        value={a.tasaCierre === null ? "—" : formatoPorcentaje(a.tasaCierre)}
        subtitle={
          a.tasaCierre === null
            ? `faltan ${MINIMO_PARA_TASA - a.cerradas} cerradas para calcularla`
            : `${plural(a.ganadas, "ganada", "ganadas")} de ${a.cerradas} cerradas`
        }
        trend={tendenciaTasa(a.tasaCierre, p.tasaCierre, ref_)}
      />
      <StatCard
        label="Ingresos ganados"
        value={formatoMonto(a.ingresos)}
        subtitle={`de ${formatoMonto(a.meta)} de meta · ${formatoPorcentaje(a.meta > 0 ? a.ingresos / a.meta : 0)}`}
        trend={tendenciaMonto(a.ingresos, p.ingresos, ref_)}
      />
      <StatCard
        label="Pipeline abierto"
        value={formatoMonto(a.pipelineTotal)}
        subtitle={`${formatoMonto(a.pipelinePonderado)} ponderado · ${plural(a.abiertas, "abierta", "abiertas")}`}
        trend={tendenciaMonto(a.pipelineTotal, p.pipelineTotal, `el ${ref_.split(" – ")[1] ?? ref_}`)}
      />
      <StatCard
        label="Ciclo de venta"
        value={a.cicloVenta === null ? "—" : formatoDias(a.cicloVenta)}
        subtitle={
          a.cicloVenta === null
            ? "sin ventas ganadas en el periodo"
            : `de creada a ganada · promedio de ${plural(a.ganadas, "venta", "ventas")}`
        }
        trend={tendenciaDias(a.cicloVenta, p.cicloVenta, ref_)}
      />
    </section>
  );
}

// ---------- Embudo ----------

function Embudo({ etapas, className }: { etapas: EtapaEmbudo[]; className?: string }) {
  const stages = etapas.map((e) => ({ label: e.etiqueta, value: e.valor }));
  const pasos = getFunnelSteps(stages);
  const caida = getLargestDrop(stages);
  const base = etapas[0].valor;
  const ganadas = etapas[etapas.length - 1].valor;

  return (
    <Card className={className}>
      <CardHeader
        title="Embudo completo"
        value={base > 0 ? formatoPorcentaje(ganadas / base) : "—"}
        subtitle={`de las empresas que entraron al embudo terminan en venta · ${ganadas} de ${base}`}
        actions={<span className="text-caption text-text-muted">% = pasan desde la etapa anterior</span>}
      />
      {base === 0 ? (
        <EmptyState
          size="compact"
          icon={ChartColumn}
          title="Ninguna empresa entró al embudo en este periodo"
          description="Cuando identifiques empresas o crees oportunidades, verás aquí cuántas avanzan."
        />
      ) : (
        <>
          <FunnelChart label="Embudo de ventas por etapa" stages={stages} />
          <nav aria-label="Abrir una etapa del embudo" className="px-card-inset-default pb-4">
            <p className="pb-2 text-caption text-text-muted">Abrir etapa en Empresas o Pipeline</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-label">
              {etapas.map((e) => (
                <li key={e.paso}>
                  <EnlaceTexto href={e.ruta}>
                    {e.paso} <span className="tabular-nums text-text-muted">{e.valor}</span>
                  </EnlaceTexto>
                </li>
              ))}
            </ul>
          </nav>
        </>
      )}
      {caida !== null && base > 0 && (
        <CardFooter>
          <span>
            La mayor caída está en <strong className="text-text">{etapas[caida].paso}</strong>: solo{" "}
            {etapas[caida].valor} de {etapas[caida - 1].valor} avanzan (
            {formatoPorcentaje(pasos[caida].rate ?? 0)}).
          </span>
        </CardFooter>
      )}
    </Card>
  );
}

// ---------- Diagnóstico ----------

function mensajesDiagnostico(m: {
  etapasEmbudo: EtapaEmbudo[];
  cuello: ReturnType<typeof cuelloDeBotella>;
  comparacion: ReturnType<typeof comparacionFuentes>;
}): string[] {
  const mensajes: string[] = [];
  const stages = m.etapasEmbudo.map((e) => ({ label: e.etiqueta, value: e.valor }));
  const caida = getLargestDrop(stages);
  if (caida !== null && m.etapasEmbudo[caida - 1].valor >= MINIMO_PARA_TASA) {
    const rate = getFunnelSteps(stages)[caida].rate ?? 0;
    mensajes.push(
      `La mayor caída está entre ${m.etapasEmbudo[caida - 1].paso} y ${m.etapasEmbudo[caida].paso}: pasan ${Math.round(
        rate * 10,
      )} de cada 10.`,
    );
  }
  if (m.cuello) {
    const veces = m.cuello.veces >= 3 ? "el triple" : "el doble";
    mensajes.push(
      `Las oportunidades pasan ${formatoDias(m.cuello.dias)} en ${m.cuello.etapa}, ${veces} que el promedio.`,
    );
  }
  if (m.comparacion) {
    mensajes.push(
      `${m.comparacion.mejor} cierra ${formatoNumero(Math.round(m.comparacion.veces * 10) / 10)} veces más que ${
        m.comparacion.peor
      }.`,
    );
  }
  return mensajes;
}

function Diagnostico({ mensajes }: { mensajes: string[] }) {
  return (
    <Card>
      <CardHeader variant="title" title="Diagnóstico" />
      {mensajes.length === 0 ? (
        <EmptyState
          size="compact"
          icon={CircleCheck}
          title="Sin hallazgos en este periodo"
          description={`Hace falta más actividad para detectar caídas o cuellos de botella: al menos ${MINIMO_PARA_TASA} oportunidades en una etapa.`}
        />
      ) : (
        <ol className="flex flex-col px-card-inset-default pb-5">
          {mensajes.map((texto, i) => (
            <li key={texto} className="flex gap-3 border-b border-border py-4 last:border-b-0">
              <span aria-hidden className="text-label-strong tabular-nums text-text-muted">
                {i + 1}
              </span>
              <p className="text-body text-text">{texto}</p>
            </li>
          ))}
        </ol>
      )}
      <CardFooter>
        <span>Calculado con reglas sobre los datos del periodo.</span>
      </CardFooter>
    </Card>
  );
}

// ---------- Por fuente ----------

function PorFuente({
  filas,
  comparacion,
  alAbrir,
  className,
}: {
  filas: FilaFuente[];
  comparacion: ReturnType<typeof comparacionFuentes>;
  alAbrir: (ruta: string) => void;
  className?: string;
}) {
  const mejorIngreso = filas.find((f) => f.ingresos > 0);
  return (
    <Card className={className}>
      <CardHeader
        variant="title"
        title="Por fuente"
        meta={filas.length > 0 ? plural(filas.length, "fuente", "fuentes") : undefined}
      />
      <RecordTable
        caption="Leads, tasa de cierre e ingresos por fuente"
        rows={filas}
        getRowId={(f) => f.fuente}
        getRowLabel={(f) => f.fuente}
        columns={[
          { id: "fuente", header: "Fuente", rowHeader: true, cell: (f) => f.fuente },
          {
            id: "leads",
            header: "Leads",
            align: "end",
            cell: (f) => <span className="tabular-nums">{f.leads}</span>,
          },
          {
            id: "cierre",
            header: "Cierre",
            align: "end",
            cell: (f) =>
              f.tasaCierre === null ? (
                <span className="text-text-muted">—</span>
              ) : (
                <span className="flex flex-col tabular-nums">
                  {formatoPorcentaje(f.tasaCierre)}
                  <span className="text-caption text-text-muted">
                    {f.ganadas} de {f.cerradas}
                  </span>
                </span>
              ),
          },
          {
            id: "ingresos",
            header: "Ingresos",
            align: "end",
            cell: (f) => <span className="tabular-nums">{formatoMonto(f.ingresos)}</span>,
          },
        ]}
        rowAction={{
          icon: ArrowUpRight,
          label: (f) => `Ver oportunidades de ${f.fuente} en Pipeline`,
          onAction: (f) => alAbrir(rutaPipeline({ fuente: f.fuente })),
        }}
        empty={
          <EmptyState
            size="compact"
            icon={ChartColumn}
            title="Sin leads ni cierres en este periodo"
            description="Cuando registres oportunidades, verás aquí qué canal trae mejores clientes."
          />
        }
      />
      {(comparacion || mejorIngreso) && (
        <CardFooter>
          <span>
            {comparacion ? (
              <>
                <strong className="text-text">{comparacion.mejor}</strong> cierra{" "}
                {formatoNumero(Math.round(comparacion.veces * 10) / 10)} veces más que {comparacion.peor}.
              </>
            ) : mejorIngreso ? (
              <>
                <strong className="text-text">{mejorIngreso.fuente}</strong> trae más ingresos:{" "}
                {formatoMonto(mejorIngreso.ingresos)}.
              </>
            ) : null}
          </span>
        </CardFooter>
      )}
    </Card>
  );
}

// ---------- Motivos de pérdida ----------

function MotivosPerdida({ filas, alAbrir }: { filas: FilaMotivo[]; alAbrir: (ruta: string) => void }) {
  const total = filas.reduce((s, f) => s + f.oportunidades, 0);
  const valor = filas.reduce((s, f) => s + f.valor, 0);
  return (
    <Card>
      <CardHeader
        variant="title"
        title="Motivos de pérdida"
        meta={total > 0 ? `${plural(total, "perdida", "perdidas")} · ${formatoMonto(valor)}` : undefined}
      />
      <RecordTable
        caption="Motivos de pérdida, del más frecuente al menos frecuente"
        rows={filas}
        getRowId={(f) => f.motivo}
        getRowLabel={(f) => f.motivo}
        columns={[
          { id: "motivo", header: "Motivo", rowHeader: true, cell: (f) => f.motivo },
          {
            id: "oportunidades",
            header: "Oport.",
            align: "end",
            cell: (f) => <span className="tabular-nums">{f.oportunidades}</span>,
          },
          {
            id: "valor",
            header: "Valor perdido",
            align: "end",
            cell: (f) => <span className="tabular-nums">{formatoMonto(f.valor)}</span>,
          },
        ]}
        rowAction={{
          icon: ArrowUpRight,
          label: (f) => `Ver perdidas por ${f.motivo} en Pipeline`,
          onAction: (f) => alAbrir(rutaPipeline({ etapa: "Perdida", motivo: f.motivo })),
        }}
        empty={
          <EmptyState
            size="compact"
            icon={CircleCheck}
            title="Ninguna oportunidad perdida"
            description="No se cerró ninguna oportunidad como perdida en este periodo."
          />
        }
      />
    </Card>
  );
}

// ---------- Disciplina de seguimiento ----------

function Disciplina({ vencidas, sinPaso }: { vencidas: number; sinPaso: number }) {
  return (
    <Card>
      <CardHeader
        variant="title"
        title="Disciplina de seguimiento"
        meta="Al día de hoy"
      />
      <div className="grid gap-4 px-card-inset-default pb-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <p className="text-label text-text-muted">Tareas vencidas</p>
          <p className={`text-display tabular-nums ${vencidas > 0 ? "text-danger" : "text-text"}`}>
            {vencidas}
          </p>
          <p className="text-caption text-text-muted">
            {vencidas > 0 ? "pendientes con fecha pasada" : "Ninguna tarea vencida"}
          </p>
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-label text-text-muted">Oportunidades sin próximo paso</p>
          <p className="text-display tabular-nums text-text">{sinPaso}</p>
          <p className="text-caption text-text-muted">abiertas sin ninguna tarea pendiente</p>
        </div>
      </div>
      <CardFooter>
        <span>
          {vencidas + sinPaso > 0
            ? "Resuélvelas desde Hoy para no enfriar oportunidades."
            : "Todo tu seguimiento está al día."}
        </span>
        <EnlaceAccion href={sinPaso > 0 && vencidas === 0 ? "/#sin-proximo-paso" : "/"}>Ir a Hoy</EnlaceAccion>
      </CardFooter>
    </Card>
  );
}
