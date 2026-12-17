"use client";

import { useEffect, type RefObject } from "react";

/** Llama a `onFuera` cuando se hace clic fuera de `ref` o se presiona Escape. */
export function useClickFuera(
  ref: RefObject<HTMLElement | null>,
  onFuera: () => void,
  activo: boolean,
) {
  useEffect(() => {
    if (!activo) return;
    const alClic = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onFuera();
    };
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFuera();
    };
    document.addEventListener("mousedown", alClic);
    document.addEventListener("keydown", alTecla);
    return () => {
      document.removeEventListener("mousedown", alClic);
      document.removeEventListener("keydown", alTecla);
    };
  }, [ref, onFuera, activo]);
}
