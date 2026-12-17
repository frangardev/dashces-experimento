"use client";

import { useInterfaz } from "@/components/interfaz";

export function Avisos() {
  const { avisos, quitarAviso } = useInterfaz();
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
      {avisos.map((a) => (
        <div
          key={a.id}
          className="pointer-events-auto flex items-center gap-4 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg"
        >
          <span>{a.mensaje}</span>
          {a.deshacer && (
            <button
              type="button"
              className="font-semibold text-indigo-300 hover:text-indigo-200"
              onClick={() => {
                a.deshacer?.();
                quitarAviso(a.id);
              }}
            >
              Deshacer
            </button>
          )}
          <button
            type="button"
            aria-label="Cerrar aviso"
            className="text-slate-400 hover:text-white"
            onClick={() => quitarAviso(a.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
