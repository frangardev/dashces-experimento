"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "@dashces/ui";
import { Ellipsis } from "lucide-react";

export interface OpcionMenu {
  id: string;
  label: string;
  onSelect: () => void;
  /** Dibuja una línea divisoria antes de la opción. */
  separada?: boolean;
}

interface Props {
  /** Nombre accesible del botón ("Acciones de Nova Logística"). */
  label: string;
  opciones: OpcionMenu[];
}

const ANCHO = 224;

/**
 * Botón "…" con un menú de acciones. El menú se dibuja en un portal con posición fija
 * para que el scroll del tablero no lo recorte. Flechas, Inicio/Fin, Escape y Tab.
 */
export function MenuTarjeta({ label, opciones }: Props) {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);

  const cerrar = (devolverFoco = true) => {
    setAbierto(false);
    setPos(null);
    if (devolverFoco) boton.current?.focus();
  };

  useLayoutEffect(() => {
    if (!abierto || !boton.current) return;
    const r = boton.current.getBoundingClientRect();
    const alto = menu.current?.offsetHeight ?? 0;
    const abajo = r.bottom + 4 + alto <= window.innerHeight;
    setPos({
      top: abajo ? r.bottom + 4 : Math.max(8, r.top - 4 - alto),
      left: Math.min(Math.max(8, r.right - ANCHO), window.innerWidth - ANCHO - 8),
    });
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    menu.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!menu.current?.contains(t) && !boton.current?.contains(t)) cerrar(false);
    };
    const alMoverse = () => cerrar(false);
    document.addEventListener("pointerdown", fuera);
    window.addEventListener("resize", alMoverse);
    window.addEventListener("scroll", alMoverse, true);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      window.removeEventListener("resize", alMoverse);
      window.removeEventListener("scroll", alMoverse, true);
    };
  }, [abierto]);

  const alTeclear = (e: KeyboardEvent<HTMLUListElement>) => {
    const items = [...(menu.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const ir = (n: number) => items[(n + items.length) % items.length]?.focus();
    if (e.key === "ArrowDown") ir(i + 1);
    else if (e.key === "ArrowUp") ir(i - 1);
    else if (e.key === "Home") ir(0);
    else if (e.key === "End") ir(items.length - 1);
    else if (e.key === "Escape") cerrar();
    else if (e.key === "Tab") return cerrar(false);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <>
      <IconButton
        ref={boton}
        icon={Ellipsis}
        label={label}
        variant="ghost"
        size="sm"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={abierto ? id : undefined}
        onClick={(e) => {
          e.stopPropagation();
          if (abierto) cerrar();
          else setAbierto(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !abierto) {
            e.preventDefault();
            setAbierto(true);
          }
        }}
      />
      {abierto &&
        createPortal(
          <ul
            ref={menu}
            id={id}
            role="menu"
            aria-label={label}
            onKeyDown={alTeclear}
            style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: ANCHO }}
            className="fixed z-50 flex flex-col rounded-card border border-border bg-surface-raised p-1 shadow-overlay"
          >
            {opciones.map((o) => (
              <li key={o.id} role="none" className={o.separada ? "mt-1 border-t border-border pt-1" : undefined}>
                <button
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => {
                    cerrar();
                    o.onSelect();
                  }}
                  className="w-full cursor-pointer rounded-row px-3 py-2 text-start text-label text-text outline-none hover:bg-surface-hover focus-visible:bg-surface-hover"
                >
                  {o.label}
                </button>
              </li>
            ))}
          </ul>,
          document.body,
        )}
    </>
  );
}
