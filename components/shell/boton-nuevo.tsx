"use client";

import { useCallback, useRef, useState } from "react";
import { useInterfaz, type PanelAbierto } from "@/components/interfaz";
import { useClickFuera } from "@/components/use-click-fuera";

const OPCIONES: { etiqueta: string; panel: PanelAbierto }[] = [
  { etiqueta: "Nueva empresa", panel: { tipo: "empresa" } },
  { etiqueta: "Nueva oportunidad", panel: { tipo: "oportunidad" } },
  { etiqueta: "Nueva tarea", panel: { tipo: "tarea" } },
  { etiqueta: "Registrar actividad", panel: { tipo: "actividad" } },
];

export function BotonNuevo() {
  const { abrirPanel } = useInterfaz();
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const cerrar = useCallback(() => setAbierto(false), []);
  useClickFuera(ref, cerrar, abierto);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={abierto}
        onClick={() => setAbierto((a) => !a)}
        className="boton-primario"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="size-4" aria-hidden>
          <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
        </svg>
        Nuevo
      </button>
      {abierto && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-1 w-52 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {OPCIONES.map((o) => (
            <button
              key={o.etiqueta}
              type="button"
              role="menuitem"
              className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => {
                setAbierto(false);
                abrirPanel(o.panel);
              }}
            >
              {o.etiqueta}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
