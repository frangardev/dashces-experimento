"use client";

// Historial de actividades de la oportunidad, de la más reciente a la más antigua, con filtro por tipo.
import { useState } from "react";
import { Button, Card, CardHeader, EmptyState, FilterTabs, Timeline, type TimelineItem } from "@dashces/ui";
import {
  CalendarDays,
  History,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  StickyNote,
  type LucideIcon,
} from "lucide-react";
import { config } from "@/lib/datos";
import { plural } from "@/lib/formato";
import { fechaHistorial, nombreTipoActividad, tituloActividad } from "@/lib/oportunidad";
import type { Actividad, Contacto, TipoActividad } from "@/lib/tipos";

const ICONO: Record<TipoActividad, LucideIcon> = {
  llamada: Phone,
  correo: Mail,
  whatsapp: MessageCircle,
  "mensaje de linkedin": MessageSquare,
  "reunión": CalendarDays,
  nota: StickyNote,
};

type Filtro = TipoActividad | "todas";

interface Props {
  actividades: Actividad[];
  contactos: Map<string, Contacto>;
  empresa: string;
  hoy: string;
  /** Sin esta función no se puede registrar actividad (oportunidad cerrada). */
  alRegistrar?: () => void;
}

export function Historial({ actividades, contactos, empresa, hoy, alRegistrar }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("todas");

  const conteo = new Map<TipoActividad, number>();
  for (const a of actividades) conteo.set(a.tipo, (conteo.get(a.tipo) ?? 0) + 1);
  // Si el filtro elegido se quedó sin actividades, se vuelve a Todas.
  const activo: Filtro = filtro !== "todas" && !conteo.has(filtro) ? "todas" : filtro;
  const visibles = activo === "todas" ? actividades : actividades.filter((a) => a.tipo === activo);

  const items: TimelineItem[] = visibles.map((a) => ({
    id: a.id,
    icon: ICONO[a.tipo] ?? StickyNote,
    title: tituloActividad(a, contactos.get(a.contactoId)),
    description: a.resumen,
    time: fechaHistorial(a.fecha, hoy),
    dateTime: a.fecha,
  }));

  const boton = alRegistrar ? (
    <Button variant="secondary" size="sm" icon={Plus} onClick={alRegistrar}>
      Registrar actividad
    </Button>
  ) : undefined;

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Historial"
        meta={plural(actividades.length, "actividad", "actividades")}
        actions={boton}
      />
      {actividades.length === 0 ? (
        <EmptyState
          icon={History}
          title="Sin actividades todavía"
          description={
            alRegistrar
              ? `Registra la primera llamada, correo o reunión con ${empresa} para tener el contexto a la mano.`
              : "Esta oportunidad se cerró sin actividades registradas."
          }
          action={
            alRegistrar ? (
              <Button icon={Plus} onClick={alRegistrar}>
                Registrar actividad
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-5 px-card-inset-default pb-5">
          {conteo.size > 1 && (
            <FilterTabs<Filtro>
              aria-label="Filtrar actividades por tipo"
              tabs={[
                { value: "todas", label: "Todas", count: actividades.length },
                ...config.tiposActividad
                  .filter((t) => conteo.has(t))
                  .map((t) => ({ value: t, label: nombreTipoActividad(t), count: conteo.get(t) ?? 0 })),
              ]}
              value={activo}
              onValueChange={setFiltro}
            />
          )}
          <Timeline label={`Actividad de ${empresa}`} items={items} />
        </div>
      )}
    </Card>
  );
}
