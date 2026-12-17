"use client";

import { useEffect, useState } from "react";
import { MOTIVOS_DESCARTE } from "@/lib/empresas";
import { plural } from "@/lib/formato";
import { Campo, ErrorFormulario, claseInput } from "@/components/formularios/campos";

/** Diálogo modal para descartar una o varias empresas con motivo. */
export function DialogoDescartar({
  nombres,
  oportunidadesAbiertas,
  onConfirmar,
  onCancelar,
}: {
  nombres: string[];
  oportunidadesAbiertas: number;
  onConfirmar: (motivo: string) => void;
  onCancelar: () => void;
}) {
  const [motivo, setMotivo] = useState("");
  const [detalle, setDetalle] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancelar();
    };
    window.addEventListener("keydown", alTecla);
    return () => window.removeEventListener("keydown", alTecla);
  }, [onCancelar]);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!motivo) return setError("Elige el motivo del descarte.");
    const texto = motivo === "Otro" ? detalle.trim() : [motivo, detalle.trim()].filter(Boolean).join(": ");
    if (!texto) return setError("Describe el motivo.");
    onConfirmar(texto);
  }

  const titulo =
    nombres.length === 1 ? `Descartar ${nombres[0]}` : `Descartar ${plural(nombres.length, "empresa", "empresas")}`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/30" onClick={onCancelar} aria-hidden />
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="descartar-titulo"
        onSubmit={enviar}
        noValidate
        className="relative w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 id="descartar-titulo" className="text-base font-semibold text-slate-900">
          {titulo}
        </h2>
        {nombres.length > 1 && (
          <p className="text-sm text-slate-600">
            {nombres.slice(0, 5).join(", ")}
            {nombres.length > 5 && ` y ${nombres.length - 5} más`}.
          </p>
        )}
        <Campo etiqueta="Motivo" htmlFor="descartar-motivo" requerido>
          <select
            id="descartar-motivo"
            className={claseInput}
            value={motivo}
            autoFocus
            onChange={(e) => setMotivo(e.target.value)}
          >
            <option value="">Elige un motivo</option>
            {MOTIVOS_DESCARTE.map((m) => (
              <option key={m}>{m}</option>
            ))}
            <option>Otro</option>
          </select>
        </Campo>
        <Campo etiqueta={motivo === "Otro" ? "¿Cuál?" : "Detalle (opcional)"} htmlFor="descartar-detalle">
          <input id="descartar-detalle" className={claseInput} value={detalle} onChange={(e) => setDetalle(e.target.value)} />
        </Campo>
        {oportunidadesAbiertas > 0 && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {oportunidadesAbiertas === 1
              ? "Hay 1 oportunidad abierta: seguirá en el Pipeline hasta que la marques como Perdida."
              : `Hay ${oportunidadesAbiertas} oportunidades abiertas: seguirán en el Pipeline hasta que las marques como Perdidas.`}
          </p>
        )}
        <ErrorFormulario mensaje={error} />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="boton-secundario" onClick={onCancelar}>
            Cancelar
          </button>
          <button type="submit" className="inline-flex items-center rounded-md bg-red-600 px-3 py-2 text-sm font-medium text-white shadow-xs hover:bg-red-500">
            Descartar
          </button>
        </div>
      </form>
    </div>
  );
}
