"use client";

import { useEffect } from "react";
import { useEstadoDatos, type Datos } from "@/lib/store";
import { useInterfaz, type PanelAbierto } from "@/components/interfaz";
import { FormTarea } from "@/components/formularios/form-tarea";
import { FormActividad } from "@/components/formularios/form-actividad";
import { FormEmpresa } from "@/components/formularios/form-empresa";
import { FormOportunidad } from "@/components/formularios/form-oportunidad";
import { FormContacto } from "@/components/formularios/form-contacto";
import { FormCompletar } from "@/components/formularios/form-completar";

function tituloPanel(p: PanelAbierto): string {
  switch (p.tipo) {
    case "empresa":
      return "Nueva empresa";
    case "oportunidad":
      return "Nueva oportunidad";
    case "tarea":
      return p.titulo ?? "Nueva tarea";
    case "actividad":
      return "Registrar actividad";
    case "contacto":
      return "Agregar contacto";
    case "completar":
      return "Completar tarea";
  }
}

export function PanelLateral() {
  const { panel, cerrarPanel } = useInterfaz();
  const estado = useEstadoDatos();

  useEffect(() => {
    if (!panel) return;
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrarPanel();
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [panel, cerrarPanel]);

  if (!panel) return null;
  const titulo = tituloPanel(panel);

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/30" onClick={cerrarPanel} aria-hidden />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="panel-titulo"
        className="relative flex h-full w-full max-w-md flex-col bg-white shadow-xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="panel-titulo" className="text-base font-semibold text-slate-900">
            {titulo}
          </h2>
          <button
            type="button"
            onClick={cerrarPanel}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Cerrar"
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="size-5" aria-hidden>
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 pt-5">
          {estado.estado === "listo" ? (
            <Contenido key={JSON.stringify(panel)} panel={panel} onListo={cerrarPanel} datos={estado.datos} />
          ) : (
            <p className="text-sm text-slate-600">
              {estado.estado === "cargando" ? "Cargando datos…" : "No se pudieron cargar los datos."}
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}

function Contenido({
  panel,
  datos,
  onListo,
}: {
  panel: PanelAbierto;
  datos: Datos;
  onListo: () => void;
}) {
  switch (panel.tipo) {
    case "empresa":
      return <FormEmpresa datos={datos} onListo={onListo} />;
    case "oportunidad":
      return <FormOportunidad datos={datos} empresaId={panel.empresaId} onListo={onListo} />;
    case "tarea":
      return (
        <FormTarea
          datos={datos}
          oportunidadId={panel.oportunidadId}
          empresaId={panel.empresaId}
          tipoTarea={panel.tipoTarea}
          onListo={onListo}
        />
      );
    case "actividad":
      return <FormActividad datos={datos} oportunidadId={panel.oportunidadId} onListo={onListo} />;
    case "contacto":
      return <FormContacto datos={datos} empresaId={panel.empresaId} onListo={onListo} />;
    case "completar":
      return <FormCompletar datos={datos} tareaId={panel.tareaId} onListo={onListo} />;
  }
}
