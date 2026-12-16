"use client";

// Panel lateral único de la app: el menú Nuevo (empresa, oportunidad, tarea,
// actividad) y los pasos que se abren desde una fila (completar, posponer,
// agregar contacto). Cualquier componente lo abre con `usePaneles().abrir(...)`.

import { createContext, useCallback, useContext, useId, useMemo, useState, type ReactNode } from "react";
import { Button, Drawer, SegmentedControl } from "@dashces/ui";
import { useDatos } from "@/lib/crm";
import {
  FormActividad,
  FormCompletar,
  FormContacto,
  FormEmpresa,
  FormOportunidad,
  FormPosponer,
  FormTarea,
  type InicialTarea,
} from "./formularios";
import { FormDescartar, FormEstadoLote } from "./formulariosEmpresas";
import { FormGanar, FormPerder } from "./formulariosOportunidades";
import { FormActividadOportunidad, FormEditarOportunidad } from "./formulariosDetalle";

export type FormularioNuevo = "empresa" | "oportunidad" | "tarea" | "actividad";

export type Panel =
  | { tipo: "nuevo"; formulario: FormularioNuevo; tarea?: InicialTarea; empresaId?: string }
  | { tipo: "completar"; tareaId: string }
  | { tipo: "posponer"; tareaId: string }
  | { tipo: "contacto"; empresaId: string }
  | { tipo: "descartar"; empresaIds: string[] }
  | { tipo: "estado-lote"; empresaIds: string[] }
  | { tipo: "ganar"; oportunidadId: string }
  | { tipo: "perder"; oportunidadId: string }
  | { tipo: "editar-oportunidad"; oportunidadId: string }
  | { tipo: "actividad-oportunidad"; oportunidadId: string };

interface PanelesContexto {
  abrir: (panel: Panel) => void;
  cerrar: () => void;
}

const Contexto = createContext<PanelesContexto | null>(null);

const OPCIONES_NUEVO: { value: FormularioNuevo; label: string }[] = [
  { value: "tarea", label: "Tarea" },
  { value: "actividad", label: "Actividad" },
  { value: "oportunidad", label: "Oportunidad" },
  { value: "empresa", label: "Empresa" },
];

const TITULO_NUEVO: Record<FormularioNuevo, string> = {
  empresa: "Nueva empresa",
  oportunidad: "Nueva oportunidad",
  tarea: "Nueva tarea",
  actividad: "Registrar actividad",
};

const ENVIAR_NUEVO: Record<FormularioNuevo, string> = {
  empresa: "Agregar empresa",
  oportunidad: "Crear oportunidad",
  tarea: "Crear tarea",
  actividad: "Registrar actividad",
};

export function PanelesProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [abierto, setAbierto] = useState(false);
  // Cambia en cada apertura para que los formularios empiecen limpios.
  const [apertura, setApertura] = useState(0);

  const abrir = useCallback((nuevo: Panel) => {
    setPanel(nuevo);
    setAbierto(true);
    setApertura((n) => n + 1);
  }, []);
  const cerrar = useCallback(() => setAbierto(false), []);
  const valor = useMemo(() => ({ abrir, cerrar }), [abrir, cerrar]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      {panel && (
        <ContenidoPanel
          key={apertura}
          panel={panel}
          abierto={abierto}
          onCerrar={cerrar}
          onCambiarFormulario={(formulario) => setPanel({ tipo: "nuevo", formulario })}
        />
      )}
    </Contexto.Provider>
  );
}

export function usePaneles(): PanelesContexto {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("usePaneles debe usarse dentro de <PanelesProvider>.");
  return contexto;
}

function ContenidoPanel({
  panel,
  abierto,
  onCerrar,
  onCambiarFormulario,
}: {
  panel: Panel;
  abierto: boolean;
  onCerrar: () => void;
  onCambiarFormulario: (formulario: FormularioNuevo) => void;
}) {
  const idFormulario = useId();
  const datos = useDatos();
  const props = { idFormulario, onListo: onCerrar };

  let titulo: string;
  let descripcion: ReactNode;
  let enviar: string;
  let cancelar = "Cancelar";
  let cuerpo: ReactNode;

  switch (panel.tipo) {
    case "nuevo": {
      titulo = TITULO_NUEVO[panel.formulario];
      enviar = ENVIAR_NUEVO[panel.formulario];
      const formularios: Record<FormularioNuevo, ReactNode> = {
        tarea: <FormTarea {...props} inicial={panel.tarea} />,
        actividad: <FormActividad {...props} inicial={panel.tarea} />,
        oportunidad: <FormOportunidad {...props} inicial={{ empresaId: panel.empresaId }} />,
        empresa: <FormEmpresa {...props} />,
      };
      cuerpo = (
        <div className="flex flex-col gap-6">
          <SegmentedControl
            aria-label="Qué quieres crear"
            options={OPCIONES_NUEVO}
            value={panel.formulario}
            onValueChange={onCambiarFormulario}
          />
          <div key={panel.formulario}>{formularios[panel.formulario]}</div>
        </div>
      );
      break;
    }
    case "completar": {
      const tarea = datos?.tareas.find((t) => t.id === panel.tareaId);
      titulo = "Tarea completada";
      descripcion = tarea ? `${tarea.titulo}. ¿Qué pasó y qué sigue?` : undefined;
      enviar = "Guardar";
      cancelar = "Omitir";
      cuerpo = <FormCompletar {...props} tareaId={panel.tareaId} />;
      break;
    }
    case "posponer": {
      const tarea = datos?.tareas.find((t) => t.id === panel.tareaId);
      titulo = "Posponer tarea";
      descripcion = tarea?.titulo;
      enviar = "Posponer";
      cuerpo = <FormPosponer {...props} tareaId={panel.tareaId} />;
      break;
    }
    case "contacto": {
      const empresa = datos?.empresas.find((e) => e.id === panel.empresaId);
      titulo = "Agregar contacto";
      descripcion = empresa ? `${empresa.nombre}${empresa.industria ? ` · ${empresa.industria}` : ""}` : undefined;
      enviar = "Agregar contacto";
      cuerpo = <FormContacto {...props} empresaId={panel.empresaId} />;
      break;
    }
    case "descartar": {
      const nombres = panel.empresaIds
        .map((id) => datos?.empresas.find((e) => e.id === id)?.nombre)
        .filter(Boolean);
      titulo = nombres.length === 1 ? "Descartar empresa" : `Descartar ${nombres.length} empresas`;
      descripcion = nombres.length === 1 ? nombres[0] : undefined;
      enviar = "Descartar";
      cuerpo = <FormDescartar {...props} empresaIds={panel.empresaIds} />;
      break;
    }
    case "estado-lote": {
      const n = panel.empresaIds.length;
      titulo = "Cambiar estado";
      descripcion = `${n} ${n === 1 ? "empresa seleccionada" : "empresas seleccionadas"}`;
      enviar = "Cambiar estado";
      cuerpo = <FormEstadoLote {...props} empresaIds={panel.empresaIds} />;
      break;
    }
    case "ganar": {
      const oportunidad = datos?.oportunidades.find((o) => o.id === panel.oportunidadId);
      titulo = "Marcar como ganada";
      descripcion = oportunidad?.nombre;
      enviar = "Marcar como ganada";
      cuerpo = <FormGanar {...props} oportunidadId={panel.oportunidadId} />;
      break;
    }
    case "perder": {
      const oportunidad = datos?.oportunidades.find((o) => o.id === panel.oportunidadId);
      titulo = "Marcar como perdida";
      descripcion = oportunidad?.nombre;
      enviar = "Marcar como perdida";
      cuerpo = <FormPerder {...props} oportunidadId={panel.oportunidadId} />;
      break;
    }
    case "editar-oportunidad": {
      const oportunidad = datos?.oportunidades.find((o) => o.id === panel.oportunidadId);
      titulo = "Editar oportunidad";
      descripcion = oportunidad?.nombre;
      enviar = "Guardar cambios";
      cuerpo = <FormEditarOportunidad {...props} oportunidadId={panel.oportunidadId} />;
      break;
    }
    case "actividad-oportunidad": {
      const oportunidad = datos?.oportunidades.find((o) => o.id === panel.oportunidadId);
      titulo = "Registrar actividad";
      descripcion = oportunidad?.nombre;
      enviar = "Registrar actividad";
      cuerpo = <FormActividadOportunidad {...props} oportunidadId={panel.oportunidadId} />;
      break;
    }
  }

  return (
    <Drawer
      open={abierto}
      onOpenChange={(open) => !open && onCerrar()}
      title={titulo}
      description={descripcion}
      footer={
        <div className="flex w-full justify-end gap-2">
          <Button variant="secondary" onClick={onCerrar}>
            {cancelar}
          </Button>
          <Button type="submit" form={idFormulario}>
            {enviar}
          </Button>
        </div>
      }
    >
      {cuerpo}
    </Drawer>
  );
}
