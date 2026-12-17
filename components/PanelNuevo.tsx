"use client";

import { createContext, useCallback, useContext, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Button, Drawer, Input, SegmentedControl, Select, Textarea, useToast } from "@dashces/ui";
import { HOY, config } from "@/lib/datos";
import { useCrm, useDatosCrm, type DatosCrm } from "@/lib/estado";
import {
  contactoPrincipal,
  crearEmpresa,
  crearOportunidad,
  crearTarea,
  pasoSugerido,
  registrarActividad,
} from "@/lib/crm";
import { capitalizar } from "@/lib/formato";
import { sumarDias } from "@/lib/fechas";
import type { EtapaAbierta, Fuente, Prioridad, Servicio, TipoActividad, TipoTarea } from "@/lib/tipos";

export type FormularioNuevo = "empresa" | "oportunidad" | "tarea" | "actividad";

export interface Prellenado {
  empresaId?: string;
  oportunidadId?: string;
  titulo?: string;
  tipoTarea?: TipoTarea;
}

interface PanelNuevoContexto {
  abrir: (formulario?: FormularioNuevo, prellenado?: Prellenado) => void;
}

const Contexto = createContext<PanelNuevoContexto | null>(null);

export function usePanelNuevo(): PanelNuevoContexto {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("usePanelNuevo va dentro de PanelNuevoProvider.");
  return ctx;
}

const TITULOS: Record<FormularioNuevo, string> = {
  empresa: "Nueva empresa",
  oportunidad: "Nueva oportunidad",
  tarea: "Nueva tarea",
  actividad: "Registrar actividad",
};

const OPCIONES_FORMULARIO: { value: FormularioNuevo; label: string }[] = [
  { value: "empresa", label: "Empresa" },
  { value: "oportunidad", label: "Oportunidad" },
  { value: "tarea", label: "Tarea" },
  { value: "actividad", label: "Actividad" },
];

const ID_FORM = "formulario-nuevo";

export const PRIORIDADES: { value: Prioridad; label: string }[] = [
  { value: "Alta", label: "Alta" },
  { value: "Media", label: "Media" },
  { value: "Baja", label: "Baja" },
];
export const TAMANOS = [
  { value: "", label: "Sin definir" },
  ...["1-10", "11-50", "51-200", "201-500", "Más de 500"].map((t) => ({ value: t, label: t })),
];
export const TIPOS_TAREA =config.tiposTarea.map((t) => ({ value: t, label: capitalizar(t) }));
export const TIPOS_ACTIVIDAD = config.tiposActividad.map((t) => ({ value: t, label: capitalizar(t) }));

export function PanelNuevoProvider({ children }: { children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const [formulario, setFormulario] = useState<FormularioNuevo>("tarea");
  const [prellenado, setPrellenado] = useState<Prellenado>({});
  const [apertura, setApertura] = useState(0);

  const abrir = useCallback((f: FormularioNuevo = "empresa", p: Prellenado = {}) => {
    setFormulario(f);
    setPrellenado(p);
    setApertura((n) => n + 1);
    setAbierto(true);
  }, []);

  const valor = useMemo(() => ({ abrir }), [abrir]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      <Drawer
        open={abierto}
        onOpenChange={setAbierto}
        title={TITULOS[formulario]}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form={ID_FORM}>
              {formulario === "actividad" ? "Registrar" : "Guardar"}
            </Button>
          </>
        }
      >
        {abierto && (
          <div className="flex flex-col gap-6">
            <SegmentedControl<FormularioNuevo>
              aria-label="Qué quieres crear"
              options={OPCIONES_FORMULARIO}
              value={formulario}
              onValueChange={setFormulario}
            />
            <ContenidoFormulario
              key={`${apertura}-${formulario}`}
              formulario={formulario}
              prellenado={prellenado}
              onListo={() => setAbierto(false)}
            />
          </div>
        )}
      </Drawer>
    </Contexto.Provider>
  );
}

interface PropsFormulario {
  prellenado: Prellenado;
  onListo: () => void;
}

function ContenidoFormulario({ formulario, ...props }: PropsFormulario & { formulario: FormularioNuevo }) {
  const { estado } = useCrm();
  if (estado.estado !== "listo") {
    return <p className="text-body text-text-muted">Los datos todavía no están disponibles.</p>;
  }
  switch (formulario) {
    case "empresa":
      return <FormEmpresa {...props} />;
    case "oportunidad":
      return <FormOportunidad {...props} />;
    case "tarea":
      return <FormTarea {...props} />;
    case "actividad":
      return <FormActividad {...props} />;
  }
}

// ---------- utilidades de formulario ----------

function opcionesEmpresas(datos: DatosCrm) {
  return datos.empresas
    .filter((e) => e.estado !== "Descartada")
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
    .map((e) => ({ value: e.id, label: e.nombre }));
}

function opcionesOportunidades(datos: DatosCrm, empresaId: string) {
  return datos.oportunidades
    .filter((o) => o.empresaId === empresaId && o.estado === "Abierta")
    .map((o) => ({ value: o.id, label: `${o.nombre} · ${o.etapa}` }));
}

function opcionesContactos(datos: DatosCrm, empresaId: string) {
  return datos.contactos
    .filter((c) => c.empresaId === empresaId)
    .map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre }));
}

function Formulario({ onSubmit, children }: { onSubmit: () => void; children: ReactNode }) {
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

// ---------- Nueva empresa ----------

function FormEmpresa({ onListo }: PropsFormulario) {
  const { actualizar, restaurar } = useCrm();
  const datos = useDatosCrm();
  const { toast } = useToast();
  const [nombre, setNombre] = useState("");
  const [sitioWeb, setSitioWeb] = useState("");
  const [industria, setIndustria] = useState("");
  const [pais, setPais] = useState("MX");
  const [fuente, setFuente] = useState<Fuente>(config.fuentes[0]);
  const [porQueEncaja, setPorQueEncaja] = useState("");
  const [tamano, setTamano] = useState("");
  const [senalDeCompra, setSenalDeCompra] = useState("");
  const [enviado, setEnviado] = useState(false);

  const nombreError = !nombre.trim()
    ? "Escribe el nombre de la empresa"
    : datos.empresas.some((e) => e.nombre.toLowerCase() === nombre.trim().toLowerCase())
      ? "Ya existe una empresa con ese nombre"
      : undefined;
  const sitioError = !sitioWeb.trim()
    ? "Escribe el sitio web"
    : !/^\S+\.\S+$/.test(sitioWeb.trim())
      ? "Escribe un sitio válido, como novalogistica.mx"
      : undefined;

  const guardar = () => {
    setEnviado(true);
    if (nombreError || sitioError) return;
    const previo = datos;
    actualizar(
      (d) =>
        crearEmpresa(d, {
          nombre: nombre.trim(),
          sitioWeb: sitioWeb.trim(),
          industria: industria.trim(),
          pais: pais.trim(),
          fuente,
          porQueEncaja: porQueEncaja.trim(),
          tamano,
          senalDeCompra: senalDeCompra.trim() || null,
        }).datos,
    );
    toast({
      title: "Empresa creada",
      description: `${nombre.trim()} · Sin contacto`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  return (
    <Formulario onSubmit={guardar}>
      <Input label="Nombre" placeholder="Nova Logística" value={nombre} onChange={(e) => setNombre(e.target.value)} error={enviado ? nombreError : undefined} />
      <Input label="Sitio web" type="url" placeholder="novalogistica.mx" value={sitioWeb} onChange={(e) => setSitioWeb(e.target.value)} error={enviado ? sitioError : undefined} />
      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Industria" hint="Opcional" placeholder="Logística" value={industria} onChange={(e) => setIndustria(e.target.value)} />
        <Input label="País" hint="Opcional" placeholder="MX" value={pais} onChange={(e) => setPais(e.target.value)} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Select label="Tamaño" hint="Opcional · personas" options={TAMANOS} value={tamano} onChange={(e) => setTamano(e.target.value)} />
        <Select
          label="Fuente"
          hint="Opcional"
          options={config.fuentes.map((f) => ({ value: f, label: f }))}
          value={fuente}
          onChange={(e) => setFuente(e.target.value as Fuente)}
        />
      </div>
      <Textarea label="Por qué encaja" hint="Opcional · qué te hace pensar que necesitan tus servicios" value={porQueEncaja} onChange={(e) => setPorQueEncaja(e.target.value)} />
      <Input label="Señal de compra" hint="Opcional · por ejemplo, levantó ronda o está contratando" placeholder="Levantó ronda" value={senalDeCompra} onChange={(e) => setSenalDeCompra(e.target.value)} />
    </Formulario>
  );
}

// ---------- Nueva oportunidad ----------

function FormOportunidad({ prellenado, onListo }: PropsFormulario) {
  const { actualizar, restaurar } = useCrm();
  const datos = useDatosCrm();
  const { toast } = useToast();
  const [empresaId, setEmpresaId] = useState(prellenado.empresaId ?? "");
  const [contactoId, setContactoId] = useState(() =>
    prellenado.empresaId ? (contactoPrincipal(datos, prellenado.empresaId, null)?.id ?? "") : "",
  );
  const [servicio, setServicio] = useState<Servicio>(config.servicios[0]);
  const [valor, setValor] = useState("");
  const [etapa, setEtapa] = useState<EtapaAbierta>("Por contactar");
  const [fuente, setFuente] = useState<Fuente>(config.fuentes[0]);
  const [pasoTitulo, setPasoTitulo] = useState("");
  const [pasoFecha, setPasoFecha] = useState(sumarDias(HOY, 1));
  const [enviado, setEnviado] = useState(false);

  const empresa = datos.empresas.find((e) => e.id === empresaId);
  const contactos = empresaId ? opcionesContactos(datos, empresaId) : [];
  const sugerido = empresa ? pasoSugerido(etapa, empresa.nombre) : null;
  const titulo = pasoTitulo || sugerido?.titulo || "";
  const monto = Number(valor);

  const errores = {
    empresa: empresaId ? undefined : "Elige la empresa",
    contacto: !empresaId || contactoId ? undefined : contactos.length ? "Elige el contacto" : "Esta empresa no tiene contactos; agrega uno primero",
    valor: valor && monto > 0 ? undefined : "Escribe un monto mayor a $0",
    paso: titulo.trim() ? undefined : "Escribe el próximo paso",
    fecha: pasoFecha && pasoFecha >= HOY ? undefined : "Elige una fecha a partir de hoy",
  };

  const cambiarEmpresa = (id: string) => {
    setEmpresaId(id);
    setContactoId(id ? (contactoPrincipal(datos, id, null)?.id ?? "") : "");
  };

  const guardar = () => {
    setEnviado(true);
    if (Object.values(errores).some(Boolean) || !empresa || !sugerido) return;
    const previo = datos;
    actualizar((d) => {
      const creada = crearOportunidad(d, {
        empresaId,
        contactoId,
        nombre: `${servicio} · ${empresa.nombre}`,
        servicio,
        valor: monto,
        etapa,
        fuente,
      });
      return crearTarea(creada.datos, {
        titulo: titulo.trim(),
        tipo: sugerido.tipo,
        vencimiento: pasoFecha,
        hora: null,
        prioridad: "Media",
        empresaId,
        oportunidadId: creada.id,
      });
    });
    toast({
      title: "Oportunidad creada",
      description: `${servicio} · ${empresa.nombre} con su próximo paso`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  const e = (campo: keyof typeof errores) => (enviado ? errores[campo] : undefined);

  return (
    <Formulario onSubmit={guardar}>
      <Select label="Empresa" placeholder="Elige una empresa" options={opcionesEmpresas(datos)} value={empresaId} onChange={(ev) => cambiarEmpresa(ev.target.value)} error={e("empresa")} />
      <Select
        label="Contacto"
        placeholder={contactos.length ? "Elige un contacto" : "Sin contactos"}
        options={contactos}
        value={contactoId}
        onChange={(ev) => setContactoId(ev.target.value)}
        disabled={!empresaId}
        error={e("contacto")}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Select label="Servicio" options={config.servicios.map((s) => ({ value: s, label: s }))} value={servicio} onChange={(ev) => setServicio(ev.target.value as Servicio)} />
        <Input label="Valor" type="number" min={0} inputMode="numeric" placeholder="120000" hint="En MXN, sin IVA" value={valor} onChange={(ev) => setValor(ev.target.value)} error={e("valor")} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Select
          label="Etapa"
          options={config.etapas.map((et) => ({ value: et, label: `${et} · ${config.probabilidadPorEtapa[et]}%` }))}
          value={etapa}
          onChange={(ev) => setEtapa(ev.target.value as EtapaAbierta)}
        />
        <Select label="Fuente" options={config.fuentes.map((f) => ({ value: f, label: f }))} value={fuente} onChange={(ev) => setFuente(ev.target.value as Fuente)} />
      </div>
      <Input
        label="Próximo paso"
        hint="Toda oportunidad abierta necesita una tarea pendiente"
        placeholder="Enviar primer mensaje"
        value={titulo}
        onChange={(ev) => setPasoTitulo(ev.target.value)}
        error={e("paso")}
      />
      <Input label="Fecha del próximo paso" type="date" min={HOY} value={pasoFecha} onChange={(ev) => setPasoFecha(ev.target.value)} error={e("fecha")} />
    </Formulario>
  );
}

// ---------- Nueva tarea ----------

function FormTarea({ prellenado, onListo }: PropsFormulario) {
  const { actualizar, restaurar } = useCrm();
  const datos = useDatosCrm();
  const { toast } = useToast();
  const [titulo, setTitulo] = useState(prellenado.titulo ?? "");
  const [tipo, setTipo] = useState<TipoTarea>(prellenado.tipoTarea ?? "seguimiento");
  const [empresaId, setEmpresaId] = useState(prellenado.empresaId ?? "");
  const [oportunidadId, setOportunidadId] = useState(prellenado.oportunidadId ?? "");
  const [vencimiento, setVencimiento] = useState(HOY);
  const [hora, setHora] = useState("");
  const [prioridad, setPrioridad] = useState<Prioridad>("Media");
  const [enviado, setEnviado] = useState(false);

  const oportunidades = empresaId ? opcionesOportunidades(datos, empresaId) : [];
  const errores = {
    titulo: titulo.trim() ? undefined : "Escribe qué hay que hacer, empezando con un verbo",
    empresa: empresaId ? undefined : "Elige la empresa",
    fecha: vencimiento ? undefined : "Elige la fecha de vencimiento",
  };

  const guardar = () => {
    setEnviado(true);
    if (Object.values(errores).some(Boolean)) return;
    const previo = datos;
    actualizar((d) =>
      crearTarea(d, {
        titulo: titulo.trim(),
        tipo,
        vencimiento,
        hora: hora || null,
        prioridad,
        empresaId,
        oportunidadId: oportunidadId || null,
      }),
    );
    toast({
      title: "Tarea creada",
      description: titulo.trim(),
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  const e = (campo: keyof typeof errores) => (enviado ? errores[campo] : undefined);

  return (
    <Formulario onSubmit={guardar}>
      <Input label="Tarea" placeholder="Enviar propuesta a Nova Logística" value={titulo} onChange={(ev) => setTitulo(ev.target.value)} error={e("titulo")} />
      <Select label="Tipo" options={TIPOS_TAREA} value={tipo} onChange={(ev) => setTipo(ev.target.value as TipoTarea)} />
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresas(datos)}
        value={empresaId}
        onChange={(ev) => {
          setEmpresaId(ev.target.value);
          setOportunidadId("");
        }}
        error={e("empresa")}
      />
      <Select
        label="Oportunidad"
        hint={empresaId && !oportunidades.length ? "Esta empresa no tiene oportunidades abiertas" : undefined}
        options={[{ value: "", label: "Sin oportunidad" }, ...oportunidades]}
        value={oportunidadId}
        onChange={(ev) => setOportunidadId(ev.target.value)}
        disabled={!oportunidades.length}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Input label="Vence" type="date" value={vencimiento} onChange={(ev) => setVencimiento(ev.target.value)} error={e("fecha")} />
        <Input label="Hora" type="time" hint="Opcional" value={hora} onChange={(ev) => setHora(ev.target.value)} />
      </div>
      <Select label="Prioridad" options={PRIORIDADES} value={prioridad} onChange={(ev) => setPrioridad(ev.target.value as Prioridad)} />
    </Formulario>
  );
}

// ---------- Registrar actividad ----------

function FormActividad({ prellenado, onListo }: PropsFormulario) {
  const { actualizar, restaurar } = useCrm();
  const datos = useDatosCrm();
  const { toast } = useToast();
  const [tipo, setTipo] = useState<TipoActividad>("llamada");
  const [fecha, setFecha] = useState(HOY);
  const [empresaId, setEmpresaId] = useState(prellenado.empresaId ?? "");
  const [oportunidadId, setOportunidadId] = useState(prellenado.oportunidadId ?? "");
  const [contactoId, setContactoId] = useState(() =>
    prellenado.empresaId ? (contactoPrincipal(datos, prellenado.empresaId, prellenado.oportunidadId ?? null)?.id ?? "") : "",
  );
  const [resumen, setResumen] = useState("");
  const [enviado, setEnviado] = useState(false);

  const oportunidades = empresaId ? opcionesOportunidades(datos, empresaId) : [];
  const contactos = empresaId ? opcionesContactos(datos, empresaId) : [];
  const errores = {
    empresa: empresaId ? undefined : "Elige la empresa",
    fecha: fecha && fecha <= HOY ? undefined : "La actividad ya debe haber pasado: elige hoy o antes",
    resumen: resumen.trim() ? undefined : "Escribe qué pasó",
  };

  const guardar = () => {
    setEnviado(true);
    if (Object.values(errores).some(Boolean)) return;
    const previo = datos;
    actualizar((d) =>
      registrarActividad(d, {
        tipo,
        fecha,
        resumen: resumen.trim(),
        empresaId,
        oportunidadId: oportunidadId || null,
        contactoId: contactoId || null,
      }),
    );
    toast({
      title: "Actividad registrada",
      description: `${capitalizar(tipo)} · ${datos.empresas.find((x) => x.id === empresaId)?.nombre ?? ""}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  const e = (campo: keyof typeof errores) => (enviado ? errores[campo] : undefined);

  return (
    <Formulario onSubmit={guardar}>
      <div className="grid gap-4 md:grid-cols-2">
        <Select label="Tipo" options={TIPOS_ACTIVIDAD} value={tipo} onChange={(ev) => setTipo(ev.target.value as TipoActividad)} />
        <Input label="Fecha" type="date" max={HOY} value={fecha} onChange={(ev) => setFecha(ev.target.value)} error={e("fecha")} />
      </div>
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresas(datos)}
        value={empresaId}
        onChange={(ev) => {
          setEmpresaId(ev.target.value);
          setOportunidadId("");
          setContactoId(ev.target.value ? (contactoPrincipal(datos, ev.target.value, null)?.id ?? "") : "");
        }}
        error={e("empresa")}
      />
      <Select
        label="Oportunidad"
        options={[{ value: "", label: "Sin oportunidad" }, ...oportunidades]}
        value={oportunidadId}
        onChange={(ev) => setOportunidadId(ev.target.value)}
        disabled={!oportunidades.length}
      />
      <Select
        label="Contacto"
        options={[{ value: "", label: "Sin contacto" }, ...contactos]}
        value={contactoId}
        onChange={(ev) => setContactoId(ev.target.value)}
        disabled={!contactos.length}
      />
      <Textarea label="Qué pasó" hint="Lo que acordaron y siguientes pasos" value={resumen} onChange={(ev) => setResumen(ev.target.value)} error={e("resumen")} />
    </Formulario>
  );
}
