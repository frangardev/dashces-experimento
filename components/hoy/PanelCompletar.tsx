"use client";

import { useState } from "react";
import { Button, Drawer, Input, Select, Textarea } from "@dashces/ui";
import { config } from "@/lib/datos";
import type { DatosCRM } from "@/lib/estado";
import {
  ACTIVIDAD_POR_TAREA,
  HOY,
  PRIORIDADES,
  TIPO_ACTIVIDAD,
  TIPO_TAREA,
  crearTarea,
  registrarActividad,
  siguientePasoSugerido,
  tituloConVerbo,
} from "@/lib/crm";
import { sumarDias } from "@/lib/formato";
import type { EtapaAbierta, Prioridad, Tarea, TipoActividad, TipoTarea } from "@/lib/tipos";

const ID_FORMULARIO = "formulario-completar";

export interface ResultadoCompletar {
  actividadId?: string;
  tareaId?: string;
}

interface Props {
  /** Tarea recién completada; `null` cierra el panel. */
  tarea: Tarea | null;
  datos: DatosCRM;
  onCerrar: (resultado: ResultadoCompletar) => void;
}

/** Al completar una tarea: registrar lo que pasó y crear la siguiente en el mismo paso. */
export function PanelCompletar({ tarea, datos, onCerrar }: Props) {
  return (
    <Drawer
      open={tarea !== null}
      onOpenChange={(abierto) => !abierto && onCerrar({})}
      title="Tarea completada"
      description={tarea ? tituloConVerbo(tarea.titulo) : undefined}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onCerrar({})}>
            Omitir
          </Button>
          <Button type="submit" form={ID_FORMULARIO}>
            Guardar
          </Button>
        </div>
      }
    >
      {tarea && <Formulario key={tarea.id} tarea={tarea} datos={datos} onCerrar={onCerrar} />}
    </Drawer>
  );
}

function Formulario({ tarea, datos, onCerrar }: { tarea: Tarea; datos: DatosCRM; onCerrar: Props["onCerrar"] }) {
  const empresa = datos.empresas.find((e) => e.id === tarea.empresaId);
  const oportunidad = tarea.oportunidadId
    ? datos.oportunidades.find((o) => o.id === tarea.oportunidadId)
    : undefined;
  const abierta = oportunidad?.estado === "Abierta";
  // ¿La oportunidad se queda sin tarea pendiente al completar esta?
  const quedaSinPaso =
    abierta &&
    !datos.tareas.some(
      (t) => t.id !== tarea.id && t.estado === "Pendiente" && t.oportunidadId === oportunidad.id,
    );
  const sugerido =
    abierta && quedaSinPaso ? siguientePasoSugerido(oportunidad.etapa as EtapaAbierta, empresa?.nombre ?? "") : null;

  const [tipoActividad, setTipoActividad] = useState<TipoActividad>(ACTIVIDAD_POR_TAREA[tarea.tipo]);
  const [resumen, setResumen] = useState("");
  const [titulo, setTitulo] = useState(sugerido?.titulo ?? "");
  const [tipo, setTipo] = useState<TipoTarea>(sugerido?.tipo ?? tarea.tipo);
  const [vencimiento, setVencimiento] = useState(sumarDias(HOY, 2));
  const [prioridad, setPrioridad] = useState<Prioridad>(tarea.prioridad);
  const [intentado, setIntentado] = useState(false);

  const errorVencimiento = titulo.trim() && !vencimiento ? "Elige cuándo vence la siguiente tarea" : undefined;

  function guardar() {
    setIntentado(true);
    if (errorVencimiento) return;
    const resultado: ResultadoCompletar = {};
    if (resumen.trim()) {
      resultado.actividadId = registrarActividad({
        tipo: tipoActividad,
        fecha: HOY,
        resumen: resumen.trim(),
        empresaId: tarea.empresaId,
        oportunidadId: tarea.oportunidadId ?? "",
        contactoId: oportunidad?.contactoId ?? "",
      });
    }
    if (titulo.trim()) {
      resultado.tareaId = crearTarea({
        titulo: titulo.trim(),
        tipo,
        vencimiento,
        hora: null,
        prioridad,
        empresaId: tarea.empresaId,
        oportunidadId: abierta ? oportunidad.id : null,
      });
    }
    onCerrar(resultado);
  }

  return (
    <form
      id={ID_FORMULARIO}
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(evento) => {
        evento.preventDefault();
        guardar();
      }}
    >
      <section aria-labelledby="completar-actividad" className="flex flex-col gap-4">
        <h3 id="completar-actividad" className="text-body-strong text-text">
          Registrar actividad
        </h3>
        <Select
          label="Tipo"
          options={config.tiposActividad.map((t) => ({ value: t, label: TIPO_ACTIVIDAD[t] }))}
          value={tipoActividad}
          onChange={(e) => setTipoActividad(e.target.value as TipoActividad)}
        />
        <Textarea
          label="Qué pasó"
          hint="Lo que acordaron. Déjalo vacío si no hay nada que registrar."
          value={resumen}
          onChange={(e) => setResumen(e.target.value)}
        />
      </section>

      <section aria-labelledby="completar-siguiente" className="flex flex-col gap-4 border-t border-border pt-6">
        <h3 id="completar-siguiente" className="text-body-strong text-text">
          Siguiente tarea
        </h3>
        {quedaSinPaso && (
          <p className="text-label text-text-muted">
            {oportunidad.nombre} se queda sin próximo paso si no agendas uno.
          </p>
        )}
        <Input
          label="Qué hay que hacer"
          placeholder={`Dar seguimiento a ${empresa?.nombre ?? "la empresa"}`}
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          hint="Empieza con un verbo. Déjalo vacío para no crear tarea."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Tipo"
            options={config.tiposTarea.map((t) => ({ value: t, label: TIPO_TAREA[t] }))}
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoTarea)}
          />
          <Select
            label="Prioridad"
            options={PRIORIDADES.map((p) => ({ value: p, label: p }))}
            value={prioridad}
            onChange={(e) => setPrioridad(e.target.value as Prioridad)}
          />
        </div>
        <Input
          label="Vence"
          type="date"
          min={HOY}
          value={vencimiento}
          onChange={(e) => setVencimiento(e.target.value)}
          error={intentado ? errorVencimiento : undefined}
        />
      </section>
    </form>
  );
}
