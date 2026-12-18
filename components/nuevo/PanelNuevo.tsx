"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Button, Drawer, SegmentedControl, useToast } from "@dashces/ui";
import { useCRM } from "@/lib/estado";
import {
  FormularioActividad,
  FormularioContacto,
  FormularioEmpresa,
  FormularioOportunidad,
  FormularioTarea,
  ID_FORMULARIO,
  type Guardado,
  type ValoresIniciales,
} from "./formularios";

export type Formulario = "empresa" | "oportunidad" | "tarea" | "actividad" | "contacto";

const TITULOS: Record<Formulario, string> = {
  empresa: "Nueva empresa",
  oportunidad: "Nueva oportunidad",
  tarea: "Nueva tarea",
  actividad: "Registrar actividad",
  contacto: "Agregar contacto",
};

const BOTON_GUARDAR: Record<Formulario, string> = {
  empresa: "Guardar empresa",
  oportunidad: "Guardar oportunidad",
  tarea: "Guardar tarea",
  actividad: "Registrar actividad",
  contacto: "Guardar contacto",
};

const OPCIONES_NUEVO: { value: Formulario; label: string }[] = [
  { value: "empresa", label: "Empresa" },
  { value: "oportunidad", label: "Oportunidad" },
  { value: "tarea", label: "Tarea" },
  { value: "actividad", label: "Actividad" },
];

interface PanelApi {
  /** Abre un formulario. `general` muestra el selector de los cuatro formularios de Nuevo. */
  abrir: (formulario: Formulario, inicial?: ValoresIniciales, general?: boolean) => void;
}

const PanelContexto = createContext<PanelApi | null>(null);

export function usePanelNuevo(): PanelApi {
  const api = useContext(PanelContexto);
  if (!api) throw new Error("usePanelNuevo debe usarse dentro de PanelNuevoProvider");
  return api;
}

interface Apertura {
  formulario: Formulario;
  inicial: ValoresIniciales;
  general: boolean;
  /** Cambia en cada apertura para reiniciar el formulario. */
  clave: number;
}

export function PanelNuevoProvider({ children }: { children: ReactNode }) {
  const crm = useCRM();
  const { toast } = useToast();
  const [abierto, setAbierto] = useState(false);
  const [apertura, setApertura] = useState<Apertura>({
    formulario: "tarea",
    inicial: {},
    general: false,
    clave: 0,
  });

  const abrir = useCallback<PanelApi["abrir"]>((formulario, inicial = {}, general = false) => {
    setApertura((previa) => ({ formulario, inicial, general, clave: previa.clave + 1 }));
    setAbierto(true);
  }, []);

  const api = useMemo(() => ({ abrir }), [abrir]);

  function alGuardar({ titulo, descripcion, siguientePaso }: Guardado) {
    setAbierto(false);
    // Una oportunidad nueva nace sin tarea: se ofrece agendar su próximo paso.
    toast({
      title: titulo,
      description: descripcion,
      tone: "success",
      action: siguientePaso
        ? { label: "Agendar próximo paso", onClick: () => abrir("tarea", siguientePaso) }
        : undefined,
    });
  }

  const { formulario, inicial, general, clave } = apertura;
  const empresaInicial =
    crm.estado === "listo" && inicial.empresaId
      ? crm.datos.empresas.find((e) => e.id === inicial.empresaId)?.nombre
      : undefined;

  function renderFormulario() {
    if (crm.estado !== "listo") return null;
    const props = { datos: crm.datos, inicial, alGuardar };
    switch (formulario) {
      case "empresa":
        return <FormularioEmpresa key={clave} {...props} />;
      case "oportunidad":
        return <FormularioOportunidad key={clave} {...props} />;
      case "tarea":
        return <FormularioTarea key={clave} {...props} />;
      case "actividad":
        return <FormularioActividad key={clave} {...props} />;
      case "contacto":
        return <FormularioContacto key={clave} {...props} />;
    }
  }

  return (
    <PanelContexto.Provider value={api}>
      {children}
      <Drawer
        open={abierto}
        onOpenChange={setAbierto}
        title={TITULOS[formulario]}
        description={general ? "Elige qué quieres agregar." : empresaInicial}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form={ID_FORMULARIO}>
              {BOTON_GUARDAR[formulario]}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6">
          {general && (
            <SegmentedControl<Formulario>
              aria-label="Qué quieres agregar"
              options={OPCIONES_NUEVO}
              value={formulario}
              onValueChange={(valor) =>
                setApertura((previa) => ({ ...previa, formulario: valor, clave: previa.clave + 1 }))
              }
            />
          )}
          {renderFormulario()}
        </div>
      </Drawer>
    </PanelContexto.Provider>
  );
}
