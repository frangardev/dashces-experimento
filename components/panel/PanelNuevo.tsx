"use client";

import { createContext, useCallback, useContext, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Button, Drawer, Input, SegmentedControl, Select, Textarea, useToast } from "@dashces/ui";
import { config, empresas as empresasSemilla } from "@/lib/datos";
import { PAISES, TAMANOS, dominio, esSitioValido, normalizar, valoresDe } from "@/lib/empresas";
import { diaCorto, sumarDias } from "@/lib/fechas";
import { useCrm } from "@/lib/store";
import type {
  EtapaAbierta,
  Fuente,
  Prioridad,
  Servicio,
  TipoActividad,
  TipoTarea,
} from "@/lib/tipos";

export type Formulario = "empresa" | "oportunidad" | "tarea" | "actividad" | "contacto";

export interface ValoresIniciales {
  empresaId?: string;
  oportunidadId?: string;
  titulo?: string;
  tipoTarea?: TipoTarea;
}

interface ValorPanel {
  abrir: (formulario: Formulario, valores?: ValoresIniciales) => void;
}

const PanelContext = createContext<ValorPanel | null>(null);

export function usePanelNuevo(): ValorPanel {
  const valor = useContext(PanelContext);
  if (!valor) throw new Error("usePanelNuevo debe usarse dentro de PanelNuevoProvider");
  return valor;
}

const RESPONSABLE = empresasSemilla[0]?.responsable ?? "Fran";

const TITULOS: Record<Formulario, { titulo: string; enviar: string; descripcion: string }> = {
  empresa: { titulo: "Nueva empresa", enviar: "Crear empresa", descripcion: "Entra como Identificada, sin contacto." },
  oportunidad: {
    titulo: "Nueva oportunidad",
    enviar: "Crear oportunidad",
    descripcion: "Toda oportunidad abierta necesita un próximo paso.",
  },
  tarea: { titulo: "Nueva tarea", enviar: "Crear tarea", descripcion: "Empieza el título con un verbo." },
  actividad: {
    titulo: "Registrar actividad",
    enviar: "Registrar actividad",
    descripcion: "Lo que ya pasó: una llamada, un correo, una reunión.",
  },
  contacto: { titulo: "Agregar contacto", enviar: "Agregar contacto", descripcion: "La empresa pasará a Con contacto." },
};

const OPCIONES_NUEVO: { value: Exclude<Formulario, "contacto">; label: string }[] = [
  { value: "empresa", label: "Empresa" },
  { value: "oportunidad", label: "Oportunidad" },
  { value: "tarea", label: "Tarea" },
  { value: "actividad", label: "Actividad" },
];

const ID_FORM = "form-panel-nuevo";

export function PanelNuevoProvider({ children }: { children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const [formulario, setFormulario] = useState<Formulario>("tarea");
  const [valores, setValores] = useState<ValoresIniciales>({});
  const [apertura, setApertura] = useState(0);

  const abrir = useCallback((f: Formulario, v: ValoresIniciales = {}) => {
    setFormulario(f);
    setValores(v);
    setApertura((n) => n + 1);
    setAbierto(true);
  }, []);

  const valor = useMemo(() => ({ abrir }), [abrir]);
  const textos = TITULOS[formulario];
  const cerrar = () => setAbierto(false);

  return (
    <PanelContext.Provider value={valor}>
      {children}
      <Drawer
        open={abierto}
        onOpenChange={setAbierto}
        title={textos.titulo}
        description={textos.descripcion}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={cerrar}>
              Cancelar
            </Button>
            <Button type="submit" form={ID_FORM}>
              {textos.enviar}
            </Button>
          </div>
        }
      >
        {formulario !== "contacto" && (
          <SegmentedControl
            aria-label="Qué quieres crear"
            className="mb-4"
            options={OPCIONES_NUEVO}
            value={formulario}
            onValueChange={(f) => setFormulario(f)}
          />
        )}
        <div key={`${apertura}-${formulario}`}>
          {formulario === "empresa" && <FormEmpresa alTerminar={cerrar} />}
          {formulario === "oportunidad" && <FormOportunidad valores={valores} alTerminar={cerrar} />}
          {formulario === "tarea" && <FormTarea valores={valores} alTerminar={cerrar} />}
          {formulario === "actividad" && <FormActividad valores={valores} alTerminar={cerrar} />}
          {formulario === "contacto" && <FormContacto valores={valores} alTerminar={cerrar} />}
        </div>
      </Drawer>
    </PanelContext.Provider>
  );
}

// ——— Utilidades de formulario ———

const opciones = <T extends string>(valores: readonly T[], etiqueta: (v: T) => string = (v) => v) =>
  valores.map((v) => ({ value: v, label: etiqueta(v) }));

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

type Errores = Record<string, string | undefined>;

function FormBase({ onSubmit, children }: { onSubmit: () => void; children: ReactNode }) {
  return (
    <form
      id={ID_FORM}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {children}
    </form>
  );
}

function useOpcionesEmpresa(incluirIdentificadas = true) {
  const { datos } = useCrm();
  return useMemo(
    () =>
      datos.empresas
        .filter((e) => e.estado !== "Descartada" && (incluirIdentificadas || e.estado !== "Identificada"))
        .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
        .map((e) => ({ value: e.id, label: e.nombre })),
    [datos.empresas, incluirIdentificadas],
  );
}

// ——— Nueva empresa ———

function FormEmpresa({ alTerminar }: { alTerminar: () => void }) {
  const { crearEmpresa, datos } = useCrm();
  const { toast } = useToast();
  const [v, setV] = useState({
    nombre: "",
    sitioWeb: "",
    industria: "",
    tamano: "",
    pais: "MX",
    fuente: "Contacto directo" as Fuente,
    porQueEncaja: "",
    senalDeCompra: "",
  });
  const [errores, setErrores] = useState<Errores>({});

  const industrias = useMemo(() => valoresDe(datos.empresas, "industria"), [datos.empresas]);
  const duplicada = useMemo(() => {
    const nombre = normalizar(v.nombre.trim());
    const sitio = normalizar(dominio(v.sitioWeb));
    if (!nombre && !sitio) return undefined;
    return datos.empresas.find(
      (e) => (nombre && normalizar(e.nombre) === nombre) || (sitio && normalizar(dominio(e.sitioWeb)) === sitio),
    );
  }, [datos.empresas, v.nombre, v.sitioWeb]);

  const enviar = () => {
    const e: Errores = {};
    if (!v.nombre.trim()) e.nombre = "Escribe el nombre de la empresa";
    if (!v.sitioWeb.trim()) e.sitioWeb = "Escribe el sitio web, por ejemplo novalogistica.mx";
    else if (!esSitioValido(v.sitioWeb)) e.sitioWeb = "Revisa el sitio web: debe verse como novalogistica.mx";
    setErrores(e);
    if (Object.keys(e).length) return;
    const empresa = crearEmpresa({
      ...v,
      nombre: v.nombre.trim(),
      sitioWeb: dominio(v.sitioWeb),
      industria: v.industria.trim(),
      porQueEncaja: v.porQueEncaja.trim(),
      senalDeCompra: v.senalDeCompra.trim() || null,
      responsable: RESPONSABLE,
    });
    toast({ title: "Empresa creada", description: `${empresa.nombre} · Sin contacto`, tone: "success" });
    alTerminar();
  };

  return (
    <FormBase onSubmit={enviar}>
      <Input
        label="Nombre"
        placeholder="Nova Logística"
        value={v.nombre}
        error={errores.nombre}
        onChange={(e) => setV({ ...v, nombre: e.target.value })}
        autoFocus
      />
      <Input
        label="Sitio web"
        inputMode="url"
        placeholder="novalogistica.mx"
        value={v.sitioWeb}
        error={errores.sitioWeb}
        hint={duplicada ? `Ya existe una empresa parecida: ${duplicada.nombre} (${duplicada.sitioWeb})` : undefined}
        onChange={(e) => setV({ ...v, sitioWeb: e.target.value })}
      />
      <fieldset className="flex flex-col gap-4 border-t border-border pt-4">
        <legend className="pb-2 text-label-strong text-text">Opcional</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Industria"
            placeholder="Logística"
            list="industrias-conocidas"
            value={v.industria}
            onChange={(e) => setV({ ...v, industria: e.target.value })}
          />
          <datalist id="industrias-conocidas">
            {industrias.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
          <Select
            label="Tamaño"
            placeholder="Sin dato"
            options={TAMANOS.map((t) => ({ value: t, label: `${t} personas` }))}
            value={v.tamano}
            onChange={(e) => setV({ ...v, tamano: e.target.value })}
          />
          <Select
            label="País"
            options={Object.entries(PAISES).map(([value, label]) => ({ value, label }))}
            value={v.pais}
            onChange={(e) => setV({ ...v, pais: e.target.value })}
          />
          <Select
            label="Fuente"
            options={opciones(config.fuentes)}
            value={v.fuente}
            onChange={(e) => setV({ ...v, fuente: e.target.value as Fuente })}
          />
        </div>
        <Textarea
          label="Por qué encaja"
          hint="Qué problema de diseño o producto podrían resolver con ustedes"
          rows={2}
          value={v.porQueEncaja}
          onChange={(e) => setV({ ...v, porQueEncaja: e.target.value })}
        />
        <Input
          label="Señal de compra"
          placeholder="Levantó ronda, busca diseñador…"
          value={v.senalDeCompra}
          onChange={(e) => setV({ ...v, senalDeCompra: e.target.value })}
        />
      </fieldset>
    </FormBase>
  );
}

// ——— Nuevo contacto ———

function FormContacto({ valores, alTerminar }: { valores: ValoresIniciales; alTerminar: () => void }) {
  const { crearContacto, datos } = useCrm();
  const { toast } = useToast();
  const opcionesEmpresa = useOpcionesEmpresa();
  const [v, setV] = useState({
    empresaId: valores.empresaId ?? "",
    nombre: "",
    puesto: "",
    correo: "",
    telefono: "",
    linkedin: "",
    notas: "",
  });
  const [errores, setErrores] = useState<Errores>({});

  const enviar = () => {
    const e: Errores = {};
    if (!v.empresaId) e.empresaId = "Elige la empresa";
    if (!v.nombre.trim()) e.nombre = "Escribe el nombre del contacto";
    if (!v.correo.trim() && !v.telefono.trim() && !v.linkedin.trim())
      e.correo = "Agrega al menos un medio: correo, teléfono o LinkedIn";
    setErrores(e);
    if (Object.keys(e).length) return;
    const { contacto, tareasCerradas } = crearContacto({ ...v, nombre: v.nombre.trim() });
    const empresa = datos.empresas.find((x) => x.id === v.empresaId);
    toast({
      title: "Contacto agregado",
      description: `${contacto.nombre} · ${empresa?.nombre ?? ""}${
        tareasCerradas ? ` · se cerró la tarea de buscar contacto` : ""
      }`,
      tone: "success",
    });
    alTerminar();
  };

  return (
    <FormBase onSubmit={enviar}>
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresa}
        value={v.empresaId}
        error={errores.empresaId}
        onChange={(e) => setV({ ...v, empresaId: e.target.value })}
      />
      <Input
        label="Nombre"
        placeholder="Andrea Ruiz"
        value={v.nombre}
        error={errores.nombre}
        onChange={(e) => setV({ ...v, nombre: e.target.value })}
        autoFocus
      />
      <Input label="Puesto" placeholder="Head of Product" value={v.puesto} onChange={(e) => setV({ ...v, puesto: e.target.value })} />
      <Input
        label="Correo"
        type="email"
        value={v.correo}
        error={errores.correo}
        onChange={(e) => setV({ ...v, correo: e.target.value })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Teléfono" type="tel" value={v.telefono} onChange={(e) => setV({ ...v, telefono: e.target.value })} />
        <Input label="LinkedIn" value={v.linkedin} placeholder="linkedin.com/in/…" onChange={(e) => setV({ ...v, linkedin: e.target.value })} />
      </div>
    </FormBase>
  );
}

// ——— Nueva tarea ———

function FormTarea({ valores, alTerminar }: { valores: ValoresIniciales; alTerminar: () => void }) {
  const { crearTarea, datos, hoy } = useCrm();
  const { toast } = useToast();
  const opcionesEmpresa = useOpcionesEmpresa();
  const oportunidadInicial = datos.oportunidades.find((o) => o.id === valores.oportunidadId);
  const [v, setV] = useState({
    titulo: valores.titulo ?? "",
    tipo: valores.tipoTarea ?? ("seguimiento" as TipoTarea),
    empresaId: valores.empresaId ?? oportunidadInicial?.empresaId ?? "",
    oportunidadId: valores.oportunidadId ?? "",
    vencimiento: sumarDias(hoy, 1),
    hora: "",
    prioridad: "Media" as Prioridad,
  });
  const [errores, setErrores] = useState<Errores>({});

  const opcionesOportunidad = datos.oportunidades
    .filter((o) => o.estado === "Abierta" && o.empresaId === v.empresaId)
    .map((o) => ({ value: o.id, label: `${o.nombre} · ${o.etapa}` }));

  const enviar = () => {
    const e: Errores = {};
    if (!v.titulo.trim()) e.titulo = "Escribe qué hay que hacer, empezando con un verbo";
    if (!v.empresaId) e.empresaId = "Elige la empresa";
    if (!v.vencimiento) e.vencimiento = "Elige la fecha";
    setErrores(e);
    if (Object.keys(e).length) return;
    const tarea = crearTarea({
      titulo: v.titulo.trim(),
      tipo: v.tipo,
      empresaId: v.empresaId,
      oportunidadId: v.oportunidadId || null,
      vencimiento: v.vencimiento,
      hora: v.hora || null,
      prioridad: v.prioridad,
    });
    toast({
      title: "Tarea creada",
      description: `${tarea.titulo} · ${tarea.vencimiento === hoy ? "Hoy" : diaCorto(tarea.vencimiento)}`,
      tone: "success",
    });
    alTerminar();
  };

  return (
    <FormBase onSubmit={enviar}>
      <Input
        label="Qué hay que hacer"
        placeholder="Enviar propuesta a Nova Logística"
        value={v.titulo}
        error={errores.titulo}
        onChange={(e) => setV({ ...v, titulo: e.target.value })}
        autoFocus
      />
      <Select
        label="Tipo"
        options={opciones(config.tiposTarea, capital)}
        value={v.tipo}
        onChange={(e) => setV({ ...v, tipo: e.target.value as TipoTarea })}
      />
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresa}
        value={v.empresaId}
        error={errores.empresaId}
        onChange={(e) => setV({ ...v, empresaId: e.target.value, oportunidadId: "" })}
      />
      <Select
        label="Oportunidad"
        placeholder={opcionesOportunidad.length ? "Sin oportunidad" : "La empresa no tiene oportunidades abiertas"}
        options={opcionesOportunidad}
        value={v.oportunidadId}
        disabled={!opcionesOportunidad.length}
        onChange={(e) => setV({ ...v, oportunidadId: e.target.value })}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Vence"
          type="date"
          min={hoy}
          value={v.vencimiento}
          error={errores.vencimiento}
          onChange={(e) => setV({ ...v, vencimiento: e.target.value })}
        />
        <Input label="Hora" hint="Opcional" type="time" value={v.hora} onChange={(e) => setV({ ...v, hora: e.target.value })} />
      </div>
      <Select
        label="Prioridad"
        options={opciones(["Alta", "Media", "Baja"] as Prioridad[])}
        value={v.prioridad}
        onChange={(e) => setV({ ...v, prioridad: e.target.value as Prioridad })}
      />
    </FormBase>
  );
}

// ——— Registrar actividad ———

function FormActividad({ valores, alTerminar }: { valores: ValoresIniciales; alTerminar: () => void }) {
  const { registrarActividad, datos, hoy } = useCrm();
  const { toast } = useToast();
  const opcionesEmpresa = useOpcionesEmpresa(false);
  const oportunidadInicial = datos.oportunidades.find((o) => o.id === valores.oportunidadId);
  const [v, setV] = useState({
    tipo: "llamada" as TipoActividad,
    fecha: hoy,
    empresaId: valores.empresaId ?? oportunidadInicial?.empresaId ?? "",
    oportunidadId: valores.oportunidadId ?? "",
    contactoId: oportunidadInicial?.contactoId ?? "",
    resumen: "",
  });
  const [errores, setErrores] = useState<Errores>({});

  const opcionesOportunidad = datos.oportunidades
    .filter((o) => o.empresaId === v.empresaId)
    .map((o) => ({ value: o.id, label: `${o.nombre} · ${o.etapa}` }));
  const opcionesContacto = datos.contactos
    .filter((c) => c.empresaId === v.empresaId)
    .map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre }));

  const enviar = () => {
    const e: Errores = {};
    if (!v.empresaId) e.empresaId = "Elige la empresa";
    if (!v.oportunidadId) e.oportunidadId = "Elige la oportunidad";
    if (!v.resumen.trim()) e.resumen = "Resume qué pasó";
    if (v.fecha > hoy) e.fecha = "La actividad ya debe haber pasado";
    setErrores(e);
    if (Object.keys(e).length) return;
    registrarActividad({ ...v, resumen: v.resumen.trim() });
    toast({ title: "Actividad registrada", description: v.resumen.trim(), tone: "success" });
    alTerminar();
  };

  return (
    <FormBase onSubmit={enviar}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Tipo"
          options={opciones(config.tiposActividad, capital)}
          value={v.tipo}
          onChange={(e) => setV({ ...v, tipo: e.target.value as TipoActividad })}
        />
        <Input
          label="Fecha"
          type="date"
          max={hoy}
          value={v.fecha}
          error={errores.fecha}
          onChange={(e) => setV({ ...v, fecha: e.target.value })}
        />
      </div>
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresa}
        value={v.empresaId}
        error={errores.empresaId}
        onChange={(e) => setV({ ...v, empresaId: e.target.value, oportunidadId: "", contactoId: "" })}
      />
      <Select
        label="Oportunidad"
        placeholder="Elige una oportunidad"
        options={opcionesOportunidad}
        value={v.oportunidadId}
        error={errores.oportunidadId}
        onChange={(e) => {
          const o = datos.oportunidades.find((x) => x.id === e.target.value);
          setV({ ...v, oportunidadId: e.target.value, contactoId: o?.contactoId ?? v.contactoId });
        }}
      />
      <Select
        label="Contacto"
        placeholder="Sin contacto"
        options={opcionesContacto}
        value={v.contactoId}
        onChange={(e) => setV({ ...v, contactoId: e.target.value })}
      />
      <Textarea
        label="Resumen"
        hint="Qué se habló y qué se acordó"
        value={v.resumen}
        error={errores.resumen}
        onChange={(e) => setV({ ...v, resumen: e.target.value })}
      />
    </FormBase>
  );
}

// ——— Nueva oportunidad ———

const NUEVO_CONTACTO = "__nuevo";

function FormOportunidad({ valores, alTerminar }: { valores: ValoresIniciales; alTerminar: () => void }) {
  const { crearOportunidad, crearTarea, crearEmpresa, crearContacto, datos, hoy } = useCrm();
  const { toast } = useToast();
  const opcionesEmpresa = useOpcionesEmpresa();
  const empresaInicial = datos.empresas.find((e) => e.id === valores.empresaId);
  const [v, setV] = useState({
    modoEmpresa: "existente" as "existente" | "nueva",
    empresaId: valores.empresaId ?? "",
    empresaNombre: "",
    empresaSitio: "",
    contactoId: datos.contactos.find((c) => valores.empresaId && c.empresaId === valores.empresaId)?.id ?? "",
    contactoNombre: "",
    contactoPuesto: "",
    contactoCorreo: "",
    servicio: config.servicios[0] as Servicio,
    valor: "",
    etapa: "Por contactar" as EtapaAbierta,
    fuente: empresaInicial?.fuente ?? ("Contacto directo" as Fuente),
    fechaCierreEstimada: "",
    pasoTitulo: "",
    pasoFecha: sumarDias(hoy, 1),
  });
  const [errores, setErrores] = useState<Errores>({});

  const esNueva = v.modoEmpresa === "nueva";
  const empresa = esNueva ? undefined : datos.empresas.find((e) => e.id === v.empresaId);
  const contactosEmpresa = esNueva ? [] : datos.contactos.filter((c) => c.empresaId === v.empresaId);
  // Contacto nuevo: siempre con empresa nueva; con empresa existente si no tiene contactos o se elige "Nuevo contacto".
  const contactoNuevo = esNueva || (!!empresa && (!contactosEmpresa.length || v.contactoId === NUEVO_CONTACTO));
  const nombreEmpresa = esNueva ? v.empresaNombre.trim() : empresa?.nombre ?? "";
  const pasoSugerido = nombreEmpresa ? `Enviar primer mensaje a ${nombreEmpresa}` : "";

  const enviar = () => {
    const e: Errores = {};
    const valor = Number(v.valor.replace(/[^\d.]/g, ""));
    if (esNueva) {
      if (!v.empresaNombre.trim()) e.empresaNombre = "Escribe el nombre de la empresa";
      if (!v.empresaSitio.trim()) e.empresaSitio = "Escribe el sitio web, por ejemplo novalogistica.mx";
      else if (!esSitioValido(v.empresaSitio)) e.empresaSitio = "Revisa el sitio web: debe verse como novalogistica.mx";
    } else if (!v.empresaId) e.empresaId = "Elige la empresa";
    if (contactoNuevo) {
      if (!v.contactoNombre.trim()) e.contactoNombre = "Escribe el nombre del contacto";
    } else if (empresa && !v.contactoId) e.contactoId = "Elige el contacto";
    if (!valor || valor <= 0) e.valor = "Escribe el monto estimado en pesos";
    if (!v.pasoFecha) e.pasoFecha = "Elige cuándo será el próximo paso";
    else if (v.pasoFecha < hoy) e.pasoFecha = "El próximo paso no puede ser antes de hoy";
    setErrores(e);
    if (Object.keys(e).length) return;

    const empresaId = esNueva
      ? crearEmpresa({
          nombre: nombreEmpresa,
          sitioWeb: dominio(v.empresaSitio),
          industria: "",
          tamano: "",
          pais: "MX",
          fuente: v.fuente,
          porQueEncaja: "",
          senalDeCompra: null,
          responsable: RESPONSABLE,
        }).id
      : v.empresaId;
    const contactoId = contactoNuevo
      ? crearContacto({
          empresaId,
          nombre: v.contactoNombre.trim(),
          puesto: v.contactoPuesto.trim(),
          correo: v.contactoCorreo.trim(),
          telefono: "",
          linkedin: "",
          notas: "",
        }).contacto.id
      : v.contactoId;

    const oportunidad = crearOportunidad({
      empresaId,
      contactoId,
      nombre: `${v.servicio} · ${nombreEmpresa}`,
      servicio: v.servicio,
      valor,
      etapa: v.etapa,
      fuente: v.fuente,
      fechaCierreEstimada: v.fechaCierreEstimada || null,
      responsable: RESPONSABLE,
    });
    crearTarea({
      titulo: v.pasoTitulo.trim() || pasoSugerido,
      tipo: "seguimiento",
      empresaId,
      oportunidadId: oportunidad.id,
      vencimiento: v.pasoFecha,
      hora: null,
      prioridad: "Media",
    });
    toast({ title: "Oportunidad creada", description: `${oportunidad.nombre} · ${v.etapa} · con próximo paso`, tone: "success" });
    alTerminar();
  };

  return (
    <FormBase onSubmit={enviar}>
      <SegmentedControl
        aria-label="Empresa"
        options={[
          { value: "existente", label: "Empresa existente" },
          { value: "nueva", label: "Empresa nueva" },
        ]}
        value={v.modoEmpresa}
        onValueChange={(modoEmpresa) => setV({ ...v, modoEmpresa, contactoId: modoEmpresa === "nueva" ? "" : v.contactoId })}
      />
      {esNueva ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nombre de la empresa"
            placeholder="Nova Logística"
            value={v.empresaNombre}
            error={errores.empresaNombre}
            onChange={(e) => setV({ ...v, empresaNombre: e.target.value })}
            autoFocus
          />
          <Input
            label="Sitio web"
            inputMode="url"
            placeholder="novalogistica.mx"
            value={v.empresaSitio}
            error={errores.empresaSitio}
            onChange={(e) => setV({ ...v, empresaSitio: e.target.value })}
          />
        </div>
      ) : (
        <Select
          label="Empresa"
          placeholder="Elige una empresa"
          options={opcionesEmpresa}
          value={v.empresaId}
          error={errores.empresaId}
          onChange={(e) => {
            const elegida = datos.empresas.find((x) => x.id === e.target.value);
            const primero = datos.contactos.find((c) => c.empresaId === e.target.value);
            setV({ ...v, empresaId: e.target.value, contactoId: primero?.id ?? "", fuente: elegida?.fuente ?? v.fuente });
          }}
        />
      )}
      {!esNueva && contactosEmpresa.length > 0 && (
        <Select
          label="Contacto"
          placeholder="Elige un contacto"
          options={[
            ...contactosEmpresa.map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre })),
            { value: NUEVO_CONTACTO, label: "+ Nuevo contacto" },
          ]}
          value={v.contactoId}
          error={errores.contactoId}
          onChange={(e) => setV({ ...v, contactoId: e.target.value })}
        />
      )}
      {!esNueva && !empresa && (
        <Select label="Contacto" placeholder="Primero elige la empresa" options={[]} value="" disabled />
      )}
      {contactoNuevo && (
        <fieldset className="flex flex-col gap-4 rounded-card bg-surface-sunken p-3">
          <legend className="sr-only">Nuevo contacto</legend>
          {!esNueva && !contactosEmpresa.length && (
            <p className="text-label text-text-muted">{nombreEmpresa} no tiene contactos. Agrega a quién le escribirás.</p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Nombre del contacto"
              placeholder="Andrea Ruiz"
              value={v.contactoNombre}
              error={errores.contactoNombre}
              onChange={(e) => setV({ ...v, contactoNombre: e.target.value })}
            />
            <Input
              label="Puesto"
              hint="Opcional"
              placeholder="Head of Product"
              value={v.contactoPuesto}
              onChange={(e) => setV({ ...v, contactoPuesto: e.target.value })}
            />
          </div>
          <Input
            label="Correo"
            hint="Opcional"
            type="email"
            value={v.contactoCorreo}
            onChange={(e) => setV({ ...v, contactoCorreo: e.target.value })}
          />
        </fieldset>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Servicio"
          options={opciones(config.servicios)}
          value={v.servicio}
          onChange={(e) => setV({ ...v, servicio: e.target.value as Servicio })}
        />
        <Input
          label="Valor estimado"
          hint="En pesos, sin IVA"
          inputMode="numeric"
          placeholder="120000"
          value={v.valor}
          error={errores.valor}
          onChange={(e) => setV({ ...v, valor: e.target.value })}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Etapa"
          options={opciones(config.etapas, (et) => `${et} · ${config.probabilidadPorEtapa[et]}%`)}
          value={v.etapa}
          onChange={(e) => setV({ ...v, etapa: e.target.value as EtapaAbierta })}
        />
        <Select
          label="Fuente"
          options={opciones(config.fuentes)}
          value={v.fuente}
          onChange={(e) => setV({ ...v, fuente: e.target.value as Fuente })}
        />
      </div>
      <Input
        label="Cierre estimado"
        hint="Opcional"
        type="date"
        min={hoy}
        value={v.fechaCierreEstimada}
        onChange={(e) => setV({ ...v, fechaCierreEstimada: e.target.value })}
      />
      <fieldset className="flex flex-col gap-4 border-t border-border pt-4">
        <legend className="pb-2 text-label-strong text-text">Próximo paso</legend>
        <Input
          label="Qué sigue"
          placeholder={pasoSugerido || "Enviar primer mensaje"}
          hint={pasoSugerido ? `Si lo dejas vacío: "${pasoSugerido}"` : undefined}
          value={v.pasoTitulo}
          onChange={(e) => setV({ ...v, pasoTitulo: e.target.value })}
        />
        <Input
          label="Cuándo"
          type="date"
          min={hoy}
          value={v.pasoFecha}
          error={errores.pasoFecha}
          onChange={(e) => setV({ ...v, pasoFecha: e.target.value })}
        />
      </fieldset>
    </FormBase>
  );
}
