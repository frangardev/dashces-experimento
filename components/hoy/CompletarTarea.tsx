"use client";

import { useState, type FormEvent } from "react";
import { Button, Checkbox, Drawer, Input, Select, Textarea, useToast } from "@dashces/ui";
import { HOY } from "@/lib/datos";
import { useCrm, useDatosCrm } from "@/lib/estado";
import {
  actividadSugerida,
  contactoPrincipal,
  crearTarea,
  empresaPorId,
  oportunidadPorId,
  registrarActividad,
  siguienteSugerida,
  tienePasoPendiente,
  tituloConVerbo,
} from "@/lib/crm";
import { sumarDias } from "@/lib/fechas";
import type { Prioridad, Tarea, TipoActividad, TipoTarea } from "@/lib/tipos";
import { PRIORIDADES, TIPOS_ACTIVIDAD, TIPOS_TAREA } from "@/components/PanelNuevo";

const ID_FORM = "completar-tarea";

interface Props {
  tarea: Tarea | null;
  onCerrar: () => void;
}

/** Tras completar una tarea: registrar lo que pasó y crear la siguiente en el mismo paso. */
export function CompletarTarea({ tarea, onCerrar }: Props) {
  return (
    <Drawer
      open={tarea !== null}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title="Tarea completada"
      description={tarea ? tituloConVerbo(tarea.titulo) : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onCerrar}>
            Omitir
          </Button>
          <Button type="submit" form={ID_FORM}>
            Guardar
          </Button>
        </>
      }
    >
      {tarea && <Formulario key={tarea.id} tarea={tarea} onListo={onCerrar} />}
    </Drawer>
  );
}

function Formulario({ tarea, onListo }: { tarea: Tarea; onListo: () => void }) {
  const datos = useDatosCrm();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();

  const empresa = empresaPorId(datos, tarea.empresaId);
  const opp = oportunidadPorId(datos, tarea.oportunidadId);
  const oppAbierta = opp?.estado === "Abierta" ? opp : undefined;
  const quedaSinPaso = oppAbierta !== undefined && !tienePasoPendiente(datos, oppAbierta.id, tarea.id);
  const sugerida = siguienteSugerida(tarea, empresa?.nombre ?? "la empresa");

  const [registrar, setRegistrar] = useState(true);
  const [tipoActividad, setTipoActividad] = useState<TipoActividad>(actividadSugerida(tarea.tipo));
  const [resumen, setResumen] = useState(tituloConVerbo(tarea.titulo));
  const [crear, setCrear] = useState(quedaSinPaso || !oppAbierta);
  const [titulo, setTitulo] = useState(sugerida.titulo);
  const [tipoTarea, setTipoTarea] = useState<TipoTarea>(sugerida.tipo);
  const [vencimiento, setVencimiento] = useState(sumarDias(HOY, 2));
  const [prioridad, setPrioridad] = useState<Prioridad>(tarea.prioridad);
  const [enviado, setEnviado] = useState(false);

  const errores = {
    resumen: registrar && !resumen.trim() ? "Escribe qué pasó" : undefined,
    titulo: crear && !titulo.trim() ? "Escribe la siguiente tarea, empezando con un verbo" : undefined,
    fecha: crear && (!vencimiento || vencimiento < HOY) ? "Elige una fecha a partir de hoy" : undefined,
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setEnviado(true);
    if (Object.values(errores).some(Boolean)) return;
    if (!registrar && !crear) {
      onListo();
      return;
    }
    const previo = datos;
    actualizar((d) => {
      let siguiente = d;
      if (registrar) {
        siguiente = registrarActividad(siguiente, {
          tipo: tipoActividad,
          fecha: HOY,
          resumen: resumen.trim(),
          empresaId: tarea.empresaId,
          oportunidadId: tarea.oportunidadId,
          contactoId: contactoPrincipal(d, tarea.empresaId, tarea.oportunidadId)?.id ?? null,
        });
      }
      if (crear) {
        siguiente = crearTarea(siguiente, {
          titulo: titulo.trim(),
          tipo: tipoTarea,
          vencimiento,
          hora: null,
          prioridad,
          empresaId: tarea.empresaId,
          oportunidadId: oppAbierta?.id ?? null,
        });
      }
      return siguiente;
    });
    toast({
      title: registrar && crear ? "Actividad registrada y tarea creada" : registrar ? "Actividad registrada" : "Tarea creada",
      description: crear ? titulo.trim() : resumen.trim(),
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  return (
    <form id={ID_FORM} noValidate onSubmit={guardar} className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-4">
        <legend className="sr-only">Actividad</legend>
        <Checkbox label="Registrar la actividad" checked={registrar} onCheckedChange={setRegistrar} />
        {registrar && (
          <>
            <Select label="Tipo de actividad" options={TIPOS_ACTIVIDAD} value={tipoActividad} onChange={(e) => setTipoActividad(e.target.value as TipoActividad)} />
            <Textarea
              label="Qué pasó"
              hint="Lo que acordaron y siguientes pasos"
              value={resumen}
              onChange={(e) => setResumen(e.target.value)}
              error={enviado ? errores.resumen : undefined}
            />
          </>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="sr-only">Siguiente tarea</legend>
        <Checkbox label="Crear la siguiente tarea" checked={crear} onCheckedChange={setCrear} />
        {oppAbierta && !crear && quedaSinPaso && (
          <p className="text-caption text-text-muted">
            {oppAbierta.nombre} se quedará sin próximo paso y aparecerá en “Oportunidades sin próximo paso”.
          </p>
        )}
        {crear && (
          <>
            <Input label="Tarea" value={titulo} onChange={(e) => setTitulo(e.target.value)} error={enviado ? errores.titulo : undefined} />
            <Select label="Tipo" options={TIPOS_TAREA} value={tipoTarea} onChange={(e) => setTipoTarea(e.target.value as TipoTarea)} />
            <div className="grid gap-4 md:grid-cols-2">
              <Input label="Vence" type="date" min={HOY} value={vencimiento} onChange={(e) => setVencimiento(e.target.value)} error={enviado ? errores.fecha : undefined} />
              <Select label="Prioridad" options={PRIORIDADES} value={prioridad} onChange={(e) => setPrioridad(e.target.value as Prioridad)} />
            </div>
            {oppAbierta && <p className="text-caption text-text-muted">Se liga a {oppAbierta.nombre}.</p>}
          </>
        )}
      </fieldset>
    </form>
  );
}
