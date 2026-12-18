"use client";

// Panel lateral con los formularios de creación: Nueva empresa, Nueva oportunidad,
// Nueva tarea, Registrar actividad y Agregar contacto. Se abre desde el botón Nuevo
// o desde las acciones de cada vista, con valores iniciales.

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Button, Drawer, Input, SegmentedControl, Select, Textarea, useToast } from "@dashces/ui";
import { config, HOY } from "@/lib/datos";
import { useCRM } from "@/lib/estado";
import { normalizarSitio, PAISES, TAMANOS } from "@/lib/consultas";
import type { EtapaAbierta, Fuente, Prioridad, Servicio, TipoActividad, TipoTarea } from "@/lib/tipos";

export type Panel =
  | { tipo: "empresa" }
  | { tipo: "oportunidad"; empresaId?: string }
  | {
      tipo: "tarea";
      oportunidadId?: string;
      empresaId?: string;
      titulo?: string;
      tipoTarea?: TipoTarea;
      vencimiento?: string;
    }
  | { tipo: "actividad"; oportunidadId?: string; empresaId?: string }
  | { tipo: "contacto"; empresaId: string };

type TipoNuevo = "empresa" | "oportunidad" | "tarea" | "actividad";

const OPCIONES_NUEVO: { value: TipoNuevo; label: string }[] = [
  { value: "empresa", label: "Empresa" },
  { value: "oportunidad", label: "Oportunidad" },
  { value: "tarea", label: "Tarea" },
  { value: "actividad", label: "Actividad" },
];

const TITULOS: Record<Panel["tipo"], string> = {
  empresa: "Nueva empresa",
  oportunidad: "Nueva oportunidad",
  tarea: "Nueva tarea",
  actividad: "Registrar actividad",
  contacto: "Agregar contacto",
};

const ID_FORM = "form-panel-nuevo";

interface ContextoPanel {
  abrir: (panel: Panel) => void;
}

const Contexto = createContext<ContextoPanel | null>(null);

export function usePanel(): ContextoPanel {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("usePanel debe usarse dentro de ProveedorPanel");
  return ctx;
}

export function ProveedorPanel({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [version, setVersion] = useState(0);

  const abrir = useCallback((p: Panel) => {
    setPanel(p);
    setVersion((v) => v + 1);
    setAbierto(true);
  }, []);
  const cerrar = useCallback(() => setAbierto(false), []);
  const valor = useMemo(() => ({ abrir }), [abrir]);

  const esNuevo = panel && panel.tipo !== "contacto";

  return (
    <Contexto.Provider value={valor}>
      {children}
      {panel && (
        <Drawer
          open={abierto}
          onOpenChange={setAbierto}
          title={TITULOS[panel.tipo]}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={cerrar}>
                Cancelar
              </Button>
              <Button type="submit" form={ID_FORM}>
                Guardar
              </Button>
            </div>
          }
        >
          <div className="flex flex-col gap-5">
            {esNuevo && (
              <SegmentedControl<TipoNuevo>
                aria-label="Qué quieres crear"
                options={OPCIONES_NUEVO}
                value={panel.tipo as TipoNuevo}
                onValueChange={(t) => abrir({ tipo: t })}
              />
            )}
            <Formulario key={version} panel={panel} alGuardar={cerrar} />
          </div>
        </Drawer>
      )}
    </Contexto.Provider>
  );
}

function Formulario({ panel, alGuardar }: { panel: Panel; alGuardar: () => void }) {
  switch (panel.tipo) {
    case "empresa":
      return <FormEmpresa alGuardar={alGuardar} />;
    case "oportunidad":
      return <FormOportunidad panel={panel} alGuardar={alGuardar} />;
    case "tarea":
      return <FormTarea panel={panel} alGuardar={alGuardar} />;
    case "actividad":
      return <FormActividad panel={panel} alGuardar={alGuardar} />;
    case "contacto":
      return <FormContacto panel={panel} alGuardar={alGuardar} />;
  }
}

const opciones = <T extends string>(valores: readonly T[]) =>
  valores.map((v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }));

const PRIORIDADES: Prioridad[] = ["Alta", "Media", "Baja"];

/** Empresas y oportunidades abiertas como opciones de Select. */
function useOpcionesRegistro() {
  const { datos } = useCRM();
  return useMemo(() => {
    const nombreEmpresa = new Map(datos.empresas.map((e) => [e.id, e.nombre]));
    return {
      empresas: datos.empresas
        .filter((e) => e.estado !== "Descartada")
        .map((e) => ({ value: e.id, label: e.nombre }))
        .sort((a, b) => a.label.localeCompare(b.label, "es")),
      oportunidades: datos.oportunidades
        .filter((o) => o.estado === "Abierta")
        .map((o) => ({ value: o.id, label: `${o.nombre} (${o.etapa})`, empresaId: o.empresaId }))
        .sort((a, b) => a.label.localeCompare(b.label, "es")),
      nombreEmpresa,
    };
  }, [datos.empresas, datos.oportunidades]);
}

function Form({ onSubmit, children }: { onSubmit: () => void; children: ReactNode }) {
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };
  return (
    <form id={ID_FORM} noValidate onSubmit={enviar} className="flex flex-col gap-4">
      {children}
    </form>
  );
}

const OPCIONES_TAMANO = [
  { value: "", label: "Sin dato" },
  ...TAMANOS.map((t) => ({ value: t, label: `${t} personas` })),
];
const OPCIONES_PAIS = Object.entries(PAISES).map(([value, label]) => ({ value, label }));

function FormEmpresa({ alGuardar }: { alGuardar: () => void }) {
  const { datos, crearEmpresa } = useCRM();
  const { toast } = useToast();
  const [nombre, setNombre] = useState("");
  const [sitioWeb, setSitioWeb] = useState("");
  const [industria, setIndustria] = useState("");
  const [tamano, setTamano] = useState("");
  const [pais, setPais] = useState("MX");
  const [fuente, setFuente] = useState<Fuente>(config.fuentes[0]);
  const [porQue, setPorQue] = useState("");
  const [senal, setSenal] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  return (
    <Form
      onSubmit={() => {
        const e: Record<string, string> = {};
        const sitio = normalizarSitio(sitioWeb);
        if (!nombre.trim()) e.nombre = "Escribe el nombre de la empresa.";
        if (!sitio) e.sitio = "Escribe el sitio web, por ejemplo empresa.mx.";
        else if (!/^[^\s/]+\.[^\s]{2,}$/.test(sitio)) e.sitio = "Revisa el sitio: falta el dominio (.mx, .com…).";
        else {
          const repetida = datos.empresas.find((x) => normalizarSitio(x.sitioWeb) === sitio);
          if (repetida) e.sitio = `Ya tienes esta empresa: ${repetida.nombre} (${repetida.estado}).`;
        }
        setErrores(e);
        if (Object.keys(e).length) return;
        crearEmpresa({
          nombre,
          sitioWeb: sitio,
          industria,
          tamano,
          pais,
          fuente,
          porQueEncaja: porQue,
          senalDeCompra: senal,
        });
        toast({ title: "Empresa agregada", description: `${nombre.trim()} · Sin contacto`, tone: "success" });
        alGuardar();
      }}
    >
      <Input
        label="Nombre"
        placeholder="Nova Logística"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        error={errores.nombre}
        required
      />
      <Input
        label="Sitio web"
        placeholder="empresa.mx"
        inputMode="url"
        value={sitioWeb}
        onChange={(e) => setSitioWeb(e.target.value)}
        error={errores.sitio}
        required
      />
      <p className="text-label-sm text-text-muted">Lo demás es opcional; puedes completarlo después.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Industria" placeholder="Logística" value={industria} onChange={(e) => setIndustria(e.target.value)} />
        <Select label="Tamaño" options={OPCIONES_TAMANO} value={tamano} onChange={(e) => setTamano(e.target.value)} />
        <Select label="País" options={OPCIONES_PAIS} value={pais} onChange={(e) => setPais(e.target.value)} />
        <Select
          label="Fuente"
          options={opciones(config.fuentes)}
          value={fuente}
          onChange={(e) => setFuente(e.target.value as Fuente)}
        />
      </div>
      <Textarea
        label="Por qué encaja"
        placeholder="Equipo de producto sin diseñador; construyen con IA."
        value={porQue}
        onChange={(e) => setPorQue(e.target.value)}
      />
      <Input
        label="Señal de compra"
        placeholder="Publicó vacante de diseñador"
        hint="Algo que indique que podrían comprar pronto."
        value={senal}
        onChange={(e) => setSenal(e.target.value)}
      />
    </Form>
  );
}

function FormOportunidad({
  panel,
  alGuardar,
}: {
  panel: Extract<Panel, { tipo: "oportunidad" }>;
  alGuardar: () => void;
}) {
  const { datos, crearOportunidad, crearEmpresa, crearContacto } = useCRM();
  const { toast } = useToast();
  const { empresas } = useOpcionesRegistro();
  const [origen, setOrigen] = useState<"existente" | "nueva">("existente");
  const [empresaId, setEmpresaId] = useState(panel.empresaId ?? "");
  const [empresaNombre, setEmpresaNombre] = useState("");
  const [empresaSitio, setEmpresaSitio] = useState("");
  const [contactoId, setContactoId] = useState("");
  const [contactoNombre, setContactoNombre] = useState("");
  const [contactoPuesto, setContactoPuesto] = useState("");
  const [servicio, setServicio] = useState<Servicio>(config.servicios[0]);
  const [valor, setValor] = useState("");
  const [etapa, setEtapa] = useState<EtapaAbierta>(config.etapas[0]);
  const [fuente, setFuente] = useState<Fuente>(
    datos.empresas.find((e) => e.id === panel.empresaId)?.fuente ?? config.fuentes[0],
  );
  const [cierre, setCierre] = useState("");
  const [paso, setPaso] = useState("");
  const [pasoTipo, setPasoTipo] = useState<TipoTarea>("seguimiento");
  const [pasoFecha, setPasoFecha] = useState(HOY);
  const [errores, setErrores] = useState<Record<string, string>>({});

  const esNueva = origen === "nueva";
  const contactos = [
    ...datos.contactos
      .filter((c) => c.empresaId === empresaId)
      .map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre })),
    { value: CONTACTO_NUEVO, label: "Nuevo contacto…" },
  ];
  const contactoNuevo = esNueva || contactoId === CONTACTO_NUEVO;

  return (
    <Form
      onSubmit={() => {
        const e: Record<string, string> = {};
        const sitio = normalizarSitio(empresaSitio);
        if (esNueva) {
          if (!empresaNombre.trim()) e.empresaNombre = "Escribe el nombre de la empresa.";
          if (!sitio) e.empresaSitio = "Escribe el sitio web, por ejemplo empresa.mx.";
          else if (!/^[^\s/]+\.[^\s]{2,}$/.test(sitio)) e.empresaSitio = "Revisa el sitio: falta el dominio (.mx, .com…).";
          else {
            const repetida = datos.empresas.find((x) => normalizarSitio(x.sitioWeb) === sitio);
            if (repetida) e.empresaSitio = `Ya tienes esta empresa: ${repetida.nombre}. Elígela en Existente.`;
          }
        } else {
          if (!empresaId) e.empresa = "Elige la empresa.";
          else if (!contactoId) e.contacto = "Elige el contacto o agrega uno nuevo.";
        }
        if (contactoNuevo && !contactoNombre.trim()) e.contactoNombre = "Escribe el nombre del contacto.";
        const monto = Number(valor);
        if (!valor || !Number.isFinite(monto) || monto <= 0) e.valor = "Escribe un monto mayor a cero.";
        if (!paso.trim()) e.paso = "Escribe el próximo paso, empezando con un verbo. Sin él, la oportunidad se enfría.";
        if (!pasoFecha) e.pasoFecha = "Elige cuándo lo harás.";
        setErrores(e);
        if (Object.keys(e).length) return;

        const idEmpresa = esNueva
          ? crearEmpresa({
              nombre: empresaNombre,
              sitioWeb: sitio,
              industria: "",
              fuente,
              porQueEncaja: "",
            })
          : empresaId;
        const idContacto = contactoNuevo
          ? crearContacto({ empresaId: idEmpresa, nombre: contactoNombre, puesto: contactoPuesto, correo: "", telefono: "" })
          : contactoId;
        crearOportunidad({
          empresaId: idEmpresa,
          contactoId: idContacto,
          servicio,
          valor: monto,
          etapa,
          fuente,
          fechaCierreEstimada: cierre || null,
          proximoPaso: { titulo: paso, vencimiento: pasoFecha, tipo: pasoTipo },
        });
        const nombre = esNueva ? empresaNombre.trim() : datos.empresas.find((x) => x.id === idEmpresa)?.nombre;
        toast({
          title: "Oportunidad creada",
          description: `${servicio} · ${nombre} en ${etapa}`,
          tone: "success",
        });
        alGuardar();
      }}
    >
      <SegmentedControl<"existente" | "nueva">
        aria-label="Empresa"
        options={[
          { value: "existente", label: "Empresa existente" },
          { value: "nueva", label: "Empresa nueva" },
        ]}
        value={origen}
        onValueChange={(v) => {
          setOrigen(v);
          setErrores({});
        }}
      />
      {esNueva ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Empresa"
            placeholder="Nova Logística"
            value={empresaNombre}
            onChange={(e) => setEmpresaNombre(e.target.value)}
            error={errores.empresaNombre}
          />
          <Input
            label="Sitio web"
            placeholder="empresa.mx"
            inputMode="url"
            value={empresaSitio}
            onChange={(e) => setEmpresaSitio(e.target.value)}
            error={errores.empresaSitio}
          />
        </div>
      ) : (
        <>
          <Select
            label="Empresa"
            placeholder="Elige una empresa"
            options={empresas}
            value={empresaId}
            onChange={(e) => {
              const id = e.target.value;
              setEmpresaId(id);
              const lista = datos.contactos.filter((c) => c.empresaId === id);
              setContactoId(lista.length === 1 ? lista[0].id : lista.length === 0 ? CONTACTO_NUEVO : "");
              const emp = datos.empresas.find((x) => x.id === id);
              if (emp) setFuente(emp.fuente);
            }}
            error={errores.empresa}
          />
          <Select
            label="Contacto"
            placeholder={empresaId ? "Elige un contacto" : "Primero elige la empresa"}
            options={contactos}
            value={contactoId}
            onChange={(e) => setContactoId(e.target.value)}
            error={errores.contacto}
            disabled={!empresaId}
          />
        </>
      )}
      {contactoNuevo && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nombre del contacto"
            value={contactoNombre}
            onChange={(e) => setContactoNombre(e.target.value)}
            error={errores.contactoNombre}
          />
          <Input
            label="Puesto"
            placeholder="Head of Product"
            hint="Opcional"
            value={contactoPuesto}
            onChange={(e) => setContactoPuesto(e.target.value)}
          />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Servicio"
          options={opciones(config.servicios)}
          value={servicio}
          onChange={(e) => setServicio(e.target.value as Servicio)}
        />
        <Input
          label="Valor"
          type="number"
          inputMode="numeric"
          min={0}
          hint="Monto sin IVA, en MXN"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          error={errores.valor}
        />
        <Select
          label="Etapa inicial"
          options={config.etapas.map((et) => ({ value: et, label: `${et} · ${config.probabilidadPorEtapa[et]}%` }))}
          value={etapa}
          onChange={(e) => setEtapa(e.target.value as EtapaAbierta)}
        />
        <Select
          label="Fuente"
          options={opciones(config.fuentes)}
          value={fuente}
          onChange={(e) => setFuente(e.target.value as Fuente)}
        />
      </div>
      <Input
        label="Cierre estimado"
        type="date"
        hint="Opcional"
        value={cierre}
        min={HOY}
        onChange={(e) => setCierre(e.target.value)}
      />
      <Input
        label="Próximo paso"
        placeholder="Enviar primer mensaje por LinkedIn"
        value={paso}
        onChange={(e) => setPaso(e.target.value)}
        error={errores.paso}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Tipo de paso"
          options={opciones(config.tiposTarea)}
          value={pasoTipo}
          onChange={(e) => setPasoTipo(e.target.value as TipoTarea)}
        />
        <Input
          label="Cuándo"
          type="date"
          min={HOY}
          value={pasoFecha}
          onChange={(e) => setPasoFecha(e.target.value)}
          error={errores.pasoFecha}
          required
        />
      </div>
    </Form>
  );
}

const CONTACTO_NUEVO = "__nuevo";

function FormTarea({ panel, alGuardar }: { panel: Extract<Panel, { tipo: "tarea" }>; alGuardar: () => void }) {
  const { crearTarea } = useCRM();
  const { toast } = useToast();
  const { empresas, oportunidades } = useOpcionesRegistro();
  const inicialEmpresa =
    panel.empresaId ?? oportunidades.find((o) => o.value === panel.oportunidadId)?.empresaId ?? "";
  const [titulo, setTitulo] = useState(panel.titulo ?? "");
  const [tipo, setTipo] = useState<TipoTarea>(panel.tipoTarea ?? "seguimiento");
  const [vencimiento, setVencimiento] = useState(panel.vencimiento ?? HOY);
  const [hora, setHora] = useState("");
  const [prioridad, setPrioridad] = useState<Prioridad>("Media");
  const [oportunidadId, setOportunidadId] = useState(panel.oportunidadId ?? "");
  const [empresaId, setEmpresaId] = useState(inicialEmpresa);
  const [errores, setErrores] = useState<Record<string, string>>({});

  return (
    <Form
      onSubmit={() => {
        const e: Record<string, string> = {};
        if (!titulo.trim()) e.titulo = "Escribe qué hay que hacer, empezando con un verbo.";
        if (!vencimiento) e.vencimiento = "Elige una fecha.";
        if (!empresaId) e.empresa = "Elige la empresa.";
        setErrores(e);
        if (Object.keys(e).length) return;
        crearTarea({ titulo, tipo, vencimiento, hora, prioridad, oportunidadId: oportunidadId || null, empresaId });
        toast({ title: "Tarea creada", description: titulo.trim(), tone: "success" });
        alGuardar();
      }}
    >
      <Input
        label="Qué hay que hacer"
        placeholder="Enviar propuesta a Nova Logística"
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        error={errores.titulo}
      />
      <Select label="Tipo" options={opciones(config.tiposTarea)} value={tipo} onChange={(e) => setTipo(e.target.value as TipoTarea)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Vence"
          type="date"
          value={vencimiento}
          onChange={(e) => setVencimiento(e.target.value)}
          error={errores.vencimiento}
        />
        <Input label="Hora" type="time" hint="Opcional" value={hora} onChange={(e) => setHora(e.target.value)} />
      </div>
      <Select
        label="Prioridad"
        options={opciones(PRIORIDADES)}
        value={prioridad}
        onChange={(e) => setPrioridad(e.target.value as Prioridad)}
      />
      <Select
        label="Oportunidad"
        placeholder="Sin oportunidad"
        options={oportunidades}
        value={oportunidadId}
        onChange={(e) => {
          setOportunidadId(e.target.value);
          const emp = oportunidades.find((o) => o.value === e.target.value)?.empresaId;
          if (emp) setEmpresaId(emp);
        }}
      />
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={empresas}
        value={empresaId}
        onChange={(e) => {
          setEmpresaId(e.target.value);
          setOportunidadId("");
        }}
        error={errores.empresa}
      />
    </Form>
  );
}

function FormActividad({
  panel,
  alGuardar,
}: {
  panel: Extract<Panel, { tipo: "actividad" }>;
  alGuardar: () => void;
}) {
  const { datos, registrarActividad } = useCRM();
  const { toast } = useToast();
  const { empresas, oportunidades } = useOpcionesRegistro();
  const inicialEmpresa =
    panel.empresaId ?? oportunidades.find((o) => o.value === panel.oportunidadId)?.empresaId ?? "";
  const [tipo, setTipo] = useState<TipoActividad>("llamada");
  const [fecha, setFecha] = useState(HOY);
  const [resumen, setResumen] = useState("");
  const [oportunidadId, setOportunidadId] = useState(panel.oportunidadId ?? "");
  const [empresaId, setEmpresaId] = useState(inicialEmpresa);
  const [errores, setErrores] = useState<Record<string, string>>({});

  return (
    <Form
      onSubmit={() => {
        const e: Record<string, string> = {};
        if (!resumen.trim()) e.resumen = "Escribe qué pasó.";
        if (!empresaId) e.empresa = "Elige la empresa.";
        if (fecha > HOY) e.fecha = "La actividad ya debió ocurrir.";
        setErrores(e);
        if (Object.keys(e).length) return;
        const opp = datos.oportunidades.find((o) => o.id === oportunidadId);
        const contactoId = opp?.contactoId ?? datos.contactos.find((c) => c.empresaId === empresaId)?.id ?? "";
        registrarActividad({ tipo, fecha, resumen, oportunidadId, empresaId, contactoId });
        toast({ title: "Actividad registrada", description: resumen.trim(), tone: "success" });
        alGuardar();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Tipo"
          options={opciones(config.tiposActividad)}
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoActividad)}
        />
        <Input label="Fecha" type="date" max={HOY} value={fecha} onChange={(e) => setFecha(e.target.value)} error={errores.fecha} />
      </div>
      <Textarea
        label="Qué pasó"
        placeholder="Pidió la propuesta con dos opciones de alcance."
        value={resumen}
        onChange={(e) => setResumen(e.target.value)}
        error={errores.resumen}
      />
      <Select
        label="Oportunidad"
        placeholder="Sin oportunidad"
        options={oportunidades}
        value={oportunidadId}
        onChange={(e) => {
          setOportunidadId(e.target.value);
          const emp = oportunidades.find((o) => o.value === e.target.value)?.empresaId;
          if (emp) setEmpresaId(emp);
        }}
      />
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={empresas}
        value={empresaId}
        onChange={(e) => {
          setEmpresaId(e.target.value);
          setOportunidadId("");
        }}
        error={errores.empresa}
      />
    </Form>
  );
}

function FormContacto({
  panel,
  alGuardar,
}: {
  panel: Extract<Panel, { tipo: "contacto" }>;
  alGuardar: () => void;
}) {
  const { crearContacto } = useCRM();
  const { toast } = useToast();
  const { nombreEmpresa } = useOpcionesRegistro();
  const empresa = nombreEmpresa.get(panel.empresaId) ?? "";
  const [nombre, setNombre] = useState("");
  const [puesto, setPuesto] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});

  return (
    <Form
      onSubmit={() => {
        const e: Record<string, string> = {};
        if (!nombre.trim()) e.nombre = "Escribe el nombre del contacto.";
        if (correo && !/^\S+@\S+\.\S+$/.test(correo)) e.correo = "Revisa el correo: falta @ o el dominio.";
        setErrores(e);
        if (Object.keys(e).length) return;
        crearContacto({ empresaId: panel.empresaId, nombre, puesto, correo, telefono });
        toast({ title: "Contacto agregado", description: `${nombre.trim()} · ${empresa} pasa a Con contacto`, tone: "success" });
        alGuardar();
      }}
    >
      <Input label="Empresa" value={empresa} readOnly />
      <Input label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} />
      <Input label="Puesto" placeholder="Head of Product" value={puesto} onChange={(e) => setPuesto(e.target.value)} />
      <Input label="Correo" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} error={errores.correo} />
      <Input label="Teléfono" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
    </Form>
  );
}
