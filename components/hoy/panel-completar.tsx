"use client";

// Al completar una tarea: registrar la actividad y crear la siguiente tarea en el mismo paso.
import { useState, type FormEvent } from "react";
import { Button, Drawer, Input, Select, Textarea } from "@dashces/ui";
import type { DatosCrm } from "@/lib/estado";
import { tituloTarea } from "@/lib/consultas";
import { sumarDias } from "@/lib/fechas";
import type { Tarea, TipoActividad, TipoTarea } from "@/lib/tipos";
import { opcionesTipoActividad, opcionesTipoTarea } from "@/components/opciones";

export interface ResultadoCompletar {
  actividad?: { tipo: TipoActividad; resumen: string };
  siguiente?: { titulo: string; tipo: TipoTarea; vencimiento: string };
}

interface Props {
  tarea: Tarea | null;
  datos: DatosCrm;
  hoy: string;
  /** Se llama una sola vez al cerrar: con lo capturado o vacío si solo se completó. */
  alTerminar: (resultado: ResultadoCompletar) => void;
}

const ACTIVIDAD_POR_TIPO: Record<TipoTarea, TipoActividad> = {
  "enviar propuesta": "correo",
  seguimiento: "whatsapp",
  llamada: "llamada",
  "buscar contacto": "nota",
  "preparar diagnóstico": "nota",
};

function sugerencia(tarea: Tarea, empresa: string): { titulo: string; tipo: TipoTarea } {
  switch (tarea.tipo) {
    case "enviar propuesta":
      return { titulo: `Dar seguimiento a la propuesta de ${empresa}`, tipo: "seguimiento" };
    case "llamada":
      return { titulo: `Enviar resumen de la llamada a ${empresa}`, tipo: "seguimiento" };
    case "preparar diagnóstico":
      return { titulo: `Presentar diagnóstico a ${empresa}`, tipo: "llamada" };
    case "buscar contacto":
      return { titulo: `Enviar primer mensaje a ${empresa}`, tipo: "seguimiento" };
    default:
      return { titulo: `Dar seguimiento a ${empresa}`, tipo: "seguimiento" };
  }
}

const ID_FORM = "form-completar-tarea";

export function PanelCompletar({ tarea, datos, hoy, alTerminar }: Props) {
  return (
    <Drawer
      open={tarea !== null}
      onOpenChange={(abierto) => {
        if (!abierto) alTerminar({});
      }}
      title="Tarea completada"
      description={tarea ? tituloTarea(tarea) : undefined}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => alTerminar({})}>
            Solo completar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Guardar
          </Button>
        </div>
      }
    >
      {tarea && (
        <Formulario key={tarea.id} tarea={tarea} datos={datos} hoy={hoy} alTerminar={alTerminar} />
      )}
    </Drawer>
  );
}

function Formulario({ tarea, datos, hoy, alTerminar }: Props & { tarea: Tarea }) {
  const empresa = datos.empresas.find((e) => e.id === tarea.empresaId)?.nombre ?? "la empresa";
  const opp = tarea.oportunidadId
    ? datos.oportunidades.find((o) => o.id === tarea.oportunidadId && o.estado === "Abierta")
    : undefined;
  const otraPendiente = opp
    ? datos.tareas.some(
        (t) => t.id !== tarea.id && t.estado === "Pendiente" && t.oportunidadId === opp.id,
      )
    : true;
  const propuesta = sugerencia(tarea, empresa);
  const [errorFecha, setErrorFecha] = useState<string>();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const leer = (campo: string) => String(f.get(campo) ?? "").trim();
    const resumen = leer("resumen");
    const titulo = leer("titulo");
    const vencimiento = leer("vencimiento");
    if (titulo && !vencimiento) {
      setErrorFecha("Elige cuándo vence la siguiente tarea");
      return;
    }
    alTerminar({
      actividad: resumen ? { tipo: leer("tipoActividad") as TipoActividad, resumen } : undefined,
      siguiente: titulo ? { titulo, tipo: leer("tipoTarea") as TipoTarea, vencimiento } : undefined,
    });
  }

  return (
    <form id={ID_FORM} onSubmit={guardar} className="flex flex-col gap-6" noValidate>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 text-label-strong text-text">Registrar actividad</legend>
        <Select
          label="Tipo"
          name="tipoActividad"
          options={opcionesTipoActividad}
          defaultValue={ACTIVIDAD_POR_TIPO[tarea.tipo]}
        />
        <Textarea
          label="Qué pasó"
          name="resumen"
          hint="Lo que acordaron. Déjalo vacío si no quieres registrar actividad."
        />
      </fieldset>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 text-label-strong text-text">Siguiente tarea</legend>
        {opp && !otraPendiente && (
          <p className="text-caption text-text-muted">
            {opp.nombre} no tiene otra tarea pendiente. Sin una siguiente tarea quedará sin próximo
            paso.
          </p>
        )}
        <Input
          label="Tarea"
          name="titulo"
          defaultValue={opp && !otraPendiente ? propuesta.titulo : ""}
          placeholder={propuesta.titulo}
          hint="Empieza con un verbo. Déjalo vacío si no hay siguiente tarea."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Tipo" name="tipoTarea" options={opcionesTipoTarea} defaultValue={propuesta.tipo} />
          <Input
            label="Vence"
            name="vencimiento"
            type="date"
            min={hoy}
            defaultValue={sumarDias(hoy, 3)}
            error={errorFecha}
          />
        </div>
      </fieldset>
    </form>
  );
}
