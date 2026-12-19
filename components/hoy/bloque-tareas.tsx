"use client";

import { Card, CardHeader, EmptyState, TaskGroup, TaskRow } from "@dashces/ui";
import { CalendarCheck, CalendarClock } from "lucide-react";
import type { DatosCrm } from "@/lib/estado";
import type { TareasDeHoy } from "@/lib/consultas";
import {
  etiquetaTipo,
  rutaEmpresa,
  rutaOportunidad,
  tituloTarea,
} from "@/lib/consultas";
import { fechaRelativa } from "@/lib/fechas";
import { plural } from "@/lib/formato";
import type { Tarea } from "@/lib/tipos";
import { EnlaceAccion, EnlaceTexto } from "@/components/enlace";

interface Props {
  datos: DatosCrm;
  grupos: TareasDeHoy;
  hoy: string;
  alCompletar: (tarea: Tarea) => void;
  alReabrir: (tarea: Tarea) => void;
  alPosponer: (tarea: Tarea) => void;
}

export function BloqueTareas({ datos, grupos, hoy, alCompletar, alReabrir, alPosponer }: Props) {
  const pendientes = grupos.vencidas.length + grupos.hoy.length + grupos.proximas.length;
  const sinTareasHoy = grupos.hoy.length === 0 && grupos.hechasHoy.length === 0;

  function meta(tarea: Tarea) {
    const empresa = datos.empresas.find((e) => e.id === tarea.empresaId);
    const opp = tarea.oportunidadId
      ? datos.oportunidades.find((o) => o.id === tarea.oportunidadId)
      : undefined;
    const nombre = empresa?.nombre ?? "Empresa";
    return (
      <>
        {etiquetaTipo(tarea.tipo)} ·{" "}
        {opp ? (
          <EnlaceTexto href={rutaOportunidad(opp.id)} title={`Abrir oportunidad ${opp.nombre}`}>
            {nombre}
          </EnlaceTexto>
        ) : (
          <EnlaceTexto href={rutaEmpresa(tarea.empresaId)} title={`Abrir ${nombre}`}>
            {nombre}
          </EnlaceTexto>
        )}{" "}
        · Prioridad {tarea.prioridad.toLowerCase()}
      </>
    );
  }

  function fila(tarea: Tarea, estado: "pending" | "overdue" | "done", due: string, enfatizar = false) {
    const titulo = tituloTarea(tarea);
    return (
      <TaskRow
        key={tarea.id}
        title={titulo}
        meta={meta(tarea)}
        due={due}
        dueEmphasis={enfatizar}
        status={estado}
        onDoneChange={(hecha) => (hecha ? alCompletar(tarea) : alReabrir(tarea))}
        action={
          estado === "done"
            ? undefined
            : { icon: CalendarClock, label: `Posponer: ${titulo}`, onClick: () => alPosponer(tarea) }
        }
      />
    );
  }

  return (
    <Card inset="compact">
      <CardHeader variant="title" title="Tareas" meta={plural(pendientes, "pendiente", "pendientes")} />

      {grupos.vencidas.length > 0 && (
        <TaskGroup label="Vencidas" tone="overdue">
          {grupos.vencidas.map((t) => fila(t, "overdue", fechaRelativa(t.vencimiento, hoy)))}
        </TaskGroup>
      )}

      {sinTareasHoy ? (
        <EmptyState
          size="compact"
          icon={CalendarCheck}
          title="Sin tareas para hoy"
          description="Aprovecha para darles un próximo paso a las oportunidades que no lo tienen."
          action={<EnlaceAccion href="#sin-proximo-paso">Ver oportunidades sin próximo paso</EnlaceAccion>}
        />
      ) : (
        <TaskGroup label="Hoy" tone="today">
          {grupos.hoy.map((t) => fila(t, "pending", t.hora ?? "Hoy", true))}
          {grupos.hechasHoy.map((t) => fila(t, "done", "Hoy"))}
        </TaskGroup>
      )}

      {grupos.proximas.length > 0 && (
        <TaskGroup label="Próximos 7 días" tone="upcoming">
          {grupos.proximas.map((t) => {
            const fecha = fechaRelativa(t.vencimiento, hoy);
            return fila(t, "pending", t.hora ? `${fecha} · ${t.hora}` : fecha);
          })}
        </TaskGroup>
      )}
    </Card>
  );
}
