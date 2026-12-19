"use client";

// Botón Nuevo: panel lateral con Nueva empresa, Nueva oportunidad, Nueva tarea y Registrar actividad.
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Button,
  Drawer,
  Input,
  SegmentedControl,
  Select,
  Textarea,
  useToast,
} from "@dashces/ui";
import { config, HOY } from "@/lib/datos";
import { nuevoId, useCrm } from "@/lib/estado";
import {
  crearEmpresa,
  crearOportunidad,
  crearTarea,
  oportunidadNueva,
  registrarActividad,
} from "@/lib/acciones";
import type {
  EtapaAbierta,
  Fuente,
  Prioridad,
  Servicio,
  TipoActividad,
  TipoTarea,
} from "@/lib/tipos";
import {
  opcionesContacto,
  opcionesEmpresa,
  opcionesEtapa,
  opcionesFuente,
  opcionesOportunidadAbierta,
  opcionesPrioridad,
  opcionesServicio,
  opcionesTipoActividad,
  opcionesTipoTarea,
  RESPONSABLE,
} from "@/components/opciones";

export type TipoFormulario = "empresa" | "oportunidad" | "tarea" | "actividad";

export interface Prellenado {
  empresaId?: string;
  oportunidadId?: string;
  titulo?: string;
  tipoTarea?: TipoTarea;
}

const TITULOS: Record<TipoFormulario, string> = {
  empresa: "Nueva empresa",
  oportunidad: "Nueva oportunidad",
  tarea: "Nueva tarea",
  actividad: "Registrar actividad",
};

const OPCIONES_FORMULARIO: { value: TipoFormulario; label: string }[] = [
  { value: "empresa", label: "Empresa" },
  { value: "oportunidad", label: "Oportunidad" },
  { value: "tarea", label: "Tarea" },
  { value: "actividad", label: "Actividad" },
];

interface ContextoPanel {
  abrir: (tipo: TipoFormulario, prellenado?: Prellenado) => void;
}

const Contexto = createContext<ContextoPanel | null>(null);

export function usePanelNuevo(): ContextoPanel {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("usePanelNuevo se usa dentro de PanelNuevoProvider.");
  return ctx;
}

export function PanelNuevoProvider({ children }: { children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState<TipoFormulario>("tarea");
  const [prellenado, setPrellenado] = useState<Prellenado>({});
  // Cambia en cada apertura para reiniciar los formularios.
  const [version, setVersion] = useState(0);

  const abrir = useCallback((t: TipoFormulario, p: Prellenado = {}) => {
    setTipo(t);
    setPrellenado(p);
    setVersion((v) => v + 1);
    setAbierto(true);
  }, []);

  const cerrar = useCallback(() => setAbierto(false), []);
  const valor = useMemo(() => ({ abrir }), [abrir]);
  const idFormulario = `form-nuevo-${tipo}`;

  return (
    <Contexto.Provider value={valor}>
      {children}
      <Drawer
        open={abierto}
        onOpenChange={setAbierto}
        title={TITULOS[tipo]}
        description="Los cambios se guardan en este navegador."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={cerrar}>
              Cancelar
            </Button>
            <Button type="submit" form={idFormulario}>
              Guardar
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-4">
          <SegmentedControl<TipoFormulario>
            aria-label="Qué quieres crear"
            options={OPCIONES_FORMULARIO}
            value={tipo}
            onValueChange={setTipo}
          />
          {tipo === "empresa" && (
            <FormularioEmpresa key={`e${version}`} id={idFormulario} alTerminar={cerrar} />
          )}
          {tipo === "oportunidad" && (
            <FormularioOportunidad
              key={`o${version}`}
              id={idFormulario}
              prellenado={prellenado}
              alTerminar={cerrar}
              abrir={abrir}
            />
          )}
          {tipo === "tarea" && (
            <FormularioTarea
              key={`t${version}`}
              id={idFormulario}
              prellenado={prellenado}
              alTerminar={cerrar}
            />
          )}
          {tipo === "actividad" && (
            <FormularioActividad
              key={`a${version}`}
              id={idFormulario}
              prellenado={prellenado}
              alTerminar={cerrar}
            />
          )}
        </div>
      </Drawer>
    </Contexto.Provider>
  );
}

interface PropsFormulario {
  id: string;
  alTerminar: () => void;
}

function texto(datos: FormData, campo: string): string {
  return String(datos.get(campo) ?? "").trim();
}

function FormularioEmpresa({ id, alTerminar }: PropsFormulario) {
  const { actualizar } = useCrm();
  const { toast } = useToast();
  const [error, setError] = useState<string>();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const nombre = texto(datos, "nombre");
    if (!nombre) {
      setError("Escribe el nombre de la empresa");
      return;
    }
    actualizar((d) =>
      crearEmpresa(d, {
        id: nuevoId("emp"),
        nombre,
        sitioWeb: texto(datos, "sitioWeb"),
        industria: texto(datos, "industria"),
        tamano: "",
        pais: "MX",
        fuente: texto(datos, "fuente") as Fuente,
        estado: "Identificada",
        porQueEncaja: texto(datos, "porQueEncaja"),
        senalDeCompra: null,
        fechaAlta: HOY,
        responsable: RESPONSABLE,
        ultimaActividad: HOY,
      }),
    );
    toast({ title: "Empresa agregada", description: nombre, tone: "success" });
    alTerminar();
  }

  return (
    <form id={id} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <Input label="Nombre" name="nombre" placeholder="Nova Logística" error={error} />
      <Input label="Sitio web" name="sitioWeb" type="url" placeholder="novalogistica.mx" />
      <Input label="Industria" name="industria" placeholder="Logística" />
      <Select label="Fuente" name="fuente" options={opcionesFuente} defaultValue={config.fuentes[0]} />
      <Textarea
        label="Por qué encaja"
        name="porQueEncaja"
        hint="Qué problema le puedes resolver"
      />
    </form>
  );
}

function FormularioOportunidad({
  id,
  prellenado,
  alTerminar,
  abrir,
}: PropsFormulario & { prellenado: Prellenado; abrir: ContextoPanel["abrir"] }) {
  const { datos: d, actualizar } = useCrm();
  const { toast } = useToast();
  const [empresaId, setEmpresaId] = useState(prellenado.empresaId ?? "");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const contactos = opcionesContacto(d, empresaId);

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const empresa = d.empresas.find((e) => e.id === empresaId);
    const valor = Number(texto(datos, "valor").replace(/[^\d.]/g, ""));
    const nuevos: Record<string, string> = {};
    if (!empresa) nuevos.empresa = "Elige la empresa";
    if (!valor || valor <= 0) nuevos.valor = "Escribe un valor mayor a $0";
    setErrores(nuevos);
    if (!empresa || Object.keys(nuevos).length > 0) return;

    const etapa = texto(datos, "etapa") as EtapaAbierta;
    const opp = oportunidadNueva({
      id: nuevoId("opp"),
      empresa,
      contactoId: texto(datos, "contactoId"),
      servicio: texto(datos, "servicio") as Servicio,
      valor,
      etapa,
      probabilidad: config.probabilidadPorEtapa[etapa],
      hoy: HOY,
      responsable: RESPONSABLE,
    });
    actualizar((x) => crearOportunidad(x, opp));
    toast({
      title: "Oportunidad creada",
      description: `${opp.nombre}. Agenda su próximo paso.`,
      tone: "success",
      action: {
        label: "Agendar próximo paso",
        onClick: () => abrir("tarea", { empresaId: empresa.id, oportunidadId: opp.id }),
      },
    });
    alTerminar();
  }

  return (
    <form id={id} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresa(d)}
        value={empresaId}
        onChange={(e) => setEmpresaId(e.target.value)}
        error={errores.empresa}
      />
      <Select
        key={empresaId}
        label="Contacto"
        name="contactoId"
        options={[{ value: "", label: "Sin contacto todavía" }, ...contactos]}
        defaultValue={contactos[0]?.value ?? ""}
        hint={empresaId && contactos.length === 0 ? "Esta empresa aún no tiene contactos" : undefined}
      />
      <Select label="Servicio" name="servicio" options={opcionesServicio} defaultValue={config.servicios[0]} />
      <Input
        label="Valor"
        name="valor"
        inputMode="decimal"
        placeholder="120,000"
        hint="Monto sin IVA, en pesos"
        error={errores.valor}
      />
      <Select label="Etapa" name="etapa" options={opcionesEtapa} defaultValue={config.etapas[0]} />
    </form>
  );
}

function FormularioTarea({ id, prellenado, alTerminar }: PropsFormulario & { prellenado: Prellenado }) {
  const { datos: d, actualizar } = useCrm();
  const { toast } = useToast();
  const [empresaId, setEmpresaId] = useState(prellenado.empresaId ?? "");
  const [prioridad, setPrioridad] = useState<Prioridad>("Media");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const oportunidades = opcionesOportunidadAbierta(d, empresaId);
  const oportunidadInicial =
    prellenado.oportunidadId && empresaId === prellenado.empresaId
      ? prellenado.oportunidadId
      : (oportunidades[0]?.value ?? "");

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const titulo = texto(datos, "titulo");
    const vencimiento = texto(datos, "vencimiento");
    const nuevos: Record<string, string> = {};
    if (!titulo) nuevos.titulo = "Escribe qué hay que hacer, empezando con un verbo";
    if (!empresaId) nuevos.empresa = "Elige la empresa";
    if (!vencimiento) nuevos.vencimiento = "Elige la fecha";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    actualizar((x) =>
      crearTarea(x, {
        id: nuevoId("tar"),
        titulo,
        tipo: texto(datos, "tipo") as TipoTarea,
        vencimiento,
        hora: texto(datos, "hora") || null,
        prioridad,
        estado: "Pendiente",
        completadaEl: null,
        oportunidadId: texto(datos, "oportunidadId") || null,
        empresaId,
      }),
    );
    toast({ title: "Tarea creada", description: titulo, tone: "success" });
    alTerminar();
  }

  return (
    <form id={id} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <Input
        label="Tarea"
        name="titulo"
        placeholder="Enviar propuesta a Nova Logística"
        defaultValue={prellenado.titulo}
        hint="Empieza con un verbo"
        error={errores.titulo}
      />
      <Select
        label="Tipo"
        name="tipo"
        options={opcionesTipoTarea}
        defaultValue={prellenado.tipoTarea ?? "seguimiento"}
      />
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresa(d)}
        value={empresaId}
        onChange={(e) => setEmpresaId(e.target.value)}
        error={errores.empresa}
      />
      <Select
        key={empresaId}
        label="Oportunidad"
        name="oportunidadId"
        options={[{ value: "", label: "Sin oportunidad" }, ...oportunidades]}
        defaultValue={oportunidadInicial}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Vencimiento"
          name="vencimiento"
          type="date"
          defaultValue={HOY}
          error={errores.vencimiento}
        />
        <Input label="Hora" name="hora" type="time" hint="Opcional" />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-label text-text-muted" id={`${id}-prioridad`}>
          Prioridad
        </span>
        <SegmentedControl<Prioridad>
          aria-label="Prioridad"
          options={[...opcionesPrioridad]}
          value={prioridad}
          onValueChange={setPrioridad}
        />
      </div>
    </form>
  );
}

function FormularioActividad({ id, prellenado, alTerminar }: PropsFormulario & { prellenado: Prellenado }) {
  const { datos: d, actualizar } = useCrm();
  const { toast } = useToast();
  const [empresaId, setEmpresaId] = useState(prellenado.empresaId ?? "");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const oportunidades = opcionesOportunidadAbierta(d, empresaId);
  const contactos = opcionesContacto(d, empresaId);

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const resumen = texto(datos, "resumen");
    const nuevos: Record<string, string> = {};
    if (!empresaId) nuevos.empresa = "Elige la empresa";
    if (!resumen) nuevos.resumen = "Escribe qué pasó";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    actualizar((x) =>
      registrarActividad(x, {
        id: nuevoId("act"),
        tipo: texto(datos, "tipo") as TipoActividad,
        fecha: texto(datos, "fecha") || HOY,
        resumen,
        oportunidadId: texto(datos, "oportunidadId"),
        empresaId,
        contactoId: texto(datos, "contactoId"),
      }),
    );
    toast({ title: "Actividad registrada", description: resumen, tone: "success" });
    alTerminar();
  }

  return (
    <form id={id} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <Select label="Tipo" name="tipo" options={opcionesTipoActividad} defaultValue="llamada" />
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresa(d, true)}
        value={empresaId}
        onChange={(e) => setEmpresaId(e.target.value)}
        error={errores.empresa}
      />
      <Select
        key={`o${empresaId}`}
        label="Oportunidad"
        name="oportunidadId"
        options={[{ value: "", label: "Sin oportunidad" }, ...oportunidades]}
        defaultValue={prellenado.oportunidadId ?? oportunidades[0]?.value ?? ""}
      />
      <Select
        key={`c${empresaId}`}
        label="Contacto"
        name="contactoId"
        options={[{ value: "", label: "Sin contacto" }, ...contactos]}
        defaultValue={contactos[0]?.value ?? ""}
      />
      <Input label="Fecha" name="fecha" type="date" defaultValue={HOY} />
      <Textarea
        label="Resumen"
        name="resumen"
        hint="Lo que acordaron y siguientes pasos"
        error={errores.resumen}
      />
    </form>
  );
}
