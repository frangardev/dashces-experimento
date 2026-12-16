"use client";

import { useId, useState, type FormEvent } from "react";
import { Button, Checkbox, Input, SegmentedControl, Select, Textarea, useToast } from "@dashces/ui";
import { useCrm, useDatos } from "@/lib/crm";
import { fechaLarga, proximoLunes, sumarDias } from "@/lib/fechas";
import { tituloSugerido, tipoSugeridoPorEtapa } from "@/lib/hoy";
import { PAISES, TAMANOS, limpiarSitio, nombrePais, pareceSitio, valoresDistintos } from "@/lib/empresas";
import type {
  EtapaAbierta,
  Fuente,
  Prioridad,
  Servicio,
  TipoActividad,
  TipoTarea,
} from "@/lib/tipos";
import { CamposRelacion, PRIORIDADES, capitalizar, opciones } from "./campos";

export interface PropsFormulario {
  /** Id del `<form>`, para el botón de enviar que vive en el pie del panel. */
  idFormulario: string;
  onListo: () => void;
}

export interface InicialTarea {
  empresaId?: string;
  oportunidadId?: string | null;
  tipo?: TipoTarea;
  titulo?: string;
}

const claseFormulario = "flex flex-col gap-4";

function nombreEmpresa(empresas: { id: string; nombre: string }[], id: string): string {
  return empresas.find((e) => e.id === id)?.nombre ?? "";
}

// ---------------------------------------------------------------------------
// Nueva tarea

export function FormTarea({ idFormulario, onListo, inicial }: PropsFormulario & { inicial?: InicialTarea }) {
  const { config, hoy, crearTarea } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const [empresaId, setEmpresaId] = useState(inicial?.empresaId ?? "");
  const [oportunidadId, setOportunidadId] = useState(inicial?.oportunidadId ?? "");
  const [tipo, setTipo] = useState<TipoTarea>(inicial?.tipo ?? "seguimiento");
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [tituloEditado, setTituloEditado] = useState(Boolean(inicial?.titulo));
  const [vencimiento, setVencimiento] = useState(hoy);
  const [hora, setHora] = useState("");
  const [prioridad, setPrioridad] = useState<Prioridad>("Media");
  const [errores, setErrores] = useState<{ empresa?: string; titulo?: string; vencimiento?: string }>({});

  if (!datos) return null;
  const empresa = nombreEmpresa(datos.empresas, empresaId);
  const tituloVisible = tituloEditado ? titulo : empresaId ? tituloSugerido(tipo, empresa) : "";

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const nuevosErrores = {
      empresa: empresaId ? undefined : "Elige la empresa de la tarea.",
      titulo: tituloVisible.trim() ? undefined : "Escribe qué hay que hacer, empezando con un verbo.",
      vencimiento: vencimiento ? undefined : "Elige una fecha.",
    };
    setErrores(nuevosErrores);
    if (nuevosErrores.empresa || nuevosErrores.titulo || nuevosErrores.vencimiento) return;
    crearTarea({
      titulo: tituloVisible.trim(),
      tipo,
      vencimiento,
      hora: hora || null,
      prioridad,
      empresaId,
      oportunidadId: oportunidadId || null,
    });
    toast({ title: "Tarea creada", description: tituloVisible.trim(), tone: "success" });
    onListo();
  }

  return (
    <form id={idFormulario} className={claseFormulario} onSubmit={enviar} noValidate>
      <CamposRelacion
        empresaId={empresaId}
        oportunidadId={oportunidadId ?? ""}
        onEmpresa={setEmpresaId}
        onOportunidad={setOportunidadId}
        errorEmpresa={errores.empresa}
      />
      <Select
        label="Tipo"
        options={opciones(config.tiposTarea)}
        value={tipo}
        onChange={(e) => setTipo(e.target.value as TipoTarea)}
      />
      <Input
        label="Título"
        hint="Empieza con un verbo: “Enviar propuesta a Nova Logística”."
        value={tituloVisible}
        error={errores.titulo}
        onChange={(e) => {
          setTituloEditado(true);
          setTitulo(e.target.value);
        }}
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Vence"
          type="date"
          value={vencimiento}
          min={hoy}
          error={errores.vencimiento}
          onChange={(e) => setVencimiento(e.target.value)}
        />
        <Input label="Hora (opcional)" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
      </div>
      <Select
        label="Prioridad"
        options={opciones(PRIORIDADES)}
        value={prioridad}
        onChange={(e) => setPrioridad(e.target.value as Prioridad)}
      />
    </form>
  );
}

// ---------------------------------------------------------------------------
// Registrar actividad

export function FormActividad({
  idFormulario,
  onListo,
  inicial,
}: PropsFormulario & { inicial?: { empresaId?: string; oportunidadId?: string | null } }) {
  const { config, hoy, registrarActividad } = useCrm();
  const { toast } = useToast();
  const [empresaId, setEmpresaId] = useState(inicial?.empresaId ?? "");
  const [oportunidadId, setOportunidadId] = useState(inicial?.oportunidadId ?? "");
  const [tipo, setTipo] = useState<TipoActividad>("llamada");
  const [fecha, setFecha] = useState(hoy);
  const [resumen, setResumen] = useState("");
  const [errores, setErrores] = useState<{ empresa?: string; resumen?: string }>({});

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const nuevosErrores = {
      empresa: empresaId ? undefined : "Elige con qué empresa fue la actividad.",
      resumen: resumen.trim() ? undefined : "Escribe qué pasó en una frase.",
    };
    setErrores(nuevosErrores);
    if (nuevosErrores.empresa || nuevosErrores.resumen) return;
    registrarActividad({ tipo, fecha, resumen: resumen.trim(), empresaId, oportunidadId: oportunidadId || null });
    toast({ title: "Actividad registrada", description: resumen.trim(), tone: "success" });
    onListo();
  }

  return (
    <form id={idFormulario} className={claseFormulario} onSubmit={enviar} noValidate>
      <CamposRelacion
        empresaId={empresaId}
        oportunidadId={oportunidadId ?? ""}
        onEmpresa={setEmpresaId}
        onOportunidad={setOportunidadId}
        errorEmpresa={errores.empresa}
      />
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Tipo"
          options={opciones(config.tiposActividad)}
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoActividad)}
        />
        <Input label="Fecha" type="date" value={fecha} max={hoy} onChange={(e) => setFecha(e.target.value)} />
      </div>
      <Textarea
        label="Qué pasó"
        hint="Lo que acordaron y lo que sigue."
        value={resumen}
        error={errores.resumen}
        onChange={(e) => setResumen(e.target.value)}
      />
    </form>
  );
}

// ---------------------------------------------------------------------------
// Nueva empresa

export function FormEmpresa({ idFormulario, onListo }: PropsFormulario) {
  const { config, crearEmpresa } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const idIndustrias = useId();
  const [nombre, setNombre] = useState("");
  const [sitioWeb, setSitioWeb] = useState("");
  const [industria, setIndustria] = useState("");
  const [tamano, setTamano] = useState("");
  const [pais, setPais] = useState("MX");
  const [fuente, setFuente] = useState<Fuente>("Contacto directo");
  const [porQueEncaja, setPorQueEncaja] = useState("");
  const [senal, setSenal] = useState("");
  const [errores, setErrores] = useState<{ nombre?: string; sitio?: string }>({});

  const empresas = datos?.empresas ?? [];
  const industrias = valoresDistintos(empresas, "industria");
  const paises = [...new Set([...PAISES, ...valoresDistintos(empresas, "pais")])];

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const sitio = limpiarSitio(sitioWeb);
    const repetida = sitio ? empresas.find((e) => limpiarSitio(e.sitioWeb).toLowerCase() === sitio.toLowerCase()) : undefined;
    const nuevosErrores = {
      nombre: nombre.trim() ? undefined : "Escribe el nombre de la empresa.",
      sitio: !sitio
        ? "Escribe el sitio web, por ejemplo empresa.mx."
        : !pareceSitio(sitio)
          ? "Escribe un sitio válido, por ejemplo empresa.mx."
          : repetida
            ? `Ya tienes ${repetida.nombre} con este sitio web.`
            : undefined,
    };
    setErrores(nuevosErrores);
    if (nuevosErrores.nombre || nuevosErrores.sitio) return;
    crearEmpresa({
      nombre: nombre.trim(),
      sitioWeb: sitio,
      industria: industria.trim(),
      tamano,
      pais,
      fuente,
      porQueEncaja: porQueEncaja.trim(),
      senalDeCompra: senal.trim() || null,
    });
    toast({ title: "Empresa agregada", description: `${nombre.trim()} · Sin contacto`, tone: "success" });
    onListo();
  }

  return (
    <form id={idFormulario} className={claseFormulario} onSubmit={enviar} noValidate>
      <Input label="Nombre" value={nombre} error={errores.nombre} autoFocus onChange={(e) => setNombre(e.target.value)} />
      <Input
        label="Sitio web"
        placeholder="empresa.mx"
        type="url"
        inputMode="url"
        value={sitioWeb}
        error={errores.sitio}
        onChange={(e) => setSitioWeb(e.target.value)}
      />
      <fieldset className="flex flex-col gap-4 border-t border-border pt-4">
        <legend className="text-label-strong text-text">Opcional</legend>
        <div className="grid grid-cols-2 gap-4">
          <Input label="Industria" list={idIndustrias} value={industria} onChange={(e) => setIndustria(e.target.value)} />
          <datalist id={idIndustrias}>
            {industrias.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
          <Select
            label="Tamaño"
            placeholder="Sin definir"
            options={TAMANOS.map((t) => ({ value: t, label: `${t} personas` }))}
            value={tamano}
            onChange={(e) => setTamano(e.target.value)}
          />
          <Select
            label="País"
            options={paises.map((p) => ({ value: p, label: nombrePais(p) }))}
            value={pais}
            onChange={(e) => setPais(e.target.value)}
          />
          <Select
            label="Fuente"
            options={opciones(config.fuentes)}
            value={fuente}
            onChange={(e) => setFuente(e.target.value as Fuente)}
          />
        </div>
        <Textarea
          label="Por qué encaja"
          hint="Qué viste que te hace pensar que necesitan tu servicio."
          value={porQueEncaja}
          onChange={(e) => setPorQueEncaja(e.target.value)}
        />
        <Input
          label="Señal de compra"
          placeholder="Levantó ronda, busca diseñador…"
          value={senal}
          onChange={(e) => setSenal(e.target.value)}
        />
      </fieldset>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Agregar contacto

export function FormContacto({ idFormulario, onListo, empresaId }: PropsFormulario & { empresaId: string }) {
  const { crearContacto } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const [nombre, setNombre] = useState("");
  const [puesto, setPuesto] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [errores, setErrores] = useState<{ nombre?: string; medio?: string }>({});

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const nuevosErrores = {
      nombre: nombre.trim() ? undefined : "Escribe el nombre del contacto.",
      medio: correo.trim() || telefono.trim() ? undefined : "Agrega un correo o un teléfono.",
    };
    setErrores(nuevosErrores);
    if (nuevosErrores.nombre || nuevosErrores.medio) return;
    const empresa = datos?.empresas.find((e) => e.id === empresaId);
    crearContacto({ empresaId, nombre: nombre.trim(), puesto: puesto.trim(), correo: correo.trim(), telefono: telefono.trim() });
    toast({
      title: "Contacto agregado",
      description:
        empresa?.estado === "Identificada"
          ? `${empresa.nombre} pasó a Con contacto.`
          : `${nombre.trim()} · ${empresa?.nombre ?? ""}`,
      tone: "success",
    });
    onListo();
  }

  return (
    <form id={idFormulario} className={claseFormulario} onSubmit={enviar} noValidate>
      <Input label="Nombre" value={nombre} error={errores.nombre} onChange={(e) => setNombre(e.target.value)} />
      <Input label="Puesto" placeholder="Head of Product" value={puesto} onChange={(e) => setPuesto(e.target.value)} />
      <Input
        label="Correo"
        type="email"
        value={correo}
        error={errores.medio}
        onChange={(e) => setCorreo(e.target.value)}
      />
      <Input label="Teléfono" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
    </form>
  );
}

// ---------------------------------------------------------------------------
// Nueva oportunidad

const CONTACTO_NUEVO = "__nuevo";

type ErroresOportunidad = Partial<
  Record<"empresa" | "nombreEmpresa" | "sitio" | "contacto" | "nombreContacto" | "medio" | "valor" | "paso" | "vence", string>
>;

export function FormOportunidad({
  idFormulario,
  onListo,
  inicial,
}: PropsFormulario & { inicial?: { empresaId?: string } }) {
  const { config, hoy, crearOportunidad, crearEmpresa, crearContacto } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const [modoEmpresa, setModoEmpresa] = useState<"existente" | "nueva">("existente");
  const [empresaId, setEmpresaId] = useState(inicial?.empresaId ?? "");
  const [nuevaEmpresa, setNuevaEmpresa] = useState({ nombre: "", sitio: "" });
  const [contactoId, setContactoId] = useState(
    () => datos?.contactos.find((c) => c.empresaId === inicial?.empresaId)?.id ?? "",
  );
  const [nuevoContacto, setNuevoContacto] = useState({ nombre: "", puesto: "", correo: "", telefono: "" });
  const [servicio, setServicio] = useState<Servicio>(config.servicios[0]);
  const [valor, setValor] = useState("");
  const [etapa, setEtapa] = useState<EtapaAbierta>("Por contactar");
  const [fuente, setFuente] = useState<Fuente | "">("");
  const [cierre, setCierre] = useState("");
  const [tipoPaso, setTipoPaso] = useState<TipoTarea>("llamada");
  const [tituloPaso, setTituloPaso] = useState("");
  const [tituloEditado, setTituloEditado] = useState(false);
  const [vencePaso, setVencePaso] = useState(hoy);
  const [errores, setErrores] = useState<ErroresOportunidad>({});

  if (!datos) return null;
  const empresas = datos.empresas
    .filter((e) => e.estado !== "Descartada")
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es-MX"));
  const esNueva = modoEmpresa === "nueva";
  const contactos = esNueva ? [] : datos.contactos.filter((c) => c.empresaId === empresaId);
  const conContactoNuevo = esNueva || (empresaId !== "" && (contactos.length === 0 || contactoId === CONTACTO_NUEVO));
  const empresaElegida = esNueva ? undefined : datos.empresas.find((e) => e.id === empresaId);
  const empresa = esNueva ? nuevaEmpresa.nombre.trim() : nombreEmpresa(datos.empresas, empresaId);
  // La fuente sigue a la de la empresa hasta que la cambies.
  const fuenteVisible: Fuente = fuente || empresaElegida?.fuente || "Contacto directo";
  const tituloVisible = tituloEditado ? tituloPaso : empresa ? tituloSugerido(tipoPaso, empresa) : "";

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!datos) return;
    const monto = Number(valor);
    const sitio = limpiarSitio(nuevaEmpresa.sitio);
    const repetida = esNueva
      ? datos.empresas.find(
          (e) =>
            e.nombre.trim().toLowerCase() === nuevaEmpresa.nombre.trim().toLowerCase() ||
            (sitio && limpiarSitio(e.sitioWeb).toLowerCase() === sitio.toLowerCase()),
        )
      : undefined;
    const nuevosErrores: ErroresOportunidad = esNueva
      ? {
          nombreEmpresa: !nuevaEmpresa.nombre.trim()
            ? "Escribe el nombre de la empresa."
            : repetida
              ? `Ya tienes ${repetida.nombre}. Elígela en “Existente”.`
              : undefined,
          sitio: sitio && !pareceSitio(sitio) ? "Escribe un sitio válido, por ejemplo empresa.mx." : undefined,
        }
      : {
          empresa: empresaId ? undefined : "Elige la empresa.",
          contacto: !empresaId || contactoId || conContactoNuevo ? undefined : "Elige un contacto.",
        };
    if (conContactoNuevo) {
      nuevosErrores.nombreContacto = nuevoContacto.nombre.trim() ? undefined : "Escribe el nombre del contacto.";
      nuevosErrores.medio =
        nuevoContacto.correo.trim() || nuevoContacto.telefono.trim() ? undefined : "Agrega un correo o un teléfono.";
    }
    nuevosErrores.valor = valor && monto > 0 ? undefined : "Escribe el valor estimado en pesos.";
    nuevosErrores.paso = tituloVisible.trim() ? undefined : "Escribe el próximo paso, empezando con un verbo.";
    nuevosErrores.vence = vencePaso ? undefined : "Elige cuándo lo harás.";
    setErrores(nuevosErrores);
    if (Object.values(nuevosErrores).some(Boolean)) return;

    let idEmpresa = empresaId;
    if (esNueva) {
      idEmpresa = crearEmpresa({
        nombre: nuevaEmpresa.nombre.trim(),
        sitioWeb: sitio,
        industria: "",
        fuente: fuenteVisible,
        porQueEncaja: "",
      }).id;
    }
    let idContacto = contactoId;
    if (conContactoNuevo) {
      idContacto = crearContacto({
        empresaId: idEmpresa,
        nombre: nuevoContacto.nombre.trim(),
        puesto: nuevoContacto.puesto.trim(),
        correo: nuevoContacto.correo.trim(),
        telefono: nuevoContacto.telefono.trim(),
      }).id;
    }
    crearOportunidad({
      empresaId: idEmpresa,
      contactoId: idContacto,
      servicio,
      valor: monto,
      etapa,
      fuente: fuenteVisible,
      fechaCierreEstimada: cierre || null,
      proximoPaso: {
        titulo: tituloVisible.trim(),
        tipo: tipoPaso,
        vencimiento: vencePaso,
        prioridad: "Media",
      },
    });
    toast({ title: "Oportunidad creada", description: `${servicio} · ${empresa} · ${etapa}`, tone: "success" });
    onListo();
  }

  const cambiarContacto = (campo: keyof typeof nuevoContacto, valorCampo: string) =>
    setNuevoContacto((actual) => ({ ...actual, [campo]: valorCampo }));

  return (
    <form id={idFormulario} className={claseFormulario} onSubmit={enviar} noValidate>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 text-label-strong text-text">Empresa</legend>
        <SegmentedControl
          aria-label="Empresa"
          options={[
            { value: "existente", label: "Existente" },
            { value: "nueva", label: "Nueva" },
          ]}
          value={modoEmpresa}
          onValueChange={(v) => {
            setModoEmpresa(v as "existente" | "nueva");
            setErrores({});
          }}
        />
        {esNueva ? (
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Nombre de la empresa"
              value={nuevaEmpresa.nombre}
              error={errores.nombreEmpresa}
              onChange={(e) => setNuevaEmpresa((a) => ({ ...a, nombre: e.target.value }))}
            />
            <Input
              label="Sitio web (opcional)"
              placeholder="empresa.mx"
              inputMode="url"
              value={nuevaEmpresa.sitio}
              error={errores.sitio}
              onChange={(e) => setNuevaEmpresa((a) => ({ ...a, sitio: e.target.value }))}
            />
          </div>
        ) : (
          <Select
            label="Empresa"
            hideLabel
            placeholder="Elige una empresa"
            options={empresas.map((e) => ({ value: e.id, label: e.nombre }))}
            value={empresaId}
            error={errores.empresa}
            onChange={(e) => {
              setEmpresaId(e.target.value);
              const primero = datos.contactos.find((c) => c.empresaId === e.target.value);
              setContactoId(primero?.id ?? "");
            }}
          />
        )}
      </fieldset>
      {!esNueva && contactos.length > 0 && (
        <Select
          label="Contacto"
          placeholder="Elige un contacto"
          options={[
            ...contactos.map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre })),
            { value: CONTACTO_NUEVO, label: "Agregar otro contacto…" },
          ]}
          value={contactoId}
          error={errores.contacto}
          onChange={(e) => setContactoId(e.target.value)}
        />
      )}
      {conContactoNuevo && (
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-1 text-label-strong text-text">Contacto</legend>
          {!esNueva && contactos.length === 0 && (
            <p className="-mt-2 text-caption text-text-muted">Esta empresa aún no tiene contactos. Agrega a quién le venderás.</p>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Nombre"
              value={nuevoContacto.nombre}
              error={errores.nombreContacto}
              onChange={(e) => cambiarContacto("nombre", e.target.value)}
            />
            <Input
              label="Puesto (opcional)"
              placeholder="Head of Product"
              value={nuevoContacto.puesto}
              onChange={(e) => cambiarContacto("puesto", e.target.value)}
            />
            <Input
              label="Correo"
              type="email"
              value={nuevoContacto.correo}
              error={errores.medio}
              onChange={(e) => cambiarContacto("correo", e.target.value)}
            />
            <Input
              label="Teléfono"
              type="tel"
              value={nuevoContacto.telefono}
              onChange={(e) => cambiarContacto("telefono", e.target.value)}
            />
          </div>
        </fieldset>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Servicio"
          options={opciones(config.servicios)}
          value={servicio}
          onChange={(e) => setServicio(e.target.value as Servicio)}
        />
        <Input
          label="Valor (MXN)"
          type="number"
          min={0}
          step={1000}
          hint="Sin IVA, en pesos."
          value={valor}
          error={errores.valor}
          onChange={(e) => setValor(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Etapa"
          options={config.etapas.map((e) => ({ value: e, label: `${e} · ${config.probabilidadPorEtapa[e]}%` }))}
          value={etapa}
          onChange={(e) => {
            const nueva = e.target.value as EtapaAbierta;
            setEtapa(nueva);
            setTipoPaso(tipoSugeridoPorEtapa(nueva));
          }}
        />
        <Select
          label="Fuente"
          options={opciones(config.fuentes)}
          value={fuenteVisible}
          onChange={(e) => setFuente(e.target.value as Fuente)}
        />
      </div>
      <Input label="Cierre estimado (opcional)" type="date" min={hoy} value={cierre} onChange={(e) => setCierre(e.target.value)} />
      <fieldset className="flex flex-col gap-4 border-t border-border pt-4">
        <legend className="text-label-strong text-text">Próximo paso</legend>
        <p className="-mt-2 text-caption text-text-muted">
          Obligatorio: toda oportunidad abierta necesita una tarea pendiente. Aparecerá en Hoy.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Tipo"
            options={opciones(config.tiposTarea)}
            value={tipoPaso}
            onChange={(e) => setTipoPaso(e.target.value as TipoTarea)}
          />
          <Input
            label="Vence"
            type="date"
            min={hoy}
            value={vencePaso}
            error={errores.vence}
            onChange={(e) => setVencePaso(e.target.value)}
          />
        </div>
        <Input
          label="Qué harás"
          hint="Empieza con un verbo: “Llamar a Nova Logística”."
          value={tituloVisible}
          error={errores.paso}
          onChange={(e) => {
            setTituloEditado(true);
            setTituloPaso(e.target.value);
          }}
        />
      </fieldset>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Completar tarea: registrar la actividad y crear la siguiente en un paso

export function FormCompletar({ idFormulario, onListo, tareaId }: PropsFormulario & { tareaId: string }) {
  const { config, hoy, registrarActividad, crearTarea } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const tarea = datos?.tareas.find((t) => t.id === tareaId);
  const oportunidad = datos?.oportunidades.find((o) => o.id === tarea?.oportunidadId);
  const empresa = datos?.empresas.find((e) => e.id === tarea?.empresaId);
  // La oportunidad se queda sin próximo paso si esta era su única tarea pendiente.
  const quedaSinPaso =
    oportunidad?.estado === "Abierta" &&
    !datos?.tareas.some((t) => t.estado === "Pendiente" && t.oportunidadId === oportunidad.id && t.id !== tareaId);

  const [conActividad, setConActividad] = useState(tarea?.tipo !== "buscar contacto");
  const [tipoActividad, setTipoActividad] = useState<TipoActividad>(
    tarea?.tipo === "llamada" ? "llamada" : tarea?.tipo === "enviar propuesta" ? "correo" : "whatsapp",
  );
  const [resumen, setResumen] = useState("");
  const [conSiguiente, setConSiguiente] = useState(Boolean(quedaSinPaso));
  const [tipoSiguiente, setTipoSiguiente] = useState<TipoTarea>(
    oportunidad ? (tarea?.tipo === "enviar propuesta" ? "seguimiento" : tipoSugeridoPorEtapa(oportunidad.etapa)) : "seguimiento",
  );
  const [titulo, setTitulo] = useState("");
  const [tituloEditado, setTituloEditado] = useState(false);
  const [vence, setVence] = useState(sumarDias(hoy, 2));
  const [prioridad, setPrioridad] = useState<Prioridad>(tarea?.prioridad ?? "Media");
  const [errores, setErrores] = useState<{ resumen?: string; titulo?: string }>({});

  if (!tarea || !empresa) return <p className="text-body text-text-muted">No se encontró la tarea.</p>;
  const tituloVisible = tituloEditado ? titulo : tituloSugerido(tipoSiguiente, empresa.nombre);

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (!tarea || !empresa) return;
    const nuevosErrores = {
      resumen: !conActividad || resumen.trim() ? undefined : "Escribe qué pasó, o desmarca “Registrar actividad”.",
      titulo: !conSiguiente || tituloVisible.trim() ? undefined : "Escribe la siguiente tarea.",
    };
    setErrores(nuevosErrores);
    if (nuevosErrores.resumen || nuevosErrores.titulo) return;
    if (conActividad) {
      registrarActividad({
        tipo: tipoActividad,
        fecha: hoy,
        resumen: resumen.trim(),
        empresaId: tarea.empresaId,
        oportunidadId: tarea.oportunidadId,
      });
    }
    if (conSiguiente) {
      crearTarea({
        titulo: tituloVisible.trim(),
        tipo: tipoSiguiente,
        vencimiento: vence,
        prioridad,
        empresaId: tarea.empresaId,
        oportunidadId: tarea.oportunidadId,
      });
    }
    if (conActividad || conSiguiente) {
      toast({
        title: [conActividad && "Actividad registrada", conSiguiente && "siguiente tarea creada"]
          .filter(Boolean)
          .join(" y ")
          .replace(/^./, (c) => c.toUpperCase()),
        description: conSiguiente ? tituloVisible.trim() : empresa.nombre,
        tone: "success",
      });
    }
    onListo();
  }

  return (
    <form id={idFormulario} className="flex flex-col gap-6" onSubmit={enviar} noValidate>
      <fieldset className="flex flex-col gap-4">
        <legend className="sr-only">Actividad</legend>
        <Checkbox
          label="Registrar actividad"
          checked={conActividad}
          onCheckedChange={setConActividad}
        />
        {conActividad && (
          <>
            <Select
              label="Tipo de actividad"
              options={opciones(config.tiposActividad)}
              value={tipoActividad}
              onChange={(e) => setTipoActividad(e.target.value as TipoActividad)}
            />
            <Textarea
              label="Qué pasó"
              hint="Lo que respondieron o acordaron."
              value={resumen}
              error={errores.resumen}
              onChange={(e) => setResumen(e.target.value)}
            />
          </>
        )}
      </fieldset>
      <fieldset className="flex flex-col gap-4 border-t border-border pt-6">
        <legend className="sr-only">Siguiente tarea</legend>
        <Checkbox label="Crear la siguiente tarea" checked={conSiguiente} onCheckedChange={setConSiguiente} />
        {quedaSinPaso && !conSiguiente && (
          <p className="text-caption text-text-muted">
            {oportunidad?.nombre} se quedará sin próximo paso y aparecerá en “Oportunidades sin próximo paso”.
          </p>
        )}
        {conSiguiente && (
          <>
            <Select
              label="Tipo"
              options={opciones(config.tiposTarea)}
              value={tipoSiguiente}
              onChange={(e) => setTipoSiguiente(e.target.value as TipoTarea)}
            />
            <Input
              label="Título"
              value={tituloVisible}
              error={errores.titulo}
              onChange={(e) => {
                setTituloEditado(true);
                setTitulo(e.target.value);
              }}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Vence" type="date" min={hoy} value={vence} onChange={(e) => setVence(e.target.value)} />
              <Select
                label="Prioridad"
                options={opciones(PRIORIDADES)}
                value={prioridad}
                onChange={(e) => setPrioridad(e.target.value as Prioridad)}
              />
            </div>
          </>
        )}
      </fieldset>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Posponer

export function FormPosponer({ idFormulario, onListo, tareaId }: PropsFormulario & { tareaId: string }) {
  const { hoy, posponerTarea } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const tarea = datos?.tareas.find((t) => t.id === tareaId);
  const [fecha, setFecha] = useState(tarea && tarea.vencimiento > hoy ? sumarDias(tarea.vencimiento, 1) : sumarDias(hoy, 1));
  const [error, setError] = useState<string>();

  if (!tarea) return <p className="text-body text-text-muted">No se encontró la tarea.</p>;
  const tareaActual = tarea;

  function posponer(nueva: string) {
    const anterior = tareaActual.vencimiento;
    posponerTarea(tareaActual.id, nueva);
    toast({
      title: "Tarea pospuesta",
      description: `${tareaActual.titulo} · ${capitalizar(fechaLarga(nueva))}`,
      action: { label: "Deshacer", onClick: () => posponerTarea(tareaActual.id, anterior) },
    });
    onListo();
  }

  const manana = sumarDias(hoy, 1);
  const lunes = proximoLunes(hoy);

  return (
    <form
      id={idFormulario}
      className="flex flex-col gap-6"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!fecha || fecha <= hoy) {
          setError("Elige una fecha posterior a hoy.");
          return;
        }
        posponer(fecha);
      }}
    >
      <div className="flex flex-col gap-2">
        <Button variant="secondary" fullWidth onClick={() => posponer(manana)}>
          {`Mañana · ${fechaLarga(manana)}`}
        </Button>
        <Button variant="secondary" fullWidth onClick={() => posponer(lunes)}>
          {`La próxima semana · ${fechaLarga(lunes)}`}
        </Button>
      </div>
      <Input
        label="Elegir fecha"
        type="date"
        min={manana}
        value={fecha}
        error={error}
        onChange={(e) => setFecha(e.target.value)}
      />
    </form>
  );
}
