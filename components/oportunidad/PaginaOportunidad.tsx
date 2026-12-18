"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CircleCheck, CircleX, Pencil, RefreshCw, SearchX } from "lucide-react";
import { Button, Card, EmptyState, HeroPanel, PageHeader, StatCard, useToast } from "@dashces/ui";
import { PanelCerrar, type Cierre, type CierreGuardado } from "@/components/pipeline/PanelCerrar";
import { config } from "@/lib/datos";
import { HOY } from "@/lib/crm";
import { reintentarCarga, restablecerDatos, useCRM, type DatosCRM } from "@/lib/estado";
import { enlaceAccion, enlaceTexto } from "@/lib/estilos";
import { diasEntre, fechaLarga, fechaMedia, monto, plural } from "@/lib/formato";
import { editarOportunidad, restaurarOportunidad, type CambiosOportunidad } from "@/lib/oportunidad";
import { deshacer, filasPipeline, marcarGanada, marcarPerdida } from "@/lib/pipeline";
import type { EtapaAbierta, Oportunidad } from "@/lib/tipos";
import { ColumnaLateral } from "./ColumnaLateral";
import { Historial } from "./Historial";
import { IndicadorEtapas } from "./IndicadorEtapas";
import { PanelEditar } from "./PanelEditar";
import { ProximoPaso } from "./ProximoPaso";

function Volver() {
  return (
    <Link href="/pipeline" className={`${enlaceAccion} self-start`}>
      <ArrowLeft aria-hidden className="size-icon" />
      Pipeline
    </Link>
  );
}

/** Estado de carga: mientras se leen los datos guardados en el navegador. */
export function CargandoOportunidad() {
  return (
    <>
      <Volver />
      <PageHeader title="Oportunidad" description="Cargando…" />
      <Card as="div" aria-busy="true">
        <p role="status" className="px-card-inset-default py-10 text-label text-text-muted">
          Cargando la oportunidad…
        </p>
      </Card>
    </>
  );
}

export function PaginaOportunidad({ id }: { id: string }) {
  const crm = useCRM();
  const router = useRouter();

  if (crm.estado === "cargando") return <CargandoOportunidad />;

  if (crm.estado === "error") {
    return (
      <>
        <Volver />
        <PageHeader title="Oportunidad" />
        <Card as="div" role="alert">
          <div className="flex flex-col items-start gap-4 px-card-inset-default py-10">
            <div className="flex flex-col gap-1">
              <h2 className="text-body-strong text-text">No se pudo cargar la oportunidad</h2>
              <p className="text-label text-text-muted">
                {crm.mensaje} Intenta de nuevo o restablece los datos de ejemplo; los cambios guardados en este
                navegador se perderán.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button icon={RefreshCw} onClick={reintentarCarga}>
                Reintentar
              </Button>
              <Button variant="secondary" onClick={restablecerDatos}>
                Restablecer datos
              </Button>
            </div>
          </div>
        </Card>
      </>
    );
  }

  const oportunidad = crm.datos.oportunidades.find((o) => o.id === id);
  if (!oportunidad) {
    return (
      <>
        <Volver />
        <PageHeader title="Oportunidad no encontrada" />
        <Card as="div">
          <EmptyState
            icon={SearchX}
            title="No encontramos esta oportunidad"
            description={`No hay ninguna oportunidad con el identificador “${id}”. Puede que se haya restablecido la información de este navegador o que el enlace esté incompleto.`}
            action={<Button onClick={() => router.push("/pipeline")}>Ir a Pipeline</Button>}
          />
        </Card>
      </>
    );
  }

  return <Contenido datos={crm.datos} oportunidad={oportunidad} />;
}

// ── Contenido ──────────────────────────────────────────────────────────────

function textoCierreEstimado(o: Oportunidad): string {
  if (!o.fechaCierreEstimada) return "sin fecha definida";
  const dias = diasEntre(HOY, o.fechaCierreEstimada);
  if (dias === 0) return "es hoy";
  if (dias > 0) return `faltan ${plural(dias, "día", "días")}`;
  return `pasó hace ${plural(-dias, "día", "días")}; actualízala`;
}

function Contenido({ datos, oportunidad: o }: { datos: DatosCRM; oportunidad: Oportunidad }) {
  const { toast } = useToast();
  const [cierre, setCierre] = useState<Cierre | null>(null);
  const [editando, setEditando] = useState(false);

  const abierta = o.estado === "Abierta";
  const empresa = datos.empresas.find((e) => e.id === o.empresaId);
  const nombreEmpresa = empresa?.nombre ?? "Empresa sin nombre";
  const fila = filasPipeline(datos).find((f) => f.oportunidad.id === o.id);
  const etapaActual = abierta ? (o.etapa as EtapaAbierta) : null;
  const probabilidadDefecto = etapaActual ? config.probabilidadPorEtapa[etapaActual] : null;

  function guardarCierre(guardado: CierreGuardado) {
    setCierre(null);
    if (guardado.resultado === "Ganada") {
      const respaldo = marcarGanada(o.id, guardado.ganancia);
      if (!respaldo) return;
      toast({
        title: `${nombreEmpresa}: oportunidad ganada`,
        description: [
          monto(guardado.ganancia.valorFinal),
          guardado.ganancia.proyecto ? "Proyecto creado en Arranque" : null,
        ]
          .filter(Boolean)
          .join(" · "),
        tone: "success",
        action: { label: "Deshacer", onClick: () => deshacer(respaldo) },
      });
    } else {
      const respaldo = marcarPerdida(o.id, guardado.motivo);
      if (!respaldo) return;
      toast({
        title: `${nombreEmpresa}: oportunidad perdida`,
        description: guardado.motivo,
        tone: "success",
        action: { label: "Deshacer", onClick: () => deshacer(respaldo) },
      });
    }
  }

  function guardarEdicion(cambios: CambiosOportunidad) {
    setEditando(false);
    const anterior = editarOportunidad(o.id, cambios);
    if (!anterior) return;
    toast({
      title: "Oportunidad actualizada",
      description: cambios.nombre,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurarOportunidad(anterior) },
    });
  }

  const descripcion: ReactNode = (
    <>
      {empresa ? (
        <Link href={`/empresas?empresa=${empresa.id}`} className={enlaceTexto}>
          {empresa.nombre}
        </Link>
      ) : (
        nombreEmpresa
      )}
      {` · ${o.servicio} · Responsable: ${o.responsable}`}
    </>
  );

  return (
    <>
      <Volver />
      <PageHeader
        title={o.nombre}
        description={descripcion}
        actions={
          abierta ? (
            <div className="flex flex-wrap gap-2">
              <Button icon={CircleCheck} onClick={() => setCierre({ oportunidadId: o.id, resultado: "Ganada" })}>
                Marcar como ganada
              </Button>
              <Button
                variant="secondary"
                icon={CircleX}
                onClick={() => setCierre({ oportunidadId: o.id, resultado: "Perdida" })}
              >
                Marcar como perdida
              </Button>
              <Button variant="secondary" icon={Pencil} onClick={() => setEditando(true)}>
                Editar
              </Button>
            </div>
          ) : undefined
        }
      />

      {!abierta && <Resultado oportunidad={o} />}

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard
          label={abierta ? "Valor" : "Valor final"}
          value={monto(o.valor)}
          subtitle={
            abierta ? `${monto(Math.round((o.valor * o.probabilidad) / 100))} ponderado` : `oportunidad ${o.estado.toLowerCase()}`
          }
        />
        <StatCard
          label="Probabilidad"
          value={`${o.probabilidad}%`}
          subtitle={
            probabilidadDefecto === null
              ? "oportunidad cerrada"
              : probabilidadDefecto === o.probabilidad
                ? `por defecto de ${etapaActual}`
                : `ajustada; en ${etapaActual} es ${probabilidadDefecto}%`
          }
        />
        {abierta ? (
          <StatCard
            label="Cierre estimado"
            value={o.fechaCierreEstimada ? fechaMedia(o.fechaCierreEstimada) : "—"}
            subtitle={textoCierreEstimado(o)}
          />
        ) : (
          <StatCard
            label="Fecha de cierre"
            value={o.fechaCierre ? fechaMedia(o.fechaCierre) : "—"}
            subtitle={
              o.fechaCierreEstimada ? `estimada para el ${fechaMedia(o.fechaCierreEstimada)}` : "sin fecha estimada"
            }
          />
        )}
      </div>

      <IndicadorEtapas oportunidad={o} nombreEmpresa={nombreEmpresa} />

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          {abierta && <ProximoPaso datos={datos} oportunidad={o} nombreEmpresa={nombreEmpresa} />}
          <Historial datos={datos} oportunidad={o} />
        </div>
        <ColumnaLateral datos={datos} oportunidad={o} onEditar={() => setEditando(true)} />
      </div>

      {abierta && fila && (
        <>
          <PanelCerrar
            cierre={cierre}
            abiertas={[fila]}
            onCerrar={() => setCierre(null)}
            onGuardar={guardarCierre}
          />
          <PanelEditar
            abierto={editando}
            datos={datos}
            oportunidad={o}
            onCerrar={() => setEditando(false)}
            onGuardar={guardarEdicion}
          />
        </>
      )}
    </>
  );
}

/** Resultado de una oportunidad cerrada: ganada con su valor o perdida con su motivo. */
function Resultado({ oportunidad: o }: { oportunidad: Oportunidad }) {
  const ganada = o.estado === "Ganada";
  return (
    <Card inset="compact" aria-label="Resultado de la oportunidad">
      <HeroPanel
        label={o.fechaCierre ? `Resultado · ${fechaLarga(o.fechaCierre)}` : "Resultado"}
        headline={ganada ? `Ganada por ${monto(o.valor)}.` : "Perdida."}
        secondary={ganada ? "La empresa ya es cliente." : `Motivo: ${o.motivoPerdida ?? "sin registrar"}.`}
      />
      <p className="px-card-inset-compact py-3 text-caption text-text-muted">
        Esta oportunidad está cerrada: solo se puede consultar.
      </p>
    </Card>
  );
}
