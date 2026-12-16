"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

export interface AccionMenu {
  etiqueta: string;
  onSelect: () => void;
  /** Si viene, la acción está deshabilitada y se muestra este motivo. */
  deshabilitada?: string;
  peligro?: boolean;
}

/**
 * Menú de acciones de una fila. Se dibuja con posición fija para que no lo
 * recorte el contenedor con scroll horizontal de la tabla.
 */
export function MenuFila({ etiqueta, acciones }: { etiqueta: string; acciones: AccionMenu[] }) {
  const [abierto, setAbierto] = useState(false);
  const [estilo, setEstilo] = useState<CSSProperties>({});
  const boton = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const idMenu = useId();

  useLayoutEffect(() => {
    if (!abierto || !boton.current || !menu.current) return;
    const r = boton.current.getBoundingClientRect();
    const alto = menu.current.offsetHeight;
    const ancho = menu.current.offsetWidth;
    const arriba = r.bottom + alto + 8 > window.innerHeight && r.top > alto + 8;
    setEstilo({
      top: arriba ? r.top - alto - 4 : r.bottom + 4,
      left: Math.max(8, r.right - ancho),
    });
    menu.current.querySelector<HTMLButtonElement>("[role=menuitem]:not([aria-disabled=true])")?.focus();
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    const cerrar = () => setAbierto(false);
    const alClic = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !boton.current?.contains(t)) cerrar();
    };
    document.addEventListener("mousedown", alClic);
    window.addEventListener("scroll", cerrar, true);
    window.addEventListener("resize", cerrar);
    return () => {
      document.removeEventListener("mousedown", alClic);
      window.removeEventListener("scroll", cerrar, true);
      window.removeEventListener("resize", cerrar);
    };
  }, [abierto]);

  function moverFoco(delta: number) {
    const items = [...(menu.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(i + delta + items.length) % items.length]?.focus();
  }

  return (
    <>
      <button
        ref={boton}
        type="button"
        aria-label={etiqueta}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={abierto ? idMenu : undefined}
        onClick={() => setAbierto(!abierto)}
        className="rounded-md px-2 py-1 text-lg leading-none text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900
          focus-visible:outline-2 focus-visible:outline-indigo-600"
      >
        ⋯
      </button>
      {abierto && (
        <ul
          ref={menu}
          id={idMenu}
          role="menu"
          aria-label={etiqueta}
          style={{ position: "fixed", ...estilo }}
          className="z-40 w-64 rounded-lg border border-zinc-200 bg-white py-1 text-left shadow-lg"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setAbierto(false);
              boton.current?.focus();
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              moverFoco(1);
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              moverFoco(-1);
            } else if (e.key === "Tab") {
              setAbierto(false);
            }
          }}
        >
          {acciones.map((a) => (
            <li key={a.etiqueta} role="none">
              <button
                type="button"
                role="menuitem"
                aria-disabled={a.deshabilitada ? true : undefined}
                onClick={() => {
                  if (a.deshabilitada) return;
                  setAbierto(false);
                  a.onSelect();
                }}
                className={`block w-full px-4 py-2 text-left text-sm focus:bg-zinc-50 focus:outline-none ${
                  a.deshabilitada
                    ? "cursor-not-allowed text-zinc-400"
                    : a.peligro
                      ? "text-red-700 hover:bg-red-50"
                      : "text-zinc-800 hover:bg-zinc-50"
                }`}
              >
                {a.etiqueta}
                {a.deshabilitada && <span className="block text-xs text-zinc-400">{a.deshabilitada}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
