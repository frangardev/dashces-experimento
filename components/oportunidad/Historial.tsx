"use client";

import { useState } from "react";
import {
  History,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  StickyNote,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button, Card, CardHeader, EmptyState, FilterTabs, Timeline, type TimelineItem } from "@dashces/ui";
import { usePanelNuevo } from "@/components/nuevo/PanelNuevo";
import { config } from "@/lib/datos";
import { HOY, TIPO_ACTIVIDAD } from "@/lib/crm";
import type { DatosCRM } from "@/lib/estado";
import { diasEntre, fechaMedia, haceCuanto, plural } from "@/lib/formato";
import { actividadesDe } from "@/lib/oportunidad";
import type { Actividad, Contacto, Oportunidad, TipoActividad } from "@/lib/tipos";

const ICONO: Record<TipoActividad, LucideIcon> = {
  llamada: Phone,
  correo: Mail,
  whatsapp: MessageCircle,
  "mensaje de linkedin": MessageSquare,
  reunión: Users,
  nota: StickyNote,
};

const PLURAL: Record<TipoActividad, string> = {
  llamada: "llamadas",
  correo: "correos",
  whatsapp: "mensajes de WhatsApp",
  "mensaje de linkedin": "mensajes de LinkedIn",
  reunión: "reuniones",
  nota: "notas",
};

function titulo(actividad: Actividad, contacto: Contacto | undefined): string {
  const tipo = TIPO_ACTIVIDAD[actividad.tipo];
  if (actividad.tipo === "nota" || !contacto) return tipo;
  const conector = actividad.tipo === "correo" || actividad.tipo === "mensaje de linkedin" ? "a" : "con";
  return `${tipo} ${conector} ${contacto.nombre}`;
}

/** Fecha corta y relativa para lo reciente ("Hoy", "Hace 3 días"); fecha para lo antiguo. */
function cuando(fecha: string): string {
  return diasEntre(fecha, HOY) <= 7 ? haceCuanto(fecha, HOY) : fechaMedia(fecha);
}

type Filtro = TipoActividad | "todas";

interface Props {
  datos: DatosCRM;
  oportunidad: Oportunidad;
}

/** Historial de actividades de la oportunidad, de la más reciente a la más antigua, con filtro por tipo. */
export function Historial({ datos, oportunidad: o }: Props) {
  const { abrir } = usePanelNuevo();
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const abierta = o.estado === "Abierta";

  const todas = actividadesDe(datos, o.id);
  const contactos = new Map(datos.contactos.map((c) => [c.id, c]));
  const tipos = config.tiposActividad.filter((t) => todas.some((a) => a.tipo === t));
  // Si el filtro elegido se queda sin actividades (se deshizo una), vuelve a Todas.
  const activo: Filtro = filtro !== "todas" && !tipos.includes(filtro) ? "todas" : filtro;
  const visibles = activo === "todas" ? todas : todas.filter((a) => a.tipo === activo);

  const registrar = abierta ? (
    <Button variant="secondary" size="sm" icon={Plus} onClick={() => abrir("actividad", { oportunidadId: o.id })}>
      Registrar actividad
    </Button>
  ) : undefined;

  const items: TimelineItem[] = visibles.map((a) => {
    const contacto = contactos.get(a.contactoId);
    return {
      id: a.id,
      icon: ICONO[a.tipo],
      title: titulo(a, contacto),
      description: a.resumen,
      time: cuando(a.fecha),
      dateTime: a.fecha,
    };
  });

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Historial de actividades"
        meta={todas.length ? plural(todas.length, "actividad", "actividades") : undefined}
        actions={registrar}
      />
      {todas.length === 0 ? (
        <EmptyState
          icon={History}
          title="Sin actividades registradas"
          description={
            abierta
              ? "Registra llamadas, correos y reuniones para saber qué se habló antes del siguiente contacto."
              : "Esta oportunidad se cerró sin actividades registradas."
          }
          action={
            abierta ? (
              <Button icon={Plus} variant="secondary" onClick={() => abrir("actividad", { oportunidadId: o.id })}>
                Registrar la primera actividad
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-5 px-card-inset-default pb-5">
          {tipos.length > 1 && (
            <FilterTabs<Filtro>
              aria-label="Filtrar actividades por tipo"
              value={activo}
              onValueChange={setFiltro}
              tabs={[
                { value: "todas", label: "Todas", count: todas.length },
                ...tipos.map((t) => ({
                  value: t,
                  label: TIPO_ACTIVIDAD[t],
                  count: todas.filter((a) => a.tipo === t).length,
                })),
              ]}
            />
          )}
          {items.length > 0 ? (
            <Timeline label={`Actividades de ${o.nombre}`} items={items} />
          ) : (
            <EmptyState
              size="compact"
              title={`Sin ${activo === "todas" ? "actividades" : PLURAL[activo]}`}
              action={
                <Button variant="ghost" icon={X} onClick={() => setFiltro("todas")}>
                  Ver todas
                </Button>
              }
            />
          )}
        </div>
      )}
    </Card>
  );
}
