"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MOTIVOS_DESCARTE } from "@/lib/empresas";
import { plural } from "@/lib/formato";
import { descartarEmpresas, instantanea } from "@/lib/store";
import type { Empresa } from "@/lib/tipos";
import { Boton, Campo, claseCampo } from "@/components/ui";
import { usePanel } from "@/components/panel/PanelProvider";

const OTRO = "__otro__";

/** Pide el motivo y descarta una o varias empresas. */
export function DialogoDescartar({
  empresas,
  oportunidadesAbiertas,
  onCerrar,
}: {
  empresas: Empresa[];
  /** Cuántas oportunidades abiertas tienen, en total, estas empresas. */
  oportunidadesAbiertas: number;
  onCerrar: (descartadas: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { avisar } = usePanel();
  const [motivo, setMotivo] = useState("");
  const [otro, setOtro] = useState("");
  const idTitulo = useId();

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  const texto = motivo === OTRO ? otro.trim() : motivo;
  const titulo =
    empresas.length === 1 ? `Descartar ${empresas[0].nombre}` : `Descartar ${plural(empresas.length, "empresa")}`;

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={() => onCerrar(false)}
      onClick={(e) => e.target === e.currentTarget && onCerrar(false)}
      className="m-auto w-full max-w-md rounded-xl bg-white p-0 shadow-2xl backdrop:bg-zinc-900/30"
    >
      <form
        className="space-y-5 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!texto) return;
          const antes = instantanea();
          descartarEmpresas(
            empresas.map((x) => x.id),
            texto,
          );
          avisar(
            empresas.length === 1
              ? `${empresas[0].nombre} descartada: ${texto}`
              : `${plural(empresas.length, "empresa descartada", "empresas descartadas")}: ${texto}`,
            antes,
          );
          onCerrar(true);
        }}
      >
        <div>
          <h2 id={idTitulo} className="text-base font-semibold text-zinc-900">
            {titulo}
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Saldrá de tus listas de trabajo, pero queda guardada en Descartadas por si cambia algo.
          </p>
        </div>

        {oportunidadesAbiertas > 0 && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {empresas.length === 1 ? "Tiene" : "Entre ellas hay"}{" "}
            {plural(oportunidadesAbiertas, "oportunidad abierta", "oportunidades abiertas")}. Seguirán abiertas en
            Pipeline; márcalas como perdidas ahí si ya no van.
          </p>
        )}

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium text-zinc-700">Motivo</legend>
          {[...MOTIVOS_DESCARTE, OTRO].map((m) => (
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
              {m === OTRO ? "Otro" : m}
            </label>
          ))}
          {motivo === OTRO && (
            <Campo etiqueta="¿Cuál?" className="pl-6">
              <input
                autoFocus
                required
                className={claseCampo}
                value={otro}
                onChange={(e) => setOtro(e.target.value)}
              />
            </Campo>
          )}
        </fieldset>

        <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
          <Boton onClick={() => onCerrar(false)}>Cancelar</Boton>
          <Boton type="submit" variante="primario" disabled={!texto} className="bg-red-600! hover:bg-red-700!">
            Descartar
          </Boton>
        </div>
      </form>
    </dialog>
  );
}
