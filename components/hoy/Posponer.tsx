"use client";

import { useEffect, useId, useRef, useState } from "react";
import { HOY } from "@/lib/datos";
import { fechaCorta, lunesSiguiente, sumarDias } from "@/lib/fechas";
import { Boton, claseCampo } from "@/components/ui";

export function Posponer({ onPosponer }: { onPosponer: (fecha: string) => void }) {
  const [abierto, setAbierto] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const [fecha, setFecha] = useState("");
  const contenedor = useRef<HTMLDivElement>(null);
  const idMenu = useId();
  const manana = sumarDias(HOY, 1);
  const proximaSemana = lunesSiguiente(HOY);

  useEffect(() => {
    if (!abierto) return;
    const alClic = (e: MouseEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) {
        setAbierto(false);
        setEligiendo(false);
      }
    };
    document.addEventListener("mousedown", alClic);
    return () => document.removeEventListener("mousedown", alClic);
  }, [abierto]);

  function cerrar() {
    setAbierto(false);
    setEligiendo(false);
  }

  function elegir(fecha: string) {
    cerrar();
    onPosponer(fecha);
  }

  return (
    <div ref={contenedor} className="relative" onKeyDown={(e) => e.key === "Escape" && cerrar()}>
      <Boton
        tamano="sm"
        variante="fantasma"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls={idMenu}
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
      >
        Posponer
      </Boton>
      {abierto && (
        <div
          id={idMenu}
          role="menu"
          className="absolute right-0 top-full z-10 mt-1 w-60 rounded-lg border border-zinc-200 bg-white py-1 text-sm shadow-lg"
        >
          <OpcionMenu onClick={() => elegir(manana)} detalle={fechaCorta(manana)}>
            Mañana
          </OpcionMenu>
          <OpcionMenu onClick={() => elegir(proximaSemana)} detalle={fechaCorta(proximaSemana)}>
            La próxima semana
          </OpcionMenu>
          {eligiendo ? (
            <form
              className="flex gap-2 px-3 py-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (fecha > HOY) elegir(fecha);
              }}
            >
              <input
                type="date"
                required
                autoFocus
                aria-label="Nueva fecha de vencimiento"
                min={manana}
                className={claseCampo}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
              />
              <Boton type="submit" tamano="sm" variante="primario" disabled={!(fecha > HOY)}>
                OK
              </Boton>
            </form>
          ) : (
            <OpcionMenu onClick={() => setEligiendo(true)}>Elegir fecha…</OpcionMenu>
          )}
        </div>
      )}
    </div>
  );
}

function OpcionMenu({
  onClick,
  detalle,
  children,
}: {
  onClick: () => void;
  detalle?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center justify-between px-3 py-2 text-left text-zinc-800 hover:bg-zinc-50 focus:bg-zinc-50 focus:outline-none"
    >
      <span>{children}</span>
      {detalle && <span className="text-xs text-zinc-500">{detalle}</span>}
    </button>
  );
}
