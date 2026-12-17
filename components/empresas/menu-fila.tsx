"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useClickFuera } from "@/components/use-click-fuera";

export interface OpcionMenu {
  etiqueta: string;
  onClick: () => void;
  /** Si existe, la opción se muestra deshabilitada con esta explicación. */
  deshabilitada?: string;
  peligro?: boolean;
}

/**
 * Menú de acciones de una fila. Se posiciona fijo respecto a la ventana para
 * que no lo recorte el contenedor con scroll horizontal de la tabla.
 */
export function MenuFila({ etiqueta, opciones }: { etiqueta: string; opciones: OpcionMenu[] }) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const contenedor = useRef<HTMLDivElement>(null);
  const cerrar = useCallback(() => setPos(null), []);
  useClickFuera(contenedor, cerrar, pos !== null);

  useEffect(() => {
    if (!pos) return;
    window.addEventListener("scroll", cerrar, true);
    window.addEventListener("resize", cerrar);
    return () => {
      window.removeEventListener("scroll", cerrar, true);
      window.removeEventListener("resize", cerrar);
    };
  }, [pos, cerrar]);

  function alternar() {
    if (pos) return cerrar();
    const r = boton.current?.getBoundingClientRect();
    if (!r) return;
    const alto = opciones.length * 44 + 8;
    const top = r.bottom + alto + 8 > window.innerHeight ? r.top - alto - 4 : r.bottom + 4;
    setPos({ top: Math.max(8, top), right: window.innerWidth - r.right });
  }

  return (
    <div ref={contenedor}>
      <button
        ref={boton}
        type="button"
        aria-haspopup="menu"
        aria-expanded={pos !== null}
        aria-label={etiqueta}
        title="Acciones"
        onClick={alternar}
        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="size-4" aria-hidden>
          <path d="M10 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm0 5.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3Zm1.5 7a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0Z" />
        </svg>
      </button>
      {pos && (
        <div
          role="menu"
          style={{ top: pos.top, right: pos.right }}
          className="fixed z-30 w-64 rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {opciones.map((o) => (
            <button
              key={o.etiqueta}
              type="button"
              role="menuitem"
              disabled={!!o.deshabilitada}
              title={o.deshabilitada}
              onClick={() => {
                cerrar();
                o.onClick();
              }}
              className={`block w-full px-3 py-2 text-left text-sm disabled:cursor-not-allowed ${
                o.peligro ? "text-red-700 hover:bg-red-50" : "text-slate-700 hover:bg-slate-50"
              } disabled:bg-transparent disabled:text-slate-400`}
            >
              {o.etiqueta}
              {o.deshabilitada && <span className="block text-xs text-slate-400">{o.deshabilitada}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
