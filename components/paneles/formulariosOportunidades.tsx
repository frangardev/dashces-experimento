"use client";

// Cerrar una oportunidad: Ganada (confirma el valor final y ofrece crear el
// proyecto) o Perdida (motivo obligatorio).

import { useState, type FormEvent } from "react";
import { Checkbox, Input, formatAmount, useToast } from "@dashces/ui";
import { useCrm, useDatos } from "@/lib/crm";
import { sumarDias } from "@/lib/fechas";
import type { MotivoPerdida } from "@/lib/tipos";
import type { PropsFormulario } from "./formularios";

/** Duración típica de un proyecto para proponer la fecha de entrega. */
const SEMANAS_POR_SERVICIO: Record<string, number> = {
  Auditoría: 3,
  "Design system": 10,
  "Rediseño de producto": 12,
  Mantenimiento: 4,
};

export function FormGanar({ idFormulario, onListo, oportunidadId }: PropsFormulario & { oportunidadId: string }) {
  const { hoy, ganarOportunidad } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const oportunidad = datos?.oportunidades.find((o) => o.id === oportunidadId);
  const [valor, setValor] = useState(String(oportunidad?.valor ?? ""));
  const [conProyecto, setConProyecto] = useState(true);
  const [nombre, setNombre] = useState(oportunidad?.nombre ?? "");
  const [entrega, setEntrega] = useState(
    sumarDias(hoy, 7 * (SEMANAS_POR_SERVICIO[oportunidad?.servicio ?? ""] ?? 6)),
  );
  const [errores, setErrores] = useState<{ valor?: string; nombre?: string; entrega?: string }>({});

  if (!oportunidad || oportunidad.estado !== "Abierta") {
    return <p className="text-body text-text-muted">Esta oportunidad ya no está abierta.</p>;
  }
  const original = oportunidad.valor;
  const nombreOportunidad = oportunidad.nombre;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const monto = Number(valor);
    const nuevosErrores = {
      valor: valor && monto > 0 ? undefined : "Escribe el valor final en pesos.",
      nombre: !conProyecto || nombre.trim() ? undefined : "Escribe el nombre del proyecto.",
      entrega: !conProyecto || (entrega && entrega >= hoy) ? undefined : "Elige una fecha de entrega a partir de hoy.",
    };
    setErrores(nuevosErrores);
    if (nuevosErrores.valor || nuevosErrores.nombre || nuevosErrores.entrega) return;
    const proyecto = ganarOportunidad({
      oportunidadId,
      valorFinal: monto,
      proyecto: conProyecto ? { nombre: nombre.trim(), fechaEntrega: entrega } : null,
    });
    toast({
      title: "Oportunidad ganada",
      description: proyecto
        ? `${formatAmount(monto)} · Proyecto “${proyecto.nombre}” en Arranque.`
        : `${nombreOportunidad} · ${formatAmount(monto)}`,
      tone: "success",
    });
    onListo();
  }

  const monto = Number(valor);
  const cambio = valor && monto > 0 && monto !== original;

  return (
    <form id={idFormulario} className="flex flex-col gap-6" onSubmit={enviar} noValidate>
      <Input
        label="Valor final (MXN)"
        type="number"
        min={0}
        step={1000}
        autoFocus
        hint={cambio ? `El valor estimado era ${formatAmount(original)}.` : "Sin IVA, en pesos. Confírmalo o ajústalo."}
        value={valor}
        error={errores.valor}
        onChange={(e) => setValor(e.target.value)}
      />
      <fieldset className="flex flex-col gap-4 border-t border-border pt-6">
        <legend className="sr-only">Proyecto</legend>
        <Checkbox label="Crear el proyecto" checked={conProyecto} onCheckedChange={setConProyecto} />
        {conProyecto ? (
          <>
            <p className="-mt-2 text-caption text-text-muted">Empieza hoy en Arranque y aparece en Proyectos.</p>
            <Input label="Nombre del proyecto" value={nombre} error={errores.nombre} onChange={(e) => setNombre(e.target.value)} />
            <Input
              label="Entrega estimada"
              type="date"
              min={hoy}
              value={entrega}
              error={errores.entrega}
              onChange={(e) => setEntrega(e.target.value)}
            />
          </>
        ) : (
          <p className="text-caption text-text-muted">Podrás crear el proyecto después desde Proyectos.</p>
        )}
      </fieldset>
    </form>
  );
}

export function FormPerder({ idFormulario, onListo, oportunidadId }: PropsFormulario & { oportunidadId: string }) {
  const { config, perderOportunidad } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const [motivo, setMotivo] = useState<MotivoPerdida | "">("");
  const [quitarTareas, setQuitarTareas] = useState(true);
  const [error, setError] = useState<string>();

  const oportunidad = datos?.oportunidades.find((o) => o.id === oportunidadId);
  if (!oportunidad || oportunidad.estado !== "Abierta") {
    return <p className="text-body text-text-muted">Esta oportunidad ya no está abierta.</p>;
  }
  const pendientes = datos?.tareas.filter((t) => t.oportunidadId === oportunidadId && t.estado === "Pendiente").length ?? 0;
  const nombreOportunidad = oportunidad.nombre;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!motivo) {
      setError("Elige el motivo. Te sirve para ver en Métricas por qué pierdes ventas.");
      return;
    }
    perderOportunidad({ oportunidadId, motivo, quitarTareas: quitarTareas && pendientes > 0 });
    toast({ title: "Oportunidad perdida", description: `${nombreOportunidad} · ${motivo}` });
    onListo();
  }

  const idError = `${idFormulario}-error`;

  return (
    <form id={idFormulario} className="flex flex-col gap-6" onSubmit={enviar} noValidate>
      <fieldset className="flex flex-col gap-3" aria-describedby={error ? idError : undefined}>
        <legend className="mb-1 text-label-strong text-text">Motivo</legend>
        {config.motivosPerdida.map((m) => (
          <label
            key={m}
            className="flex cursor-pointer items-center gap-3 rounded-row px-3 py-2 text-body text-text hover:bg-surface-hover has-[:checked]:bg-surface-raised"
          >
            <input
              type="radio"
              name={`${idFormulario}-motivo`}
              value={m}
              checked={motivo === m}
              onChange={() => {
                setMotivo(m);
                setError(undefined);
              }}
              className="size-4 accent-[var(--color-text)]"
            />
            {m}
          </label>
        ))}
        {error && (
          <p id={idError} role="alert" className="text-caption text-field-error-text">
            {error}
          </p>
        )}
      </fieldset>
      {pendientes > 0 && (
        <fieldset className="border-t border-border pt-6">
          <legend className="sr-only">Tareas pendientes</legend>
          <Checkbox
            label={
              pendientes === 1 ? "Quitar su tarea pendiente de Hoy" : `Quitar sus ${pendientes} tareas pendientes de Hoy`
            }
            checked={quitarTareas}
            onCheckedChange={setQuitarTareas}
          />
        </fieldset>
      )}
    </form>
  );
}
