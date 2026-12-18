"use client";

import { useState } from "react";
import { CalendarClock, CalendarPlus } from "lucide-react";
import { Button, Card, CardHeader, EmptyState, TaskGroup, TaskRow, useToast, type TaskGroupTone } from "@dashces/ui";
import { PanelCompletar, type ResultadoCompletar } from "@/components/hoy/PanelCompletar";
import { PanelPosponer } from "@/components/hoy/PanelPosponer";
import { usePanelNuevo } from "@/components/nuevo/PanelNuevo";
import {
  HOY,
  TIPO_TAREA,
  completarTarea,
  eliminarActividad,
  eliminarTarea,
  posponerTarea,
  reabrirTarea,
  siguientePasoSugerido,
  tituloConVerbo,
} from "@/lib/crm";
import type { DatosCRM } from "@/lib/estado";
import { fechaCorta, plural, vencimientoRelativo } from "@/lib/formato";
import { tareasPendientes } from "@/lib/oportunidad";
import type { EtapaAbierta, Oportunidad, Tarea } from "@/lib/tipos";

interface Props {
  datos: DatosCRM;
  oportunidad: Oportunidad;
  nombreEmpresa: string;
}

function grupo(tarea: Tarea): { label: string; tone: TaskGroupTone } {
  if (tarea.vencimiento < HOY) return { label: "Vencida", tone: "overdue" };
  if (tarea.vencimiento === HOY) return { label: "Hoy", tone: "today" };
  return { label: "Próximo", tone: "upcoming" };
}

/** La tarea pendiente más cercana de la oportunidad, con Completar y Posponer. */
export function ProximoPaso({ datos, oportunidad: o, nombreEmpresa }: Props) {
  const { toast } = useToast();
  const { abrir } = usePanelNuevo();
  const [completando, setCompletando] = useState<Tarea | null>(null);
  const [posponiendo, setPosponiendo] = useState<Tarea | null>(null);

  const pendientes = tareasPendientes(datos, o.id);
  const tarea = pendientes[0];
  const otras = pendientes.length - 1;

  function agendar() {
    abrir("tarea", {
      empresaId: o.empresaId,
      oportunidadId: o.id,
      ...siguientePasoSugerido(o.etapa as EtapaAbierta, nombreEmpresa),
    });
  }

  function alCompletar(t: Tarea) {
    completarTarea(t.id);
    setCompletando(t);
  }

  function alCerrarCompletar({ actividadId, tareaId }: ResultadoCompletar) {
    const t = completando;
    setCompletando(null);
    if (!t) return;
    const extras = [actividadId && "actividad registrada", tareaId && "siguiente tarea creada"].filter(Boolean);
    toast({
      title: "Tarea completada",
      description: [tituloConVerbo(t.titulo), ...extras].join(" · "),
      tone: "success",
      action: {
        label: "Deshacer",
        onClick: () => {
          reabrirTarea(t.id);
          if (actividadId) eliminarActividad(actividadId);
          if (tareaId) eliminarTarea(tareaId);
        },
      },
    });
  }

  function alPosponer(t: Tarea, fecha: string) {
    const anterior = t.vencimiento;
    posponerTarea(t.id, fecha);
    setPosponiendo(null);
    toast({
      title: "Tarea pospuesta",
      description: `${tituloConVerbo(t.titulo)} · ${fechaCorta(fecha)}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => posponerTarea(t.id, anterior) },
    });
  }

  const g = tarea ? grupo(tarea) : null;
  const titulo = tarea ? tituloConVerbo(tarea.titulo) : "";

  return (
    <Card inset="compact">
      <CardHeader
        variant="title"
        title="Próximo paso"
        meta={otras > 0 ? `${plural(otras, "tarea pendiente más", "tareas pendientes más")}` : undefined}
        actions={
          tarea ? (
            <Button variant="ghost" size="sm" icon={CalendarPlus} onClick={agendar}>
              Agregar tarea
            </Button>
          ) : undefined
        }
      />
      {tarea && g ? (
        <div className="flex flex-col gap-3">
          <TaskGroup label={g.label} tone={g.tone}>
            <TaskRow
              title={titulo}
              meta={`${TIPO_TAREA[tarea.tipo]} · Prioridad ${tarea.prioridad.toLowerCase()}`}
              due={vencimientoRelativo(tarea.vencimiento, HOY, tarea.hora)}
              dueEmphasis={tarea.vencimiento === HOY}
              status={tarea.vencimiento < HOY ? "overdue" : "pending"}
              onDoneChange={(done) => done && alCompletar(tarea)}
              action={{ icon: CalendarClock, label: `Posponer: ${titulo}`, onClick: () => setPosponiendo(tarea) }}
            />
          </TaskGroup>
          <div className="flex flex-wrap gap-2 px-card-inset-compact pb-3">
            <Button variant="secondary" size="sm" onClick={() => alCompletar(tarea)}>
              Completar
            </Button>
            <Button variant="ghost" size="sm" icon={CalendarClock} onClick={() => setPosponiendo(tarea)}>
              Posponer
            </Button>
          </div>
        </div>
      ) : (
        <EmptyState
          size="compact"
          icon={CalendarPlus}
          title="Sin próximo paso"
          description="Sin una tarea agendada, esta oportunidad puede quedarse estancada. Decide qué sigue y ponle fecha."
          action={
            <Button icon={CalendarPlus} onClick={agendar}>
              Agendar próximo paso
            </Button>
          }
        />
      )}

      <PanelCompletar tarea={completando} datos={datos} onCerrar={alCerrarCompletar} />
      <PanelPosponer tarea={posponiendo} onCerrar={() => setPosponiendo(null)} onPosponer={alPosponer} />
    </Card>
  );
}
