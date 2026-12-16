"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { HOY, config } from "@/lib/datos";
import { sumarDias } from "@/lib/fechas";
import { moneda } from "@/lib/formato";
import { instantanea, marcarGanada, marcarPerdida } from "@/lib/store";
import type { MotivoPerdida, Oportunidad } from "@/lib/tipos";
import { Boton, Campo, claseCampo } from "@/components/ui";
import { usePanel } from "@/components/panel/PanelProvider";

function Dialogo({
  titulo,
  descripcion,
  onCerrar,
  onEnviar,
  children,
  pie,
}: {
  titulo: string;
  descripcion: ReactNode;
  onCerrar: () => void;
  onEnviar: () => void;
  children: ReactNode;
  pie: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={onCerrar}
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
      className="m-auto w-full max-w-md rounded-xl bg-white p-0 shadow-2xl backdrop:bg-zinc-900/30"
    >
      <form
        className="space-y-5 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          onEnviar();
        }}
      >
        <div>
          <h2 id={idTitulo} className="text-base font-semibold text-zinc-900">
            {titulo}
          </h2>
          <p className="mt-1 text-sm text-zinc-600">{descripcion}</p>
        </div>
        {children}
        <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
          <Boton onClick={onCerrar}>Cancelar</Boton>
          {pie}
        </div>
      </form>
    </dialog>
  );
}

/** Pide el motivo (obligatorio) y marca la oportunidad como perdida. */
export function DialogoPerdida({
  oportunidad,
  empresa,
  onCerrar,
}: {
  oportunidad: Oportunidad;
  empresa: string;
  onCerrar: () => void;
}) {
  const { avisar } = usePanel();
  const [motivo, setMotivo] = useState<MotivoPerdida | "">("");

  return (
    <Dialogo
      titulo={`Marcar como perdida: ${empresa}`}
      descripcion={`${oportunidad.servicio} · ${moneda(oportunidad.valor)}. Saldrá del tablero y quedará en Perdidas con su motivo.`}
      onCerrar={onCerrar}
      onEnviar={() => {
        if (!motivo) return;
        const antes = instantanea();
        marcarPerdida(oportunidad.id, motivo);
        avisar(`${empresa} marcada como perdida: ${motivo}`, antes);
        onCerrar();
      }}
      pie={
        <Boton type="submit" variante="primario" disabled={!motivo} className="bg-red-600! hover:bg-red-700!">
          Marcar como perdida
        </Boton>
      }
    >
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium text-zinc-700">Motivo (obligatorio)</legend>
        {config.motivosPerdida.map((m) => (
          <label key={m} className="flex items-center gap-2 text-sm text-zinc-800">
            <input
              type="radio"
              name="motivo"
              value={m}
              required
              checked={motivo === m}
              onChange={() => setMotivo(m)}
              className="size-4 accent-indigo-600"
            />
            {m}
          </label>
        ))}
      </fieldset>
    </Dialogo>
  );
}

/** Confirma el valor final, marca la oportunidad como ganada y ofrece crear el proyecto. */
export function DialogoGanada({
  oportunidad,
  empresa,
  onCerrar,
}: {
  oportunidad: Oportunidad;
  empresa: string;
  onCerrar: () => void;
}) {
  const { avisar } = usePanel();
  const [valor, setValor] = useState(String(oportunidad.valor));
  const [crearProyecto, setCrearProyecto] = useState(true);
  const [inicio, setInicio] = useState(HOY);
  const [entrega, setEntrega] = useState(sumarDias(HOY, 42));
  const numero = Number(valor);
  const fechasValidas = !crearProyecto || (Boolean(inicio) && Boolean(entrega) && entrega >= inicio);
  const valido = numero > 0 && fechasValidas;

  return (
    <Dialogo
      titulo={`Marcar como ganada: ${empresa}`}
      descripcion={`${oportunidad.servicio}. ${empresa} pasará a Cliente.`}
      onCerrar={onCerrar}
      onEnviar={() => {
        if (!valido) return;
        const antes = instantanea();
        marcarGanada(oportunidad.id, numero, crearProyecto ? { fechaInicio: inicio, fechaEntrega: entrega } : undefined);
        avisar(
          `¡Ganada! ${empresa} · ${moneda(numero)}${crearProyecto ? " · Proyecto creado en Arranque" : ""}`,
          antes,
        );
        onCerrar();
      }}
      pie={
        <Boton type="submit" variante="primario" disabled={!valido} className="bg-emerald-600! hover:bg-emerald-700!">
          Marcar como ganada
        </Boton>
      }
    >
      <Campo
        etiqueta="Valor final (MXN)"
        ayuda={numero > 0 && numero !== oportunidad.valor ? `Valor anterior: ${moneda(oportunidad.valor)}` : undefined}
      >
        <input
          required
          autoFocus
          type="number"
          min={1}
          step={1000}
          inputMode="numeric"
          className={claseCampo}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
      </Campo>
      <fieldset className="space-y-4 rounded-lg border border-zinc-200 p-4">
        <legend className="px-1">
          <label className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <input
              type="checkbox"
              checked={crearProyecto}
              onChange={(e) => setCrearProyecto(e.target.checked)}
              className="size-4 rounded border-zinc-300 accent-indigo-600"
            />
            Crear el proyecto
          </label>
        </legend>
        {crearProyecto ? (
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Inicio">
              <input
                required
                type="date"
                className={claseCampo}
                value={inicio}
                onChange={(e) => setInicio(e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Entrega">
              <input
                required
                type="date"
                min={inicio}
                className={claseCampo}
                value={entrega}
                onChange={(e) => setEntrega(e.target.value)}
              />
            </Campo>
            {!fechasValidas && (
              <p className="col-span-2 text-xs text-red-700">La entrega debe ser igual o posterior al inicio.</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">Podrás crearlo después desde Proyectos.</p>
        )}
      </fieldset>
    </Dialogo>
  );
}
