"use client";

// Estado de interfaz compartido: el panel lateral de formularios y los avisos.

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { TipoTarea } from "@/lib/tipos";

export type PanelAbierto =
  | { tipo: "empresa" }
  | { tipo: "oportunidad"; empresaId?: string }
  | {
      tipo: "tarea";
      oportunidadId?: string;
      empresaId?: string;
      tipoTarea?: TipoTarea;
      /** Texto del encabezado del panel, por ejemplo "Agendar próximo paso". */
      titulo?: string;
    }
  | { tipo: "actividad"; oportunidadId?: string }
  | { tipo: "contacto"; empresaId: string }
  | { tipo: "completar"; tareaId: string };

export interface Aviso {
  id: number;
  mensaje: string;
  deshacer?: () => void;
}

interface Interfaz {
  panel: PanelAbierto | null;
  abrirPanel: (p: PanelAbierto) => void;
  cerrarPanel: () => void;
  avisos: Aviso[];
  avisar: (mensaje: string, deshacer?: () => void) => void;
  quitarAviso: (id: number) => void;
}

const Contexto = createContext<Interfaz | null>(null);

export function ProveedorInterfaz({ children }: { children: React.ReactNode }) {
  const [panel, setPanel] = useState<PanelAbierto | null>(null);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const siguienteId = useRef(1);

  const quitarAviso = useCallback((id: number) => {
    setAvisos((a) => a.filter((x) => x.id !== id));
  }, []);

  const avisar = useCallback(
    (mensaje: string, deshacer?: () => void) => {
      const id = siguienteId.current++;
      setAvisos((a) => [...a.slice(-2), { id, mensaje, deshacer }]);
      window.setTimeout(() => quitarAviso(id), 6000);
    },
    [quitarAviso],
  );

  const valor = useMemo<Interfaz>(
    () => ({
      panel,
      abrirPanel: setPanel,
      cerrarPanel: () => setPanel(null),
      avisos,
      avisar,
      quitarAviso,
    }),
    [panel, avisos, avisar, quitarAviso],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useInterfaz(): Interfaz {
  const c = useContext(Contexto);
  if (!c) throw new Error("useInterfaz debe usarse dentro de ProveedorInterfaz");
  return c;
}
