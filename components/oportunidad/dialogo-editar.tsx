"use client";

// Diálogo para editar los datos de una oportunidad abierta (incluida la propuesta).

import { useEffect, useState } from "react";
import { HOY, config } from "@/lib/datos";
import type { CambiosOportunidad } from "@/lib/oportunidad";
import type { Contacto, Fuente, Oportunidad, Servicio } from "@/lib/tipos";
import { Campo, ErrorFormulario, claseInput } from "@/components/formularios/campos";

function aNumero(s: string): number {
  return Number(s.replace(/[^\d.]/g, ""));
}

export function DialogoEditar({
  oportunidad: o,
  contactos,
  responsables,
  enfocarPropuesta,
  onGuardar,
  onCancelar,
}: {
  oportunidad: Oportunidad;
  contactos: Contacto[];
  responsables: string[];
  /** Abrir con el foco en la sección de propuesta. */
  enfocarPropuesta?: boolean;
  onGuardar: (c: CambiosOportunidad) => void;
  onCancelar: () => void;
}) {
  const [v, setV] = useState({
    nombre: o.nombre,
    valor: String(o.valor),
    probabilidad: String(o.probabilidad),
    fechaCierreEstimada: o.fechaCierreEstimada ?? "",
    responsable: o.responsable,
    servicio: o.servicio,
    fuente: o.fuente,
    contactoId: o.contactoId,
    enlace: o.propuesta?.enlace ?? "",
    fechaEnvio: o.propuesta?.fechaEnvio ?? (enfocarPropuesta ? HOY : ""),
    monto: o.propuesta ? String(o.propuesta.monto) : enfocarPropuesta ? String(o.valor) : "",
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancelar();
    };
    window.addEventListener("keydown", alTecla);
    return () => window.removeEventListener("keydown", alTecla);
  }, [onCancelar]);

  const set =
    (k: keyof typeof v) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setV({ ...v, [k]: e.target.value });

  const porDefecto =
    o.estado === "Abierta" ? config.probabilidadPorEtapa[o.etapa as keyof typeof config.probabilidadPorEtapa] : null;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const valor = aNumero(v.valor);
    const prob = Number(v.probabilidad);
    const hayPropuesta = !!(v.enlace.trim() || v.fechaEnvio || v.monto.trim());
    const monto = aNumero(v.monto);

    if (!v.nombre.trim()) return setError("Escribe el nombre de la oportunidad.");
    if (!(valor > 0)) return setError("Escribe el valor estimado en MXN.");
    if (!Number.isInteger(prob) || prob < 0 || prob > 100)
      return setError("La probabilidad debe ser un número entero entre 0 y 100.");
    if (!v.contactoId) return setError("Elige el contacto principal.");
    if (hayPropuesta) {
      if (!v.enlace.trim()) return setError("Escribe el archivo o enlace de la propuesta.");
      if (!v.fechaEnvio) return setError("Elige la fecha de envío de la propuesta.");
      if (v.fechaEnvio > HOY) return setError("La fecha de envío no puede ser futura.");
      if (!(monto > 0)) return setError("Escribe el monto de la propuesta en MXN.");
    }

    onGuardar({
      nombre: v.nombre.trim(),
      valor,
      probabilidad: prob,
      fechaCierreEstimada: v.fechaCierreEstimada || null,
      responsable: v.responsable.trim(),
      servicio: v.servicio as Servicio,
      fuente: v.fuente as Fuente,
      contactoId: v.contactoId,
      propuesta: hayPropuesta ? { enlace: v.enlace.trim(), fechaEnvio: v.fechaEnvio, monto } : null,
    });
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/30" onClick={onCancelar} aria-hidden />
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="editar-titulo"
        onSubmit={enviar}
        noValidate
        className="relative max-h-full w-full max-w-lg space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 id="editar-titulo" className="text-base font-semibold text-slate-900">
          Editar oportunidad
        </h2>

        <Campo etiqueta="Nombre" htmlFor="ed-nombre" requerido>
          <input id="ed-nombre" className={claseInput} value={v.nombre} onChange={set("nombre")} autoFocus={!enfocarPropuesta} />
        </Campo>

        <div className="grid grid-cols-2 gap-3">
          <Campo etiqueta="Valor (MXN)" htmlFor="ed-valor" requerido>
            <input id="ed-valor" inputMode="numeric" className={claseInput} value={v.valor} onChange={set("valor")} />
          </Campo>
          <Campo
            etiqueta="Probabilidad (%)"
            htmlFor="ed-prob"
            ayuda={porDefecto !== null ? `Por defecto en ${o.etapa}: ${porDefecto}%` : undefined}
          >
            <input
              id="ed-prob"
              type="number"
              min={0}
              max={100}
              className={claseInput}
              value={v.probabilidad}
              onChange={set("probabilidad")}
            />
          </Campo>
          <Campo etiqueta="Servicio" htmlFor="ed-servicio">
            <select id="ed-servicio" className={claseInput} value={v.servicio} onChange={set("servicio")}>
              {config.servicios.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Fuente" htmlFor="ed-fuente">
            <select id="ed-fuente" className={claseInput} value={v.fuente} onChange={set("fuente")}>
              {config.fuentes.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Cierre estimado" htmlFor="ed-cierre">
            <input id="ed-cierre" type="date" className={claseInput} value={v.fechaCierreEstimada} onChange={set("fechaCierreEstimada")} />
          </Campo>
          <Campo etiqueta="Responsable" htmlFor="ed-resp">
            <input id="ed-resp" list="ed-resp-lista" className={claseInput} value={v.responsable} onChange={set("responsable")} />
            <datalist id="ed-resp-lista">
              {responsables.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </Campo>
        </div>

        <Campo etiqueta="Contacto principal" htmlFor="ed-contacto" requerido>
          <select id="ed-contacto" className={claseInput} value={v.contactoId} onChange={set("contactoId")}>
            <option value="">Elige un contacto</option>
            {contactos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} · {c.puesto}
              </option>
            ))}
          </select>
        </Campo>

        <fieldset className="space-y-3 rounded-lg border border-slate-200 p-4">
          <legend className="px-1 text-sm font-semibold text-slate-900">Propuesta</legend>
          <p className="-mt-1 text-xs text-slate-500">Déjala vacía si aún no se envía.</p>
          <Campo etiqueta="Archivo o enlace" htmlFor="ed-enlace">
            <input
              id="ed-enlace"
              className={claseInput}
              placeholder="https://… o nombre del archivo"
              value={v.enlace}
              onChange={set("enlace")}
              autoFocus={enfocarPropuesta}
            />
          </Campo>
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Fecha de envío" htmlFor="ed-envio">
              <input id="ed-envio" type="date" max={HOY} className={claseInput} value={v.fechaEnvio} onChange={set("fechaEnvio")} />
            </Campo>
            <Campo etiqueta="Monto (MXN)" htmlFor="ed-monto">
              <input id="ed-monto" inputMode="numeric" className={claseInput} value={v.monto} onChange={set("monto")} />
            </Campo>
          </div>
          {(v.enlace || v.fechaEnvio || v.monto) && (
            <button
              type="button"
              className="boton-texto -ml-2 text-red-700 hover:bg-red-50"
              onClick={() => setV({ ...v, enlace: "", fechaEnvio: "", monto: "" })}
            >
              Quitar propuesta
            </button>
          )}
        </fieldset>

        <ErrorFormulario mensaje={error} />
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="boton-secundario" onClick={onCancelar}>
            Cancelar
          </button>
          <button type="submit" className="boton-primario">
            Guardar cambios
          </button>
        </div>
      </form>
    </div>
  );
}
