"use client";

import Link from "next/link";
import { CalendarCheck, CalendarClock } from "lucide-react";
import { Card, CardHeader, EmptyState, TaskGroup, TaskRow, type TaskGroupTone } from "@dashces/ui";
import type { DatosCRM } from "@/lib/estado";
import { HOY, TIPO_TAREA, agruparTareas, tituloConVerbo } from "@/lib/crm";
import { plural, vencimientoRelativo } from "@/lib/formato";
import { enlaceAccion, enlaceTexto } from "@/lib/estilos";
import type { Tarea } from "@/lib/tipos";

interface Props {
  datos: DatosCRM;
  sinProximoPaso: number;
  onCompletar: (tarea: Tarea) => void;
  onReabrir: (tarea: Tarea) => void;
  onPosponer: (tarea: Tarea) => void;
}

/** Enlace al registro relacionado: la oportunidad si la hay, si no la empresa. */
function Registro({ tarea, datos }: { tarea: Tarea; datos: DatosCRM }) {
  const empresa = datos.empresas.find((e) => e.id === tarea.empresaId);
  const oportunidad = tarea.oportunidadId
    ? datos.oportunidades.find((o) => o.id === tarea.oportunidadId)
    : undefined;
  if (oportunidad) {
    return (
      <Link href={`/oportunidades/${oportunidad.id}`} className={enlaceTexto}>
        {oportunidad.nombre}
      </Link>
    );
  }
  if (empresa) {
    return (
      <Link href={`/empresas?empresa=${empresa.id}`} className={enlaceTexto}>
        {empresa.nombre}
      </Link>
    );
  }
  return null;
}

export function TarjetaTareas({ datos, sinProximoPaso, onCompletar, onReabrir, onPosponer }: Props) {
  const grupos = agruparTareas(datos.tareas, HOY);
  const pendientes = [...grupos.vencidas, ...grupos.hoy, ...grupos.proximas].filter(
    (t) => t.estado === "Pendiente",
  ).length;
  const vencidasPendientes = grupos.vencidas.filter((t) => t.estado === "Pendiente").length;
  const hoyPendientes = grupos.hoy.filter((t) => t.estado === "Pendiente").length;
  const hoyHechas = grupos.hoy.length - hoyPendientes;
  const sinTareasHoy = vencidasPendientes === 0 && hoyPendientes === 0;

  function filas(tareas: Tarea[], vencidas: boolean, deHoy: boolean) {
    return tareas.map((tarea) => {
      const titulo = tituloConVerbo(tarea.titulo);
      const hecha = tarea.estado === "Hecha";
      return (
        <TaskRow
          key={tarea.id}
          title={titulo}
          meta={
            <>
              {TIPO_TAREA[tarea.tipo]} · <Registro tarea={tarea} datos={datos} /> · Prioridad{" "}
              {tarea.prioridad.toLowerCase()}
            </>
          }
          due={vencimientoRelativo(tarea.vencimiento, HOY, tarea.hora)}
          dueEmphasis={deHoy}
          status={hecha ? "done" : vencidas ? "overdue" : "pending"}
          doneLabel="Hecha"
          onDoneChange={(done) => (done ? onCompletar(tarea) : onReabrir(tarea))}
          action={
            hecha
              ? undefined
              : { icon: CalendarClock, label: `Posponer: ${titulo}`, onClick: () => onPosponer(tarea) }
          }
        />
      );
    });
  }

  const bloques: { id: string; label: string; tone: TaskGroupTone; tareas: Tarea[] }[] = [
    { id: "vencidas", label: "Vencidas", tone: "overdue", tareas: grupos.vencidas },
    { id: "hoy", label: "Hoy", tone: "today", tareas: grupos.hoy },
    { id: "proximas", label: "Próximos 7 días", tone: "upcoming", tareas: grupos.proximas },
  ];

  return (
    <Card inset="compact">
      <CardHeader
        variant="title"
        title="Tareas"
        meta={pendientes ? plural(pendientes, "pendiente", "pendientes") : "Al día"}
      />
      {sinTareasHoy && (
        <EmptyState
          icon={CalendarCheck}
          title={hoyHechas > 0 ? "Terminaste las tareas de hoy" : "Sin tareas para hoy"}
          description={
            sinProximoPaso > 0
              ? `Aprovecha para agendar el próximo paso de ${plural(sinProximoPaso, "oportunidad", "oportunidades")}.`
              : "Todas tus oportunidades abiertas tienen un próximo paso."
          }
          action={
            sinProximoPaso > 0 ? (
              <Link href="#sin-proximo-paso" className={enlaceAccion}>
                Ver oportunidades sin próximo paso
              </Link>
            ) : undefined
          }
        />
      )}
      {bloques
        .filter((b) => b.tareas.length > 0)
        .map((b) => (
          <TaskGroup key={b.id} label={b.label} tone={b.tone}>
            {filas(b.tareas, b.id === "vencidas", b.id === "hoy")}
          </TaskGroup>
        ))}
    </Card>
  );
}
