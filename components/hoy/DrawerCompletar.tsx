"use client";

import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { Button, Checkbox, Drawer, Input, Select, Textarea, useToast } from "@dashces/ui";
import { usePanelNuevo } from "@/components/panel/PanelNuevo";
import { config } from "@/lib/datos";
import { diaCorto, sumarDias } from "@/lib/fechas";
import { sugerirSiguientePaso, type FilaTarea } from "@/lib/hoy";
import { useCrm } from "@/lib/store";
import type { Prioridad, TipoActividad, TipoTarea } from "@/lib/tipos";

export interface Completando {
  /** La tarea tal como estaba antes de completarla. */
  fila: FilaTarea;
}

const ACTIVIDAD_POR_TAREA: Record<TipoTarea, TipoActividad> = {
  "enviar propuesta": "correo",
  seguimiento: "whatsapp",
  llamada: "llamada",
  "buscar contacto": "nota",
  "preparar diagnóstico": "nota",
};

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const ID_FORM = "form-completar-tarea";

export function DrawerCompletar({ completando, alCerrar }: { completando: Completando | null; alCerrar: () => void }) {
  // El contenido registra aquí cómo "omitir" (cerrar sin guardar, con aviso y Deshacer).
  const omitir = useRef<() => void>(alCerrar);

  return (
    <Drawer
      open={completando !== null}
      onOpenChange={(abierto) => {
        if (!abierto) omitir.current();
      }}
      title="Tarea completada"
      description={
        completando ? `${completando.fila.titulo}. ¿Registras lo que pasó y agendas lo que sigue?` : undefined
      }
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => omitir.current()}>
            Omitir
          </Button>
          <Button type="submit" form={ID_FORM}>
            Guardar
          </Button>
        </div>
      }
    >
      {completando && (
        <Contenido key={completando.fila.tarea.id} completando={completando} alCerrar={alCerrar} omitir={omitir} />
      )}
    </Drawer>
  );
}

function Contenido({
  completando,
  alCerrar,
  omitir,
}: {
  completando: Completando;
  alCerrar: () => void;
  omitir: RefObject<() => void>;
}) {
  const { datos, hoy, registrarActividad, eliminarActividad, crearTarea, eliminarTarea, reabrirTarea } = useCrm();
  const { abrir } = usePanelNuevo();
  const { toast } = useToast();
  const { fila } = completando;
  const { tarea, oportunidad, empresa } = fila;

  const oportunidadAbierta = oportunidad?.estado === "Abierta" ? oportunidad : undefined;
  const otrasPendientes = oportunidadAbierta
    ? datos.tareas.filter((t) => t.oportunidadId === oportunidadAbierta.id && t.estado === "Pendiente").length
    : 0;
  const quedaSinPaso = Boolean(oportunidadAbierta) && otrasPendientes === 0;
  const sugerida = oportunidadAbierta ? sugerirSiguientePaso(oportunidadAbierta, empresa) : null;

  const [conActividad, setConActividad] = useState(Boolean(oportunidad));
  const [actividad, setActividad] = useState({ tipo: ACTIVIDAD_POR_TAREA[tarea.tipo], resumen: "" });
  const [conSiguiente, setConSiguiente] = useState(quedaSinPaso);
  const [siguiente, setSiguiente] = useState({
    titulo: sugerida?.titulo ?? "",
    tipo: sugerida?.tipo ?? ("seguimiento" as TipoTarea),
    vencimiento: sumarDias(hoy, 2),
    prioridad: tarea.prioridad as Prioridad,
  });
  const [errores, setErrores] = useState<Record<string, string | undefined>>({});

  const terminar = (partes: string[], deshacerExtra: () => void = () => {}) => {
    toast({
      title: "Tarea completada",
      description: [fila.titulo, ...partes].join(" · "),
      tone: "success",
      action: {
        label: "Deshacer",
        onClick: () => {
          deshacerExtra();
          reabrirTarea(tarea.id);
        },
      },
    });
    alCerrar();
  };

  useEffect(() => {
    omitir.current = () => terminar([]);
    return () => {
      omitir.current = alCerrar;
    };
  });

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (conActividad && !actividad.resumen.trim()) err.resumen = "Resume qué pasó o desmarca esta opción";
    if (conSiguiente && !siguiente.titulo.trim()) err.titulo = "Escribe la siguiente tarea, empezando con un verbo";
    if (conSiguiente && !siguiente.vencimiento) err.vencimiento = "Elige la fecha";
    setErrores(err);
    if (Object.keys(err).length) return;

    const partes: string[] = [];
    const deshacer: (() => void)[] = [];
    if (conActividad && oportunidad) {
      const previo = { oportunidad: oportunidad.ultimaActividad, empresa: empresa?.ultimaActividad ?? hoy };
      const nueva = registrarActividad({
        tipo: actividad.tipo,
        fecha: hoy,
        resumen: actividad.resumen.trim(),
        oportunidadId: oportunidad.id,
        empresaId: tarea.empresaId,
        contactoId: oportunidad.contactoId,
      });
      deshacer.push(() => eliminarActividad(nueva.id, previo));
      partes.push("actividad registrada");
    }
    if (conSiguiente) {
      const nueva = crearTarea({
        titulo: siguiente.titulo.trim(),
        tipo: siguiente.tipo,
        vencimiento: siguiente.vencimiento,
        hora: null,
        prioridad: siguiente.prioridad,
        empresaId: tarea.empresaId,
        oportunidadId: oportunidadAbierta?.id ?? null,
      });
      deshacer.push(() => eliminarTarea(nueva.id));
      partes.push(`siguiente tarea: ${siguiente.vencimiento === hoy ? "hoy" : diaCorto(siguiente.vencimiento)}`);
    }
    terminar(partes, () => deshacer.forEach((fn) => fn()));
  };

  return (
    <form
      id={ID_FORM}
      noValidate
      onSubmit={guardar}
      className="flex flex-col gap-6"
    >
      <fieldset className="flex flex-col gap-4">
        <legend className="sr-only">Registrar actividad</legend>
        {oportunidad ? (
          <>
            <Checkbox label="Registrar lo que pasó" checked={conActividad} onCheckedChange={setConActividad} />
            {conActividad && (
              <>
                <Select
                  label="Tipo de actividad"
                  options={config.tiposActividad.map((t) => ({ value: t, label: capital(t) }))}
                  value={actividad.tipo}
                  onChange={(e) => setActividad({ ...actividad, tipo: e.target.value as TipoActividad })}
                />
                <Textarea
                  label="Resumen"
                  hint="Qué se habló y qué se acordó"
                  value={actividad.resumen}
                  error={errores.resumen}
                  onChange={(e) => setActividad({ ...actividad, resumen: e.target.value })}
                  autoFocus
                />
              </>
            )}
          </>
        ) : (
          tarea.tipo === "buscar contacto" && (
            <div className="flex flex-col items-start gap-2">
              <p className="text-label text-text-muted">
                ¿Encontraste a alguien en {empresa?.nombre ?? "la empresa"}? Agrégalo para pasarla a Con contacto.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  terminar([]);
                  abrir("contacto", { empresaId: tarea.empresaId });
                }}
              >
                Agregar contacto
              </Button>
            </div>
          )
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4 border-t border-border pt-4">
        <legend className="sr-only">Siguiente tarea</legend>
        <Checkbox label="Crear la siguiente tarea" checked={conSiguiente} onCheckedChange={setConSiguiente} />
        {conSiguiente ? (
          <>
            <Input
              label="Qué sigue"
              value={siguiente.titulo}
              error={errores.titulo}
              placeholder={`Dar seguimiento a ${empresa?.nombre ?? "la empresa"}`}
              onChange={(e) => setSiguiente({ ...siguiente, titulo: e.target.value })}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Tipo"
                options={config.tiposTarea.map((t) => ({ value: t, label: capital(t) }))}
                value={siguiente.tipo}
                onChange={(e) => setSiguiente({ ...siguiente, tipo: e.target.value as TipoTarea })}
              />
              <Select
                label="Prioridad"
                options={(["Alta", "Media", "Baja"] as const).map((p) => ({ value: p, label: p }))}
                value={siguiente.prioridad}
                onChange={(e) => setSiguiente({ ...siguiente, prioridad: e.target.value as Prioridad })}
              />
            </div>
            <Input
              label="Vence"
              type="date"
              min={hoy}
              value={siguiente.vencimiento}
              error={errores.vencimiento}
              onChange={(e) => setSiguiente({ ...siguiente, vencimiento: e.target.value })}
            />
          </>
        ) : (
          quedaSinPaso &&
          oportunidadAbierta && (
            <p className="text-label text-text-muted">
              Sin otra tarea, <strong className="text-text">{oportunidadAbierta.nombre}</strong> quedará sin próximo paso.
            </p>
          )
        )}
      </fieldset>
    </form>
  );
}
