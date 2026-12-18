"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, Card, CardHeader, EmptyState, TaskGroup, TaskRow, useToast } from "@dashces/ui";
import { CalendarClock, ListChecks, Sun } from "lucide-react";
import { DrawerCompletar, type Completando } from "@/components/hoy/DrawerCompletar";
import { DrawerPosponer } from "@/components/hoy/DrawerPosponer";
import { vencimientoRelativo } from "@/lib/fechas";
import { ETIQUETA_TIPO_TAREA, plural, type FilaTarea, type GruposTareas } from "@/lib/hoy";
import { hrefEmpresa, hrefOportunidad } from "@/lib/rutas";
import { useCrm } from "@/lib/store";

const claseEnlace =
  "rounded-sm text-text underline decoration-border-strong underline-offset-2 hover:decoration-text focus-visible:outline-2 focus-visible:outline-focus-ring";

function Registro({ fila }: { fila: FilaTarea }) {
  const nombreEmpresa = fila.empresa?.nombre ?? "Empresa";
  if (fila.oportunidad) {
    return (
      <Link
        href={hrefOportunidad(fila.oportunidad.id)}
        className={claseEnlace}
        title={`Abrir oportunidad ${fila.oportunidad.nombre}`}
        aria-label={`Abrir oportunidad ${fila.oportunidad.nombre}`}
      >
        {nombreEmpresa}
      </Link>
    );
  }
  return (
    <Link href={hrefEmpresa(fila.tarea.empresaId)} className={claseEnlace} aria-label={`Abrir empresa ${nombreEmpresa}`}>
      {nombreEmpresa}
    </Link>
  );
}

interface Props {
  grupos: GruposTareas;
  sinPaso: number;
  alVerSinPaso: () => void;
  alNuevaTarea: () => void;
}

export function BloqueTareas({ grupos, sinPaso, alVerSinPaso, alNuevaTarea }: Props) {
  const { hoy, completarTarea, reabrirTarea } = useCrm();
  const { toast } = useToast();
  const [completando, setCompletando] = useState<Completando | null>(null);
  const [posponiendo, setPosponiendo] = useState<FilaTarea | null>(null);

  const pendientes = (filas: FilaTarea[]) => filas.filter((f) => f.tarea.estado === "Pendiente");
  const pendientesHoy = pendientes(grupos.hoy);
  const hechasHoy = grupos.hoy.length - pendientesHoy.length;
  const totalPendientes = pendientes(grupos.vencidas).length + pendientesHoy.length + pendientes(grupos.proximos).length;
  const nada = grupos.vencidas.length + grupos.hoy.length + grupos.proximos.length === 0;

  const alCambiar = (fila: FilaTarea, hecha: boolean) => {
    if (hecha) {
      completarTarea(fila.tarea.id);
      setCompletando({ fila });
    } else {
      reabrirTarea(fila.tarea.id);
      toast({ title: "Tarea reabierta", description: fila.titulo });
    }
  };

  const fila = (f: FilaTarea, grupo: "vencidas" | "hoy" | "proximos") => {
    const hecha = f.tarea.estado === "Hecha";
    return (
      <TaskRow
        key={f.tarea.id}
        title={f.titulo}
        meta={
          <>
            {ETIQUETA_TIPO_TAREA[f.tarea.tipo]} · <Registro fila={f} /> · Prioridad {f.tarea.prioridad.toLowerCase()}
          </>
        }
        due={vencimientoRelativo(f.tarea.vencimiento, hoy, f.tarea.hora)}
        dueEmphasis={grupo === "hoy"}
        status={hecha ? "done" : grupo === "vencidas" ? "overdue" : "pending"}
        onDoneChange={(d) => alCambiar(f, d)}
        action={
          hecha
            ? undefined
            : { icon: CalendarClock, label: `Posponer: ${f.titulo}`, onClick: () => setPosponiendo(f) }
        }
      />
    );
  };

  return (
    <Card inset="compact">
      <CardHeader
        variant="title"
        title="Tareas"
        meta={
          hechasHoy > 0
            ? `${plural(totalPendientes, "pendiente", "pendientes")} · ${plural(hechasHoy, "hecha hoy", "hechas hoy")}`
            : plural(totalPendientes, "pendiente", "pendientes")
        }
      />

      {nada ? (
        <EmptyState
          icon={ListChecks}
          title="Sin tareas para hoy ni para los próximos 7 días"
          description={
            sinPaso > 0
              ? `${plural(sinPaso, "oportunidad no tiene", "oportunidades no tienen")} próximo paso. Empieza por ahí.`
              : "Agenda el siguiente paso de tus oportunidades."
          }
          action={
            sinPaso > 0 ? (
              <Button variant="secondary" onClick={alVerSinPaso}>
                Ver oportunidades sin próximo paso
              </Button>
            ) : (
              <Button variant="secondary" onClick={alNuevaTarea}>
                Nueva tarea
              </Button>
            )
          }
        />
      ) : (
        <div className="flex flex-col gap-2 pb-2">
          {grupos.vencidas.length > 0 && (
            <TaskGroup label="Vencidas" tone="overdue">
              {grupos.vencidas.map((f) => fila(f, "vencidas"))}
            </TaskGroup>
          )}

          <TaskGroup label="Hoy" tone="today">
            {pendientesHoy.length === 0 && (
              <li className="list-none">
                <EmptyState
                  size="compact"
                  icon={Sun}
                  headingLevel={4}
                  title={hechasHoy > 0 ? "Terminaste las tareas de hoy" : "Sin tareas para hoy"}
                  description={
                    sinPaso > 0
                      ? `${plural(sinPaso, "oportunidad no tiene", "oportunidades no tienen")} próximo paso.`
                      : undefined
                  }
                  action={
                    sinPaso > 0 ? (
                      <Button variant="ghost" size="sm" onClick={alVerSinPaso}>
                        Ver oportunidades sin próximo paso
                      </Button>
                    ) : undefined
                  }
                />
              </li>
            )}
            {grupos.hoy.map((f) => fila(f, "hoy"))}
          </TaskGroup>

          {grupos.proximos.length > 0 && (
            <TaskGroup label="Próximos 7 días" tone="upcoming">
              {grupos.proximos.map((f) => fila(f, "proximos"))}
            </TaskGroup>
          )}
        </div>
      )}

      <DrawerCompletar completando={completando} alCerrar={() => setCompletando(null)} />
      <DrawerPosponer fila={posponiendo} alCerrar={() => setPosponiendo(null)} />
    </Card>
  );
}
