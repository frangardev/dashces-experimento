"use client";

// Diálogos para cerrar una oportunidad: Ganada (valor final + proyecto) y Perdida (motivo).

import { useEffect, useState } from "react";
import { HOY, config } from "@/lib/datos";
import { moneda, plural, sumarDias } from "@/lib/formato";
import type { DatosProyecto } from "@/lib/pipeline";
import type { MotivoPerdida } from "@/lib/tipos";
import { Campo, ErrorFormulario, claseInput } from "@/components/formularios/campos";

export interface ResumenCierre {
  id: string;
  empresa: string;
  servicio: string;
  valor: number;
  tareasPendientes: number;
}

function Modal({
  id,
  titulo,
  subtitulo,
  onCancelar,
  onEnviar,
  children,
}: {
  id: string;
  titulo: string;
  subtitulo: string;
  onCancelar: () => void;
  onEnviar: (e: React.FormEvent) => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancelar();
    };
    window.addEventListener("keydown", alTecla);
    return () => window.removeEventListener("keydown", alTecla);
  }, [onCancelar]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/30" onClick={onCancelar} aria-hidden />
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-titulo`}
        onSubmit={onEnviar}
        noValidate
        className="relative max-h-full w-full max-w-md space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
      >
        <div>
          <h2 id={`${id}-titulo`} className="text-base font-semibold text-slate-900">
            {titulo}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">{subtitulo}</p>
        </div>
        {children}
      </form>
    </div>
  );
}

function CasillaTareas({
  n,
  marcada,
  onCambio,
}: {
  n: number;
  marcada: boolean;
  onCambio: (v: boolean) => void;
}) {
  if (n === 0) return null;
  return (
    <label className="flex items-start gap-2 text-sm text-slate-700">
      <input
        type="checkbox"
        checked={marcada}
        onChange={(e) => onCambio(e.target.checked)}
        className="mt-0.5 size-4 rounded border-slate-300 accent-indigo-600"
      />
      <span>
        Quitar {n === 1 ? "su tarea pendiente" : `sus ${plural(n, "tarea pendiente", "tareas pendientes")}`}
        <span className="block text-xs text-slate-500">Si no, seguirán apareciendo en Hoy.</span>
      </span>
    </label>
  );
}

/* ---------- Perdida ---------- */

export function DialogoPerdida({
  op,
  onConfirmar,
  onCancelar,
}: {
  op: ResumenCierre;
  onConfirmar: (motivo: MotivoPerdida, cancelarTareas: boolean) => void;
  onCancelar: () => void;
}) {
  const [motivo, setMotivo] = useState<MotivoPerdida | "">("");
  const [quitar, setQuitar] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!motivo) return setError("Elige el motivo de la pérdida. Es obligatorio.");
    onConfirmar(motivo, quitar);
  }

  return (
    <Modal
      id="perdida"
      titulo="Marcar como perdida"
      subtitulo={`${op.empresa} · ${op.servicio} · ${moneda(op.valor)}`}
      onCancelar={onCancelar}
      onEnviar={enviar}
    >
      <fieldset className="space-y-1">
        <legend className="mb-2 text-sm font-medium text-slate-700">
          Motivo<span className="text-red-600"> *</span>
        </legend>
        {config.motivosPerdida.map((m, i) => (
          <label
            key={m}
            className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${
              motivo === m ? "border-indigo-500 bg-indigo-50 text-indigo-900" : "border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <input
              type="radio"
              name="motivo-perdida"
              value={m}
              checked={motivo === m}
              autoFocus={i === 0}
              onChange={() => {
                setMotivo(m);
                setError(null);
              }}
              className="accent-indigo-600"
            />
            {m}
          </label>
        ))}
      </fieldset>
      <CasillaTareas n={op.tareasPendientes} marcada={quitar} onCambio={setQuitar} />
      <ErrorFormulario mensaje={error} />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="boton-secundario" onClick={onCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="inline-flex items-center rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white shadow-xs hover:bg-red-500"
        >
          Marcar como perdida
        </button>
      </div>
    </Modal>
  );
}

/* ---------- Ganada ---------- */

export function DialogoGanada({
  op,
  onConfirmar,
  onCancelar,
}: {
  op: ResumenCierre;
  onConfirmar: (valorFinal: number, proyecto: DatosProyecto | null, cancelarTareas: boolean) => void;
  onCancelar: () => void;
}) {
  const [valor, setValor] = useState(String(op.valor));
  const [crearProyecto, setCrearProyecto] = useState(true);
  const [inicio, setInicio] = useState(HOY);
  const [entrega, setEntrega] = useState(sumarDias(HOY, 42));
  const [quitar, setQuitar] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const monto = Number(valor.replace(/[^\d.]/g, ""));
  const cambio = monto > 0 && monto !== op.valor ? monto - op.valor : 0;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!(monto > 0)) return setError("Escribe el valor final en MXN.");
    if (crearProyecto) {
      if (!inicio || !entrega) return setError("Elige las fechas de inicio y entrega del proyecto.");
      if (entrega < inicio) return setError("La entrega no puede ser antes del inicio.");
    }
    onConfirmar(monto, crearProyecto ? { fechaInicio: inicio, fechaEntrega: entrega } : null, quitar);
  }

  return (
    <Modal
      id="ganada"
      titulo="Marcar como ganada"
      subtitulo={`${op.empresa} · ${op.servicio}`}
      onCancelar={onCancelar}
      onEnviar={enviar}
    >
      <Campo
        etiqueta="Valor final (MXN)"
        htmlFor="ganada-valor"
        requerido
        ayuda={
          cambio
            ? `${cambio > 0 ? "+" : "−"}${moneda(Math.abs(cambio))} respecto al estimado (${moneda(op.valor)})`
            : "Confirma el monto acordado con el cliente."
        }
      >
        <input
          id="ganada-valor"
          inputMode="numeric"
          className={claseInput}
          value={valor}
          autoFocus
          onChange={(e) => setValor(e.target.value)}
        />
      </Campo>

      <div className="space-y-3 rounded-lg border border-slate-200 p-4">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
          <input
            type="checkbox"
            checked={crearProyecto}
            onChange={(e) => setCrearProyecto(e.target.checked)}
            className="size-4 rounded border-slate-300 accent-indigo-600"
          />
          Crear el proyecto en Arranque
        </label>
        {crearProyecto && (
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Inicio" htmlFor="ganada-inicio">
              <input id="ganada-inicio" type="date" className={claseInput} value={inicio} onChange={(e) => setInicio(e.target.value)} />
            </Campo>
            <Campo etiqueta="Entrega" htmlFor="ganada-entrega">
              <input id="ganada-entrega" type="date" className={claseInput} value={entrega} onChange={(e) => setEntrega(e.target.value)} />
            </Campo>
          </div>
        )}
      </div>

      <CasillaTareas n={op.tareasPendientes} marcada={quitar} onCambio={setQuitar} />
      <p className="text-xs text-slate-500">La empresa pasará a «Cliente».</p>
      <ErrorFormulario mensaje={error} />
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="boton-secundario" onClick={onCancelar}>
          Cancelar
        </button>
        <button
          type="submit"
          className="inline-flex items-center rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white shadow-xs hover:bg-emerald-500"
        >
          Marcar como ganada
        </button>
      </div>
    </Modal>
  );
}
