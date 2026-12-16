"use client";

import { useEffect, useRef } from "react";
import type { VistaPanel } from "@/components/panel/PanelProvider";
import {
  FormAgregarContacto,
  FormCompletarTarea,
  FormNuevaEmpresa,
  FormNuevaOportunidad,
  FormNuevaTarea,
  FormRegistrarActividad,
} from "@/components/panel/formularios";

const TITULOS: Record<VistaPanel["tipo"], string> = {
  "nueva-empresa": "Nueva empresa",
  "nueva-oportunidad": "Nueva oportunidad",
  "nueva-tarea": "Nueva tarea",
  "registrar-actividad": "Registrar actividad",
  "completar-tarea": "Completar tarea",
  "agregar-contacto": "Agregar contacto",
};

export function PanelLateral({ vista, onCerrar }: { vista: VistaPanel | null; onCerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (vista && !dialogo.open) dialogo.showModal();
    if (!vista && dialogo.open) dialogo.close();
  }, [vista]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="titulo-panel"
      onClose={onCerrar}
      onClick={(e) => {
        // Clic en el fondo (fuera del contenido) cierra el panel.
        if (e.target === e.currentTarget) onCerrar();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md bg-white p-0 shadow-2xl
        backdrop:bg-zinc-900/30"
    >
      {vista && (
        <div className="flex h-full flex-col">
          <header className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
            <h2 id="titulo-panel" className="text-base font-semibold text-zinc-900">
              {TITULOS[vista.tipo]}
            </h2>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar panel"
              className="rounded p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              ✕
            </button>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-5">
            <Contenido vista={vista} onListo={onCerrar} />
          </div>
        </div>
      )}
    </dialog>
  );
}

function Contenido({ vista, onListo }: { vista: VistaPanel; onListo: () => void }) {
  // La `key` reinicia el formulario cada vez que se abre con otros datos.
  const key = JSON.stringify(vista);
  switch (vista.tipo) {
    case "nueva-empresa":
      return <FormNuevaEmpresa key={key} onListo={onListo} />;
    case "nueva-oportunidad":
      return <FormNuevaOportunidad key={key} empresaId={vista.empresaId} onListo={onListo} />;
    case "nueva-tarea":
      return (
        <FormNuevaTarea
          key={key}
          empresaId={vista.empresaId}
          oportunidadId={vista.oportunidadId}
          tipoTarea={vista.tipoTarea}
          titulo={vista.titulo}
          onListo={onListo}
        />
      );
    case "registrar-actividad":
      return (
        <FormRegistrarActividad
          key={key}
          empresaId={vista.empresaId}
          oportunidadId={vista.oportunidadId}
          onListo={onListo}
        />
      );
    case "completar-tarea":
      return <FormCompletarTarea key={key} tareaId={vista.tareaId} onListo={onListo} />;
    case "agregar-contacto":
      return <FormAgregarContacto key={key} empresaId={vista.empresaId} onListo={onListo} />;
  }
}
