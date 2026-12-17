"use client";

import { useCallback, useRef, useState } from "react";
import { HOY } from "@/lib/datos";
import { posponerTarea } from "@/lib/acciones";
import { fechaCorta, proximoLunes, sumarDias } from "@/lib/formato";
import { actualizar, obtenerDatos, reemplazar } from "@/lib/store";
import type { Tarea } from "@/lib/tipos";
import { useInterfaz } from "@/components/interfaz";
import { useClickFuera } from "@/components/use-click-fuera";
import { claseInput } from "@/components/formularios/campos";

export function MenuPosponer({ tarea }: { tarea: Tarea }) {
  const { avisar } = useInterfaz();
  const [abierto, setAbierto] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const manana = sumarDias(HOY, 1);
  const [fecha, setFecha] = useState(manana);
  const ref = useRef<HTMLDivElement>(null);
  const cerrar = useCallback(() => {
    setAbierto(false);
    setEligiendo(false);
  }, []);
  useClickFuera(ref, cerrar, abierto);

  const lunes = proximoLunes(HOY);

  function posponer(nueva: string) {
    const antes = obtenerDatos();
    actualizar((d) => posponerTarea(d, tarea.id, nueva));
    avisar(`Pospuesta para el ${fechaCorta(nueva)}`, antes ? () => reemplazar(antes) : undefined);
    cerrar();
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label={`Posponer: ${tarea.titulo}`}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
        className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      >
        Posponer
      </button>
      {abierto && (
        <div role="menu" className="absolute right-0 top-full z-20 mt-1 w-60 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          <OpcionMenu etiqueta="Mañana" detalle={fechaCorta(manana)} onClick={() => posponer(manana)} />
          <OpcionMenu etiqueta="La próxima semana" detalle={fechaCorta(lunes)} onClick={() => posponer(lunes)} />
          {eligiendo ? (
            <form
              className="flex gap-2 px-3 py-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (fecha) posponer(fecha);
              }}
            >
              <input
                type="date"
                aria-label="Nueva fecha"
                min={manana}
                autoFocus
                className={`${claseInput} py-1`}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
              />
              <button type="submit" className="boton-primario py-1" disabled={!fecha || fecha < manana}>
                OK
              </button>
            </form>
          ) : (
            <OpcionMenu etiqueta="Elegir fecha…" onClick={() => setEligiendo(true)} />
          )}
        </div>
      )}
    </div>
  );
}

function OpcionMenu({
  etiqueta,
  detalle,
  onClick,
}: {
  etiqueta: string;
  detalle?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
    >
      {etiqueta}
      {detalle && <span className="text-xs text-slate-400">{detalle}</span>}
    </button>
  );
}
