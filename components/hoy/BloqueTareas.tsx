"use client";

import { CalendarClock, ListChecks } from "lucide-react";
import { Card, CardFooter, CardHeader, EmptyState, TaskGroup, TaskRow, type TaskStatus } from "@dashces/ui";
import { HOY } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { empresaPorId, oportunidadPorId, ordenarTareas, tituloConVerbo } from "@/lib/crm";
import { sumarDias, vencimientoRelativo } from "@/lib/fechas";
import { capitalizar, plural } from "@/lib/formato";
import type { Tarea } from "@/lib/tipos";
import { Enlace, EnlaceAccion } from "@/components/Enlace";

interface Props {
  datos: DatosCrm;
  sinPaso: number;
  onCompletar: (tarea: Tarea) => void;
  onReabrir: (tarea: Tarea) => void;
  onPosponer: (tarea: Tarea) => void;
}

const LIMITE = sumarDias(HOY, 7);

function estadoDe(t: Tarea): TaskStatus {
  if (t.estado === "Hecha") return "done";
  return t.vencimiento < HOY ? "overdue" : "pending";
}

export function BloqueTareas({ datos, sinPaso, onCompletar, onReabrir, onPosponer }: Props) {
  // Pendientes hasta 7 días, más las que se completaron hoy (quedan tachadas durante el día).
  const visibles = datos.tareas
    .filter((t) => t.vencimiento <= LIMITE && (t.estado === "Pendiente" || t.completadaEl === HOY))
    .sort(ordenarTareas);
  const vencidas = visibles.filter((t) => t.vencimiento < HOY);
  const deHoy = visibles.filter((t) => t.vencimiento === HOY);
  const proximas = visibles.filter((t) => t.vencimiento > HOY);
  const pendientes = (lista: Tarea[]) => lista.filter((t) => t.estado === "Pendiente").length;
  const urgentes = pendientes(vencidas) + pendientes(deHoy);
  const masAdelante = datos.tareas.filter((t) => t.estado === "Pendiente" && t.vencimiento > LIMITE).length;
  const hechasHoy = visibles.filter((t) => t.estado === "Hecha").length;

  const fila = (t: Tarea) => {
    const titulo = tituloConVerbo(t.titulo);
    const opp = oportunidadPorId(datos, t.oportunidadId);
    const empresa = empresaPorId(datos, t.empresaId);
    const relacionado = opp
      ? { href: `/oportunidades/${opp.id}`, nombre: opp.nombre }
      : empresa
        ? { href: `/empresas?q=${encodeURIComponent(empresa.nombre)}`, nombre: empresa.nombre }
        : null;
    const hoy = t.vencimiento === HOY;
    const due = hoy
      ? (t.hora ?? "Hoy")
      : `${vencimientoRelativo(t.vencimiento, HOY)}${t.hora && t.vencimiento > HOY ? ` · ${t.hora}` : ""}`;
    return (
      <TaskRow
        key={t.id}
        title={titulo}
        meta={
          <>
            {capitalizar(t.tipo)}
            {relacionado && (
              <>
                {" · "}
                <Enlace href={relacionado.href}>{relacionado.nombre}</Enlace>
              </>
            )}
            {" · "}
            <span className={t.prioridad === "Alta" ? "text-text" : undefined}>
              Prioridad {t.prioridad.toLowerCase()}
            </span>
          </>
        }
        due={due}
        dueEmphasis={hoy}
        status={estadoDe(t)}
        onDoneChange={(hecha) => (hecha ? onCompletar(t) : onReabrir(t))}
        action={
          t.estado === "Pendiente"
            ? { icon: CalendarClock, label: `Posponer: ${titulo}`, onClick: () => onPosponer(t) }
            : undefined
        }
      />
    );
  };

  return (
    <Card inset="compact">
      <CardHeader
        variant="title"
        title="Tareas"
        meta={hechasHoy > 0 ? `${plural(hechasHoy, "hecha")} hoy` : undefined}
      />
      <div className="flex flex-col gap-2">
        {urgentes === 0 ? (
          <EmptyState
            size="compact"
            icon={ListChecks}
            title="Sin tareas para hoy"
            description={
              sinPaso > 0
                ? `Aprovecha para darle un próximo paso a ${plural(sinPaso, "oportunidad", "oportunidades")} que no lo ${sinPaso === 1 ? "tiene" : "tienen"}.`
                : "Todas tus oportunidades abiertas tienen un próximo paso."
            }
            action={
              sinPaso > 0 ? (
                <EnlaceAccion href="#sin-proximo-paso">Ver oportunidades sin próximo paso</EnlaceAccion>
              ) : undefined
            }
          />
        ) : (
          <>
            {vencidas.length > 0 && (
              <TaskGroup label="Vencidas" tone="overdue">
                {vencidas.map(fila)}
              </TaskGroup>
            )}
            {deHoy.length > 0 && (
              <TaskGroup label="Hoy" tone="today">
                {deHoy.map(fila)}
              </TaskGroup>
            )}
          </>
        )}
        {proximas.length > 0 && (
          <TaskGroup label="Próximos 7 días" tone="upcoming">
            {proximas.map(fila)}
          </TaskGroup>
        )}
      </div>
      {masAdelante > 0 && (
        <CardFooter>
          <span>{plural(masAdelante, "tarea pendiente", "tareas pendientes")} más adelante</span>
        </CardFooter>
      )}
    </Card>
  );
}
