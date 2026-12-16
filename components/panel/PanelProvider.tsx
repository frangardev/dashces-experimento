"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { TipoTarea } from "@/lib/tipos";
import { restaurar, type Datos } from "@/lib/store";
import { PanelLateral } from "@/components/panel/PanelLateral";

export type VistaPanel =
  | { tipo: "nueva-empresa" }
  | { tipo: "nueva-oportunidad"; empresaId?: string }
  | { tipo: "nueva-tarea"; empresaId?: string; oportunidadId?: string; tipoTarea?: TipoTarea; titulo?: string }
  | { tipo: "registrar-actividad"; empresaId?: string; oportunidadId?: string }
  | { tipo: "completar-tarea"; tareaId: string }
  | { tipo: "agregar-contacto"; empresaId: string };

interface Aviso {
  id: number;
  mensaje: string;
  deshacer?: Datos;
}

interface ContextoPanel {
  abrir: (vista: VistaPanel) => void;
  cerrar: () => void;
  /** Muestra un aviso breve. Si se pasa `deshacer`, ofrece volver a ese estado. */
  avisar: (mensaje: string, deshacer?: Datos | null) => void;
}

const Contexto = createContext<ContextoPanel | null>(null);

export function usePanel(): ContextoPanel {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("usePanel debe usarse dentro de <PanelProvider>");
  return ctx;
}

export function PanelProvider({ children }: { children: ReactNode }) {
  const [vista, setVista] = useState<VistaPanel | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);

  const cerrar = useCallback(() => setVista(null), []);
  const avisar = useCallback((mensaje: string, deshacer?: Datos | null) => {
    clearTimeout(temporizador.current);
    setAviso({ id: Date.now(), mensaje, deshacer: deshacer ?? undefined });
    temporizador.current = setTimeout(() => setAviso(null), 6000);
  }, []);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  return (
    <Contexto.Provider value={{ abrir: setVista, cerrar, avisar }}>
      {children}
      <PanelLateral vista={vista} onCerrar={cerrar} />
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
        {aviso && (
          <div
            key={aviso.id}
            className="pointer-events-auto flex items-center gap-4 rounded-lg bg-zinc-900 px-4 py-3 text-sm text-white shadow-lg"
          >
            <span>{aviso.mensaje}</span>
            {aviso.deshacer && (
              <button
                type="button"
                className="font-semibold text-indigo-300 hover:text-indigo-200"
                onClick={() => {
                  restaurar(aviso.deshacer!);
                  setAviso(null);
                }}
              >
                Deshacer
              </button>
            )}
            <button
              type="button"
              aria-label="Cerrar aviso"
              className="text-zinc-400 hover:text-white"
              onClick={() => setAviso(null)}
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </Contexto.Provider>
  );
}
