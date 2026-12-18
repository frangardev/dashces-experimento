"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Input, Select, Textarea, type SelectOption } from "@dashces/ui";
import { config } from "@/lib/datos";
import type { DatosCRM } from "@/lib/estado";
import {
  HOY,
  PAISES,
  PRIORIDADES,
  TAMANOS,
  TIPO_ACTIVIDAD,
  TIPO_TAREA,
  crearContacto,
  crearEmpresa,
  crearOportunidad,
  crearTarea,
  normalizarSitio,
  registrarActividad,
  siguientePasoSugerido,
} from "@/lib/crm";
import { monto } from "@/lib/formato";
import type { EtapaAbierta, Fuente, Prioridad, Servicio, TipoActividad, TipoTarea } from "@/lib/tipos";

export const ID_FORMULARIO = "formulario-nuevo";

export interface ValoresIniciales {
  empresaId?: string;
  oportunidadId?: string;
  titulo?: string;
  tipo?: TipoTarea;
}

/** Resultado de guardar: el aviso que se muestra y, si aplica, lo que se creó. */
export interface Guardado {
  titulo: string;
  descripcion?: string;
  /** Si se creó una oportunidad: la tarea que se sugiere como su próximo paso. */
  siguientePaso?: ValoresIniciales;
}

interface PropsFormulario {
  datos: DatosCRM;
  inicial: ValoresIniciales;
  alGuardar: (resultado: Guardado) => void;
}

// ── Opciones compartidas ───────────────────────────────────────────────────

function opcionesEmpresas(datos: DatosCRM): SelectOption[] {
  return datos.empresas
    .filter((e) => e.estado !== "Descartada")
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
    .map((e) => ({ value: e.id, label: e.nombre }));
}

function opcionesOportunidades(datos: DatosCRM, empresaId: string): SelectOption[] {
  return [
    { value: "", label: "Sin oportunidad" },
    ...datos.oportunidades
      .filter((o) => o.estado === "Abierta" && o.empresaId === empresaId)
      .map((o) => ({ value: o.id, label: `${o.nombre} · ${o.etapa}` })),
  ];
}

function opcionesContactos(datos: DatosCRM, empresaId: string): SelectOption[] {
  return datos.contactos
    .filter((c) => c.empresaId === empresaId)
    .map((c) => ({ value: c.id, label: `${c.nombre} · ${c.puesto}` }));
}

const opcionesTipoTarea: SelectOption[] = config.tiposTarea.map((t) => ({ value: t, label: TIPO_TAREA[t] }));
const opcionesTipoActividad: SelectOption[] = config.tiposActividad.map((t) => ({
  value: t,
  label: TIPO_ACTIVIDAD[t],
}));
const opcionesPrioridad: SelectOption[] = PRIORIDADES.map((p) => ({ value: p, label: p }));

function Campos({ onSubmit, children }: { onSubmit: () => void; children: ReactNode }) {
  return (
    <form
      id={ID_FORMULARIO}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(evento: FormEvent) => {
        evento.preventDefault();
        onSubmit();
      }}
    >
      {children}
    </form>
  );
}

function nombreEmpresa(datos: DatosCRM, id: string): string {
  return datos.empresas.find((e) => e.id === id)?.nombre ?? "";
}

// ── Nueva tarea ────────────────────────────────────────────────────────────

export function FormularioTarea({ datos, inicial, alGuardar }: PropsFormulario) {
  const oportunidadInicial = datos.oportunidades.find((o) => o.id === inicial.oportunidadId);
  const [titulo, setTitulo] = useState(inicial.titulo ?? "");
  const [tipo, setTipo] = useState<TipoTarea>(inicial.tipo ?? "seguimiento");
  const [empresaId, setEmpresaId] = useState(inicial.empresaId ?? oportunidadInicial?.empresaId ?? "");
  const [oportunidadId, setOportunidadId] = useState(inicial.oportunidadId ?? "");
  const [vencimiento, setVencimiento] = useState(HOY);
  const [hora, setHora] = useState("");
  const [prioridad, setPrioridad] = useState<Prioridad>("Media");
  const [intentado, setIntentado] = useState(false);

  const errores = {
    titulo: titulo.trim() ? undefined : "Escribe qué hay que hacer, como “Enviar propuesta a Nova Logística”",
    empresa: empresaId ? undefined : "Elige la empresa de la tarea",
    vencimiento: vencimiento ? undefined : "Elige cuándo vence",
  };

  function guardar() {
    setIntentado(true);
    if (Object.values(errores).some(Boolean)) return;
    crearTarea({
      titulo: titulo.trim(),
      tipo,
      empresaId,
      oportunidadId: oportunidadId || null,
      vencimiento,
      hora: hora || null,
      prioridad,
    });
    alGuardar({ titulo: "Tarea creada", descripcion: titulo.trim() });
  }

  return (
    <Campos onSubmit={guardar}>
      <Input
        label="Qué hay que hacer"
        placeholder="Enviar propuesta a Nova Logística"
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        hint="Empieza con un verbo"
        error={intentado ? errores.titulo : undefined}
      />
      <Select
        label="Tipo"
        options={opcionesTipoTarea}
        value={tipo}
        onChange={(e) => setTipo(e.target.value as TipoTarea)}
      />
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresas(datos)}
        value={empresaId}
        onChange={(e) => {
          setEmpresaId(e.target.value);
          setOportunidadId("");
        }}
        error={intentado ? errores.empresa : undefined}
      />
      {empresaId && (
        <Select
          label="Oportunidad"
          options={opcionesOportunidades(datos, empresaId)}
          value={oportunidadId}
          onChange={(e) => setOportunidadId(e.target.value)}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Vence"
          type="date"
          value={vencimiento}
          onChange={(e) => setVencimiento(e.target.value)}
          error={intentado ? errores.vencimiento : undefined}
        />
        <Input label="Hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} hint="Opcional" />
      </div>
      <Select
        label="Prioridad"
        options={opcionesPrioridad}
        value={prioridad}
        onChange={(e) => setPrioridad(e.target.value as Prioridad)}
      />
    </Campos>
  );
}

// ── Registrar actividad ────────────────────────────────────────────────────

export function FormularioActividad({ datos, inicial, alGuardar }: PropsFormulario) {
  const oportunidadInicial = datos.oportunidades.find((o) => o.id === inicial.oportunidadId);
  const [tipo, setTipo] = useState<TipoActividad>("llamada");
  const [fecha, setFecha] = useState(HOY);
  const [empresaId, setEmpresaId] = useState(inicial.empresaId ?? oportunidadInicial?.empresaId ?? "");
  const [oportunidadId, setOportunidadId] = useState(inicial.oportunidadId ?? "");
  const [contactoId, setContactoId] = useState(oportunidadInicial?.contactoId ?? "");
  const [resumen, setResumen] = useState("");
  const [intentado, setIntentado] = useState(false);

  const errores = {
    empresa: empresaId ? undefined : "Elige con qué empresa fue la actividad",
    resumen: resumen.trim() ? undefined : "Escribe qué pasó, aunque sea en una línea",
  };

  function guardar() {
    setIntentado(true);
    if (Object.values(errores).some(Boolean)) return;
    registrarActividad({
      tipo,
      fecha,
      resumen: resumen.trim(),
      empresaId,
      oportunidadId,
      contactoId,
    });
    alGuardar({
      titulo: "Actividad registrada",
      descripcion: `${TIPO_ACTIVIDAD[tipo]} · ${nombreEmpresa(datos, empresaId)}`,
    });
  }

  const contactos = empresaId ? opcionesContactos(datos, empresaId) : [];

  return (
    <Campos onSubmit={guardar}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Tipo"
          options={opcionesTipoActividad}
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoActividad)}
        />
        <Input label="Fecha" type="date" value={fecha} max={HOY} onChange={(e) => setFecha(e.target.value)} />
      </div>
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresas(datos)}
        value={empresaId}
        onChange={(e) => {
          setEmpresaId(e.target.value);
          setOportunidadId("");
          setContactoId("");
        }}
        error={intentado ? errores.empresa : undefined}
      />
      {empresaId && (
        <Select
          label="Oportunidad"
          options={opcionesOportunidades(datos, empresaId)}
          value={oportunidadId}
          onChange={(e) => setOportunidadId(e.target.value)}
        />
      )}
      {contactos.length > 0 && (
        <Select
          label="Contacto"
          options={[{ value: "", label: "Sin contacto" }, ...contactos]}
          value={contactoId}
          onChange={(e) => setContactoId(e.target.value)}
        />
      )}
      <Textarea
        label="Qué pasó"
        hint="Lo que acordaron y siguientes pasos"
        value={resumen}
        onChange={(e) => setResumen(e.target.value)}
        error={intentado ? errores.resumen : undefined}
      />
    </Campos>
  );
}

// ── Nueva empresa ──────────────────────────────────────────────────────────

const opcionesFuente: SelectOption[] = config.fuentes.map((f) => ({ value: f, label: f }));

const opcionesTamano: SelectOption[] = [
  { value: "", label: "Sin dato" },
  ...TAMANOS.map((t) => ({ value: t, label: `${t} personas` })),
];
const opcionesPais: SelectOption[] = [
  { value: "", label: "Sin dato" },
  ...Object.entries(PAISES).map(([codigo, nombre]) => ({ value: codigo, label: nombre })),
];

export function FormularioEmpresa({ datos, alGuardar }: PropsFormulario) {
  const [nombre, setNombre] = useState("");
  const [sitioWeb, setSitioWeb] = useState("");
  const [industria, setIndustria] = useState("");
  const [tamano, setTamano] = useState("");
  const [pais, setPais] = useState("MX");
  const [fuente, setFuente] = useState<Fuente>("Contacto directo");
  const [porQueEncaja, setPorQueEncaja] = useState("");
  const [senal, setSenal] = useState("");
  const [intentado, setIntentado] = useState(false);

  const sitio = normalizarSitio(sitioWeb);
  const repetida = sitio ? datos.empresas.find((e) => normalizarSitio(e.sitioWeb) === sitio) : undefined;
  const errores = {
    nombre: nombre.trim() ? undefined : "Escribe el nombre de la empresa",
    sitioWeb: !sitio
      ? "Escribe el sitio web, como novalogistica.mx"
      : !/^[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/.test(sitio)
        ? "Escribe un sitio válido, como novalogistica.mx"
        : repetida
          ? `Ya tienes ${repetida.nombre} con este sitio web`
          : undefined,
  };

  function guardar() {
    setIntentado(true);
    if (Object.values(errores).some(Boolean)) return;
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
    alGuardar({ titulo: "Empresa agregada", descripcion: `${nombre.trim()} · Sin contacto` });
  }

  return (
    <Campos onSubmit={guardar}>
      <Input
        label="Nombre"
        placeholder="Nova Logística"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        error={intentado ? errores.nombre : undefined}
      />
      <Input
        label="Sitio web"
        type="url"
        placeholder="novalogistica.mx"
        value={sitioWeb}
        onChange={(e) => setSitioWeb(e.target.value)}
        error={intentado ? errores.sitioWeb : undefined}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Industria"
          placeholder="Logística"
          value={industria}
          onChange={(e) => setIndustria(e.target.value)}
          hint="Opcional"
        />
        <Select label="Tamaño" options={opcionesTamano} value={tamano} onChange={(e) => setTamano(e.target.value)} />
        <Select label="País" options={opcionesPais} value={pais} onChange={(e) => setPais(e.target.value)} />
        <Select
          label="Fuente"
          options={opcionesFuente}
          value={fuente}
          onChange={(e) => setFuente(e.target.value as Fuente)}
        />
      </div>
      <Textarea
        label="Por qué encaja"
        hint="Opcional. Qué necesidad ves y qué servicio le ofrecerías"
        value={porQueEncaja}
        onChange={(e) => setPorQueEncaja(e.target.value)}
      />
      <Input
        label="Señal de compra"
        placeholder="Levantó ronda"
        value={senal}
        onChange={(e) => setSenal(e.target.value)}
        hint="Opcional. Un hecho concreto: contrata diseñadores, lanzó producto nuevo"
      />
    </Campos>
  );
}

// ── Nueva oportunidad ──────────────────────────────────────────────────────

const opcionesServicio: SelectOption[] = config.servicios.map((s) => ({ value: s, label: s }));
const opcionesEtapa: SelectOption[] = config.etapas.map((e) => ({
  value: e,
  label: `${e} · ${config.probabilidadPorEtapa[e]}%`,
}));

export function FormularioOportunidad({ datos, inicial, alGuardar }: PropsFormulario) {
  const [empresaId, setEmpresaId] = useState(inicial.empresaId ?? "");
  const [contactoId, setContactoId] = useState(() => opcionesContactos(datos, inicial.empresaId ?? "")[0]?.value ?? "");
  const [servicio, setServicio] = useState<Servicio>("Auditoría");
  const [valor, setValor] = useState("");
  const [etapa, setEtapa] = useState<EtapaAbierta>("Por contactar");
  const [cierre, setCierre] = useState("");
  const [intentado, setIntentado] = useState(false);

  const contactos = empresaId ? opcionesContactos(datos, empresaId) : [];
  const valorNumero = Number(valor.replace(/[$,\s]/g, ""));
  const errores = {
    empresa: empresaId ? undefined : "Elige la empresa",
    contacto:
      !empresaId || contactoId
        ? undefined
        : contactos.length === 0
          ? "Esta empresa no tiene contactos. Agrega uno antes de abrir una oportunidad."
          : "Elige con quién hablas",
    valor:
      valor && Number.isFinite(valorNumero) && valorNumero > 0 ? undefined : "Escribe un monto mayor a $0",
  };

  function guardar() {
    setIntentado(true);
    if (Object.values(errores).some(Boolean)) return;
    const empresa = datos.empresas.find((e) => e.id === empresaId);
    const nombre = `${servicio} · ${empresa?.nombre ?? ""}`;
    const oportunidadId = crearOportunidad({
      empresaId,
      contactoId,
      nombre,
      servicio,
      valor: valorNumero,
      etapa,
      fuente: empresa?.fuente ?? "Contacto directo",
      fechaCierreEstimada: cierre || null,
    });
    alGuardar({
      titulo: "Oportunidad creada",
      descripcion: `${nombre} · ${monto(valorNumero)}`,
      siguientePaso: {
        empresaId,
        oportunidadId,
        ...siguientePasoSugerido(etapa, empresa?.nombre ?? ""),
      },
    });
  }

  return (
    <Campos onSubmit={guardar}>
      <Select
        label="Empresa"
        placeholder="Elige una empresa"
        options={opcionesEmpresas(datos)}
        value={empresaId}
        onChange={(e) => {
          setEmpresaId(e.target.value);
          setContactoId(opcionesContactos(datos, e.target.value)[0]?.value ?? "");
        }}
        error={intentado ? errores.empresa : undefined}
      />
      {empresaId && (
        <Select
          label="Contacto"
          placeholder={contactos.length ? "Elige un contacto" : "Sin contactos"}
          options={contactos}
          value={contactoId}
          onChange={(e) => setContactoId(e.target.value)}
          error={intentado ? errores.contacto : undefined}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Servicio"
          options={opcionesServicio}
          value={servicio}
          onChange={(e) => setServicio(e.target.value as Servicio)}
        />
        <Input
          label="Valor"
          inputMode="decimal"
          placeholder="120,000"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          hint="En pesos, sin IVA"
          error={intentado ? errores.valor : undefined}
        />
      </div>
      <Select
        label="Etapa"
        options={opcionesEtapa}
        value={etapa}
        onChange={(e) => setEtapa(e.target.value as EtapaAbierta)}
        hint="La probabilidad se asigna según la etapa"
      />
      <Input
        label="Cierre estimado"
        type="date"
        min={HOY}
        value={cierre}
        onChange={(e) => setCierre(e.target.value)}
        hint="Opcional"
      />
    </Campos>
  );
}

// ── Agregar contacto ───────────────────────────────────────────────────────

export function FormularioContacto({ datos, inicial, alGuardar }: PropsFormulario) {
  const [empresaId, setEmpresaId] = useState(inicial.empresaId ?? "");
  const [nombre, setNombre] = useState("");
  const [puesto, setPuesto] = useState("");
  const [correo, setCorreo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [notas, setNotas] = useState("");
  const [intentado, setIntentado] = useState(false);

  const correoValido = !correo || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
  const errores = {
    empresa: empresaId ? undefined : "Elige la empresa",
    nombre: nombre.trim() ? undefined : "Escribe el nombre del contacto",
    correo: correoValido ? undefined : "Escribe un correo válido, como ana@pagoclaro.mx",
  };

  function guardar() {
    setIntentado(true);
    if (Object.values(errores).some(Boolean)) return;
    crearContacto({
      empresaId,
      nombre: nombre.trim(),
      puesto: puesto.trim(),
      correo: correo.trim(),
      telefono: telefono.trim(),
      linkedin: linkedin.trim(),
      notas: notas.trim(),
    });
    alGuardar({
      titulo: "Contacto agregado",
      descripcion: `${nombre.trim()} · ${nombreEmpresa(datos, empresaId)}`,
    });
  }

  return (
    <Campos onSubmit={guardar}>
      {!inicial.empresaId && (
        <Select
          label="Empresa"
          placeholder="Elige una empresa"
          options={opcionesEmpresas(datos)}
          value={empresaId}
          onChange={(e) => setEmpresaId(e.target.value)}
          error={intentado ? errores.empresa : undefined}
        />
      )}
      <Input
        label="Nombre"
        placeholder="Andrea Ruiz"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        error={intentado ? errores.nombre : undefined}
      />
      <Input label="Puesto" placeholder="Directora de producto" value={puesto} onChange={(e) => setPuesto(e.target.value)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Correo"
          type="email"
          placeholder="andrea@empresa.mx"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          error={intentado ? errores.correo : undefined}
        />
        <Input label="Teléfono" type="tel" placeholder="55 1234 5678" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
      </div>
      <Input
        label="LinkedIn"
        type="url"
        placeholder="linkedin.com/in/andrearuiz"
        value={linkedin}
        onChange={(e) => setLinkedin(e.target.value)}
      />
      <Textarea label="Notas" hint="Cómo lo encontraste y por dónde conviene escribirle" value={notas} onChange={(e) => setNotas(e.target.value)} />
    </Campos>
  );
}
