"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { HOY, config } from "@/lib/datos";
import { sumarDias } from "@/lib/fechas";
import { capitalizar, tituloLegible, tituloSugerido } from "@/lib/formato";
import { PAISES, TAMANOS, dominio } from "@/lib/empresas";
import {
  completarTarea,
  crearContacto,
  crearEmpresa,
  crearOportunidad,
  crearTarea,
  instantanea,
  registrarActividad,
  useCRM,
  type Datos,
  type NuevaTareaInput,
} from "@/lib/store";
import type {
  EtapaAbierta,
  Fuente,
  Prioridad,
  Servicio,
  Tarea,
  TipoActividad,
  TipoTarea,
} from "@/lib/tipos";
import { Boton, Campo, claseCampo } from "@/components/ui";
import { usePanel } from "@/components/panel/PanelProvider";

type AlListo = { onListo: () => void };

function useDatos(): Datos | null {
  const crm = useCRM();
  return crm.estado === "listo" ? crm.datos : null;
}

function Formulario({
  onSubmit,
  children,
  textoEnviar,
  deshabilitado,
}: {
  onSubmit: () => void;
  children: ReactNode;
  textoEnviar: string;
  deshabilitado?: boolean;
}) {
  const { cerrar } = usePanel();
  return (
    <form
      className="space-y-5"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      {children}
      <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4">
        <Boton onClick={cerrar}>Cancelar</Boton>
        <Boton type="submit" variante="primario" disabled={deshabilitado}>
          {textoEnviar}
        </Boton>
      </div>
    </form>
  );
}

function Seccion({ titulo, children }: { titulo: ReactNode; children: ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-lg border border-zinc-200 p-4">
      <legend className="px-1 text-sm font-semibold text-zinc-900">{titulo}</legend>
      {children}
    </fieldset>
  );
}

function Interruptor({
  activo,
  onCambio,
  children,
}: {
  activo: boolean;
  onCambio: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
      <input
        type="checkbox"
        checked={activo}
        onChange={(e) => onCambio(e.target.checked)}
        className="size-4 rounded border-zinc-300 accent-indigo-600"
      />
      {children}
    </label>
  );
}

// ─── Subformulario de tarea (reutilizado en varios formularios) ───────────

interface BorradorTarea {
  tipo: TipoTarea;
  titulo: string;
  tituloEditado: boolean;
  vencimiento: string;
  hora: string;
  prioridad: Prioridad;
}

function borradorTarea(empresa: string, inicial: Partial<BorradorTarea> = {}): BorradorTarea {
  const tipo = inicial.tipo ?? "seguimiento";
  return {
    tipo,
    titulo: inicial.titulo ?? tituloSugerido(tipo, empresa),
    tituloEditado: Boolean(inicial.titulo),
    vencimiento: inicial.vencimiento ?? sumarDias(HOY, 2),
    hora: inicial.hora ?? "",
    prioridad: inicial.prioridad ?? "Media",
  };
}

function aTareaInput(b: BorradorTarea, empresaId: string, oportunidadId: string | null): NuevaTareaInput {
  return {
    titulo: b.titulo.trim(),
    tipo: b.tipo,
    vencimiento: b.vencimiento,
    hora: b.hora || null,
    prioridad: b.prioridad,
    empresaId,
    oportunidadId,
  };
}

function borradorValido(b: BorradorTarea) {
  return b.titulo.trim() !== "" && /^\d{4}-\d{2}-\d{2}$/.test(b.vencimiento);
}

function CamposTarea({
  valor,
  onCambio,
  empresa,
}: {
  valor: BorradorTarea;
  onCambio: (b: BorradorTarea) => void;
  empresa: string;
}) {
  const set = (parcial: Partial<BorradorTarea>) => onCambio({ ...valor, ...parcial });
  return (
    <>
      <Campo etiqueta="Tipo">
        <select
          className={claseCampo}
          value={valor.tipo}
          onChange={(e) => {
            const tipo = e.target.value as TipoTarea;
            set({ tipo, titulo: valor.tituloEditado ? valor.titulo : tituloSugerido(tipo, empresa) });
          }}
        >
          {config.tiposTarea.map((t) => (
            <option key={t} value={t}>
              {capitalizar(t)}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Título" ayuda="Empieza con un verbo: Enviar, Llamar, Dar seguimiento…">
        <input
          required
          className={claseCampo}
          value={valor.titulo}
          onChange={(e) => set({ titulo: e.target.value, tituloEditado: true })}
        />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Vence">
          <input
            required
            type="date"
            className={claseCampo}
            value={valor.vencimiento}
            onChange={(e) => set({ vencimiento: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Hora (opcional)">
          <input type="time" className={claseCampo} value={valor.hora} onChange={(e) => set({ hora: e.target.value })} />
        </Campo>
      </div>
      <Campo etiqueta="Prioridad">
        <select
          className={claseCampo}
          value={valor.prioridad}
          onChange={(e) => set({ prioridad: e.target.value as Prioridad })}
        >
          <option>Alta</option>
          <option>Media</option>
          <option>Baja</option>
        </select>
      </Campo>
    </>
  );
}

// ─── Selectores de registro ───────────────────────────────────────────────

function SelectorEmpresa({
  datos,
  valor,
  onCambio,
  incluirDescartadas = false,
}: {
  datos: Datos;
  valor: string;
  onCambio: (id: string) => void;
  incluirDescartadas?: boolean;
}) {
  const empresas = datos.empresas
    .filter((e) => incluirDescartadas || e.estado !== "Descartada")
    .sort((a, b) => a.nombre.localeCompare(b.nombre, config.locale));
  return (
    <Campo etiqueta="Empresa">
      <select required className={claseCampo} value={valor} onChange={(e) => onCambio(e.target.value)}>
        <option value="">Elige una empresa…</option>
        {empresas.map((e) => (
          <option key={e.id} value={e.id}>
            {e.nombre}
          </option>
        ))}
      </select>
    </Campo>
  );
}

/** Selector de empresa para usar dentro de un fieldset que ya tiene su leyenda. */
function SelectorEmpresaSinEtiqueta({
  datos,
  valor,
  onCambio,
}: {
  datos: Datos;
  valor: string;
  onCambio: (id: string) => void;
}) {
  const empresas = datos.empresas
    .filter((e) => e.estado !== "Descartada")
    .sort((a, b) => a.nombre.localeCompare(b.nombre, config.locale));
  return (
    <select
      required
      aria-label="Empresa existente"
      className={claseCampo}
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
    >
      <option value="">Elige una empresa…</option>
      {empresas.map((e) => (
        <option key={e.id} value={e.id}>
          {e.nombre}
        </option>
      ))}
    </select>
  );
}

function SelectorOportunidad({
  datos,
  empresaId,
  valor,
  onCambio,
}: {
  datos: Datos;
  empresaId: string;
  valor: string;
  onCambio: (id: string) => void;
}) {
  const abiertas = datos.oportunidades.filter((o) => o.empresaId === empresaId && o.estado === "Abierta");
  if (!empresaId || abiertas.length === 0) return null;
  return (
    <Campo etiqueta="Oportunidad">
      <select className={claseCampo} value={valor} onChange={(e) => onCambio(e.target.value)}>
        <option value="">Sin oportunidad</option>
        {abiertas.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nombre} · {o.etapa}
          </option>
        ))}
      </select>
    </Campo>
  );
}

function nombreEmpresa(datos: Datos, id: string) {
  return datos.empresas.find((e) => e.id === id)?.nombre ?? "";
}

/** ¿La oportunidad se queda sin tareas pendientes si se excluye `excepto`? */
function quedaSinPaso(datos: Datos, oportunidadId: string | null, excepto?: string) {
  if (!oportunidadId) return false;
  const o = datos.oportunidades.find((x) => x.id === oportunidadId);
  if (!o || o.estado !== "Abierta") return false;
  return !datos.tareas.some(
    (t) => t.oportunidadId === oportunidadId && t.estado === "Pendiente" && t.id !== excepto,
  );
}

// ─── Nueva tarea ──────────────────────────────────────────────────────────

export function FormNuevaTarea({
  empresaId: empresaInicial,
  oportunidadId: oportunidadInicial,
  tipoTarea,
  titulo,
  onListo,
}: AlListo & { empresaId?: string; oportunidadId?: string; tipoTarea?: TipoTarea; titulo?: string }) {
  const datos = useDatos();
  const { avisar } = usePanel();
  const empresaDeOportunidad = datos?.oportunidades.find((o) => o.id === oportunidadInicial)?.empresaId;
  const [empresaId, setEmpresaId] = useState(empresaInicial ?? empresaDeOportunidad ?? "");
  const [oportunidadId, setOportunidadId] = useState(oportunidadInicial ?? "");
  const [tarea, setTarea] = useState(() =>
    borradorTarea(datos ? nombreEmpresa(datos, empresaId) : "", { tipo: tipoTarea, titulo }),
  );
  if (!datos) return null;
  const empresa = nombreEmpresa(datos, empresaId);

  return (
    <Formulario
      textoEnviar="Crear tarea"
      deshabilitado={!empresaId || !borradorValido(tarea)}
      onSubmit={() => {
        crearTarea(aTareaInput(tarea, empresaId, oportunidadId || null));
        avisar(`Tarea creada: ${tarea.titulo.trim()}`);
        onListo();
      }}
    >
      <SelectorEmpresa
        datos={datos}
        valor={empresaId}
        onCambio={(id) => {
          setEmpresaId(id);
          setOportunidadId("");
          if (!tarea.tituloEditado) setTarea({ ...tarea, titulo: tituloSugerido(tarea.tipo, nombreEmpresa(datos, id)) });
        }}
      />
      <SelectorOportunidad datos={datos} empresaId={empresaId} valor={oportunidadId} onCambio={setOportunidadId} />
      <CamposTarea valor={tarea} onCambio={setTarea} empresa={empresa} />
    </Formulario>
  );
}

// ─── Registrar actividad ──────────────────────────────────────────────────

interface BorradorActividad {
  tipo: TipoActividad;
  fecha: string;
  resumen: string;
  contactoId: string;
}

function CamposActividad({
  datos,
  empresaId,
  valor,
  onCambio,
}: {
  datos: Datos;
  empresaId: string;
  valor: BorradorActividad;
  onCambio: (b: BorradorActividad) => void;
}) {
  const set = (parcial: Partial<BorradorActividad>) => onCambio({ ...valor, ...parcial });
  const contactos = datos.contactos.filter((c) => c.empresaId === empresaId);
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Tipo">
          <select
            className={claseCampo}
            value={valor.tipo}
            onChange={(e) => set({ tipo: e.target.value as TipoActividad })}
          >
            {config.tiposActividad.map((t) => (
              <option key={t} value={t}>
                {capitalizar(t)}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Fecha">
          <input
            type="date"
            required
            max={HOY}
            className={claseCampo}
            value={valor.fecha}
            onChange={(e) => set({ fecha: e.target.value })}
          />
        </Campo>
      </div>
      {contactos.length > 0 && (
        <Campo etiqueta="Con quién">
          <select className={claseCampo} value={valor.contactoId} onChange={(e) => set({ contactoId: e.target.value })}>
            <option value="">Sin contacto específico</option>
            {contactos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre} · {c.puesto}
              </option>
            ))}
          </select>
        </Campo>
      )}
      <Campo etiqueta="Qué pasó">
        <textarea
          required
          rows={3}
          className={claseCampo}
          placeholder="Ej. Confirmó recepción de la propuesta y pidió ajustar fechas."
          value={valor.resumen}
          onChange={(e) => set({ resumen: e.target.value })}
        />
      </Campo>
    </>
  );
}

function contactoPorDefecto(datos: Datos, empresaId: string, oportunidadId: string | null) {
  const deOportunidad = datos.oportunidades.find((o) => o.id === oportunidadId)?.contactoId;
  return deOportunidad ?? datos.contactos.find((c) => c.empresaId === empresaId)?.id ?? "";
}

export function FormRegistrarActividad({
  empresaId: empresaInicial,
  oportunidadId: oportunidadInicial,
  onListo,
}: AlListo & { empresaId?: string; oportunidadId?: string }) {
  const datos = useDatos();
  const { avisar } = usePanel();
  const empresaDeOportunidad = datos?.oportunidades.find((o) => o.id === oportunidadInicial)?.empresaId;
  const [empresaId, setEmpresaId] = useState(empresaInicial ?? empresaDeOportunidad ?? "");
  const [oportunidadId, setOportunidadId] = useState(oportunidadInicial ?? "");
  const [actividad, setActividad] = useState<BorradorActividad>(() => ({
    tipo: "correo",
    fecha: HOY,
    resumen: "",
    contactoId: datos ? contactoPorDefecto(datos, empresaId, oportunidadInicial ?? null) : "",
  }));
  const [conSiguiente, setConSiguiente] = useState(() =>
    datos ? quedaSinPaso(datos, oportunidadInicial ?? null) : false,
  );
  const [siguiente, setSiguiente] = useState(() =>
    borradorTarea(datos ? nombreEmpresa(datos, empresaId) : ""),
  );
  if (!datos) return null;
  const empresa = nombreEmpresa(datos, empresaId);
  const sinPaso = quedaSinPaso(datos, oportunidadId || null);

  return (
    <Formulario
      textoEnviar="Registrar"
      deshabilitado={!empresaId || !actividad.resumen.trim() || (conSiguiente && !borradorValido(siguiente))}
      onSubmit={() => {
        registrarActividad(
          {
            ...actividad,
            resumen: actividad.resumen.trim(),
            empresaId,
            oportunidadId,
          },
          conSiguiente ? aTareaInput(siguiente, empresaId, oportunidadId || null) : undefined,
        );
        avisar(conSiguiente ? "Actividad registrada y siguiente tarea creada" : "Actividad registrada");
        onListo();
      }}
    >
      <SelectorEmpresa
        datos={datos}
        valor={empresaId}
        incluirDescartadas
        onCambio={(id) => {
          setEmpresaId(id);
          setOportunidadId("");
          setActividad({ ...actividad, contactoId: contactoPorDefecto(datos, id, null) });
          if (!siguiente.tituloEditado) setSiguiente({ ...siguiente, titulo: tituloSugerido(siguiente.tipo, nombreEmpresa(datos, id)) });
        }}
      />
      <SelectorOportunidad
        datos={datos}
        empresaId={empresaId}
        valor={oportunidadId}
        onCambio={(id) => {
          setOportunidadId(id);
          if (quedaSinPaso(datos, id || null)) setConSiguiente(true);
        }}
      />
      <CamposActividad datos={datos} empresaId={empresaId} valor={actividad} onCambio={setActividad} />
      <Seccion titulo={<Interruptor activo={conSiguiente} onCambio={setConSiguiente}>Crear siguiente tarea</Interruptor>}>
        {conSiguiente ? (
          <CamposTarea valor={siguiente} onCambio={setSiguiente} empresa={empresa} />
        ) : (
          sinPaso && <AvisoSinPaso />
        )}
      </Seccion>
    </Formulario>
  );
}

function AvisoSinPaso() {
  return (
    <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
      Esta oportunidad no tiene otra tarea pendiente. Sin una siguiente tarea aparecerá en
      “Oportunidades sin próximo paso”.
    </p>
  );
}

// ─── Completar tarea ──────────────────────────────────────────────────────

const ACTIVIDAD_POR_TAREA: Record<TipoTarea, TipoActividad> = {
  "enviar propuesta": "correo",
  seguimiento: "correo",
  llamada: "llamada",
  "buscar contacto": "nota",
  "preparar diagnóstico": "nota",
};

/** Tipo de la siguiente tarea según lo que se acaba de hacer. */
const SIGUIENTE_POR_TAREA: Record<TipoTarea, TipoTarea> = {
  "enviar propuesta": "seguimiento",
  seguimiento: "seguimiento",
  llamada: "seguimiento",
  "buscar contacto": "seguimiento",
  "preparar diagnóstico": "llamada",
};

export function FormCompletarTarea({ tareaId, onListo }: AlListo & { tareaId: string }) {
  const datos = useDatos();
  const { avisar } = usePanel();
  const tarea: Tarea | undefined = datos?.tareas.find((t) => t.id === tareaId);
  const empresa = datos && tarea ? nombreEmpresa(datos, tarea.empresaId) : "";
  const sinPaso = Boolean(datos && tarea && quedaSinPaso(datos, tarea.oportunidadId, tarea.id));

  const [conActividad, setConActividad] = useState(tarea?.tipo !== "buscar contacto");
  const [actividad, setActividad] = useState<BorradorActividad>(() => ({
    tipo: tarea ? ACTIVIDAD_POR_TAREA[tarea.tipo] : "nota",
    fecha: HOY,
    resumen: "",
    contactoId: datos && tarea ? contactoPorDefecto(datos, tarea.empresaId, tarea.oportunidadId) : "",
  }));
  const [conSiguiente, setConSiguiente] = useState(sinPaso);
  const [siguiente, setSiguiente] = useState(() =>
    borradorTarea(empresa, {
      tipo: tarea ? SIGUIENTE_POR_TAREA[tarea.tipo] : "seguimiento",
      prioridad: tarea?.prioridad,
    }),
  );

  if (!datos) return null;
  if (!tarea || tarea.estado !== "Pendiente") {
    return <p className="text-sm text-zinc-600">Esta tarea ya no está pendiente.</p>;
  }

  const relacionado = tarea.oportunidadId
    ? datos.oportunidades.find((o) => o.id === tarea.oportunidadId)?.nombre
    : empresa;

  return (
    <Formulario
      textoEnviar="Completar tarea"
      deshabilitado={(conActividad && !actividad.resumen.trim()) || (conSiguiente && !borradorValido(siguiente))}
      onSubmit={() => {
        const antes = instantanea();
        completarTarea(tarea.id, {
          actividad: conActividad
            ? {
                ...actividad,
                resumen: actividad.resumen.trim(),
                empresaId: tarea.empresaId,
                oportunidadId: tarea.oportunidadId ?? "",
              }
            : undefined,
          siguiente: conSiguiente ? aTareaInput(siguiente, tarea.empresaId, tarea.oportunidadId) : undefined,
        });
        avisar(`Completada: ${tituloLegible(tarea.titulo)}`, antes);
        onListo();
      }}
    >
      <div className="rounded-lg bg-zinc-50 px-4 py-3">
        <p className="font-medium text-zinc-900">{tituloLegible(tarea.titulo)}</p>
        <p className="text-sm text-zinc-600">
          {capitalizar(tarea.tipo)} · {relacionado}
        </p>
      </div>

      <Seccion titulo={<Interruptor activo={conActividad} onCambio={setConActividad}>Registrar actividad</Interruptor>}>
        {conActividad ? (
          <CamposActividad datos={datos} empresaId={tarea.empresaId} valor={actividad} onCambio={setActividad} />
        ) : (
          <p className="text-sm text-zinc-500">Solo se marcará como hecha.</p>
        )}
      </Seccion>

      <Seccion titulo={<Interruptor activo={conSiguiente} onCambio={setConSiguiente}>Crear siguiente tarea</Interruptor>}>
        {conSiguiente ? (
          <CamposTarea valor={siguiente} onCambio={setSiguiente} empresa={empresa} />
        ) : sinPaso ? (
          <AvisoSinPaso />
        ) : (
          <p className="text-sm text-zinc-500">No se creará otra tarea.</p>
        )}
      </Seccion>
    </Formulario>
  );
}

// ─── Agregar contacto ─────────────────────────────────────────────────────

export function FormAgregarContacto({ empresaId, onListo }: AlListo & { empresaId: string }) {
  const datos = useDatos();
  const { avisar } = usePanel();
  const [c, setC] = useState({ nombre: "", puesto: "", correo: "", telefono: "", linkedin: "" });
  if (!datos) return null;
  const empresa = datos.empresas.find((e) => e.id === empresaId);
  if (!empresa) return <p className="text-sm text-zinc-600">No se encontró la empresa.</p>;
  const set = (parcial: Partial<typeof c>) => setC({ ...c, ...parcial });
  const pendienteBuscar = datos.tareas.some(
    (t) => t.empresaId === empresaId && t.tipo === "buscar contacto" && t.estado === "Pendiente",
  );

  return (
    <Formulario
      textoEnviar="Agregar contacto"
      deshabilitado={!c.nombre.trim()}
      onSubmit={() => {
        const antes = instantanea();
        crearContacto({
          empresaId,
          nombre: c.nombre.trim(),
          puesto: c.puesto.trim(),
          correo: c.correo.trim(),
          telefono: c.telefono.trim(),
          linkedin: c.linkedin.trim(),
        });
        avisar(`${c.nombre.trim()} agregado a ${empresa.nombre}`, antes);
        onListo();
      }}
    >
      <p className="text-sm text-zinc-600">
        Empresa: <span className="font-medium text-zinc-900">{empresa.nombre}</span>
        {empresa.estado === "Identificada" && " · pasará a Con contacto"}
        {pendienteBuscar && " · la tarea “Buscar contacto” se marcará como hecha"}
      </p>
      <Campo etiqueta="Nombre">
        <input required autoFocus className={claseCampo} value={c.nombre} onChange={(e) => set({ nombre: e.target.value })} />
      </Campo>
      <Campo etiqueta="Puesto">
        <input className={claseCampo} placeholder="Ej. Head of Product" value={c.puesto} onChange={(e) => set({ puesto: e.target.value })} />
      </Campo>
      <Campo etiqueta="Correo">
        <input type="email" className={claseCampo} value={c.correo} onChange={(e) => set({ correo: e.target.value })} />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Teléfono">
          <input type="tel" className={claseCampo} value={c.telefono} onChange={(e) => set({ telefono: e.target.value })} />
        </Campo>
        <Campo etiqueta="LinkedIn">
          <input className={claseCampo} placeholder="linkedin.com/in/…" value={c.linkedin} onChange={(e) => set({ linkedin: e.target.value })} />
        </Campo>
      </div>
    </Formulario>
  );
}

// ─── Nueva empresa ────────────────────────────────────────────────────────

export function FormNuevaEmpresa({ onListo }: AlListo) {
  const datos = useDatos();
  const { avisar } = usePanel();
  const [e, setE] = useState({
    nombre: "",
    sitioWeb: "",
    industria: "",
    tamano: "",
    pais: "MX",
    fuente: config.fuentes[0] as Fuente,
    porQueEncaja: "",
    senalDeCompra: "",
  });
  const idDuplicado = useId();
  const idSitioDuplicado = useId();
  const idIndustrias = useId();
  if (!datos) return null;
  const set = (parcial: Partial<typeof e>) => setE({ ...e, ...parcial });
  const duplicada = datos.empresas.find(
    (x) => x.nombre.trim().toLowerCase() === e.nombre.trim().toLowerCase() && e.nombre.trim() !== "",
  );
  const sitioDuplicado = dominio(e.sitioWeb)
    ? datos.empresas.find((x) => dominio(x.sitioWeb) === dominio(e.sitioWeb))
    : undefined;
  const industrias = [...new Set(datos.empresas.map((x) => x.industria).filter(Boolean))].sort();

  return (
    <Formulario
      textoEnviar="Crear empresa"
      deshabilitado={!e.nombre.trim() || !dominio(e.sitioWeb) || Boolean(duplicada) || Boolean(sitioDuplicado)}
      onSubmit={() => {
        crearEmpresa({
          ...e,
          nombre: e.nombre.trim(),
          sitioWeb: dominio(e.sitioWeb),
          industria: e.industria.trim(),
          porQueEncaja: e.porQueEncaja.trim(),
          senalDeCompra: e.senalDeCompra.trim() || null,
        });
        avisar(`${e.nombre.trim()} agregada como Identificada`);
        onListo();
      }}
    >
      <p className="text-sm text-zinc-500">Solo nombre y sitio web son obligatorios. Lo demás puedes completarlo después.</p>
      <Campo etiqueta="Nombre">
        <input
          required
          autoFocus
          aria-describedby={duplicada ? idDuplicado : undefined}
          className={claseCampo}
          value={e.nombre}
          onChange={(ev) => set({ nombre: ev.target.value })}
        />
        {duplicada && (
          <span id={idDuplicado} className="block text-xs text-red-700">
            Ya existe una empresa con ese nombre.
          </span>
        )}
      </Campo>
      <Campo etiqueta="Sitio web">
        <input
          required
          inputMode="url"
          aria-describedby={sitioDuplicado ? idSitioDuplicado : undefined}
          className={claseCampo}
          placeholder="empresa.mx"
          value={e.sitioWeb}
          onChange={(ev) => set({ sitioWeb: ev.target.value })}
        />
        {sitioDuplicado && (
          <span id={idSitioDuplicado} className="block text-xs text-red-700">
            Ese sitio ya está registrado en {sitioDuplicado.nombre}.
          </span>
        )}
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Industria (opcional)">
          <input
            list={idIndustrias}
            className={claseCampo}
            placeholder="Ej. Fintech"
            value={e.industria}
            onChange={(ev) => set({ industria: ev.target.value })}
          />
          <datalist id={idIndustrias}>
            {industrias.map((i) => (
              <option key={i} value={i} />
            ))}
          </datalist>
        </Campo>
        <Campo etiqueta="Tamaño (opcional)">
          <select className={claseCampo} value={e.tamano} onChange={(ev) => set({ tamano: ev.target.value })}>
            <option value="">Sin definir</option>
            {TAMANOS.map((t) => (
              <option key={t} value={t}>
                {t} personas
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="País (opcional)">
          <select className={claseCampo} value={e.pais} onChange={(ev) => set({ pais: ev.target.value })}>
            {Object.entries(PAISES).map(([codigo, nombre]) => (
              <option key={codigo} value={codigo}>
                {nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Fuente (opcional)">
          <select className={claseCampo} value={e.fuente} onChange={(ev) => set({ fuente: ev.target.value as Fuente })}>
            {config.fuentes.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </Campo>
      </div>
      <Campo etiqueta="Por qué encaja (opcional)">
        <textarea
          rows={2}
          className={claseCampo}
          placeholder="Ej. Equipo de developers sin diseñador."
          value={e.porQueEncaja}
          onChange={(ev) => set({ porQueEncaja: ev.target.value })}
        />
      </Campo>
      <Campo etiqueta="Señal de compra (opcional)">
        <input className={claseCampo} placeholder="Ej. Levantó ronda" value={e.senalDeCompra} onChange={(ev) => set({ senalDeCompra: ev.target.value })} />
      </Campo>
    </Formulario>
  );
}

// ─── Nueva oportunidad ────────────────────────────────────────────────────

const CONTACTO_NUEVO = "__nuevo__";

export function FormNuevaOportunidad({ empresaId: empresaInicial, onListo }: AlListo & { empresaId?: string }) {
  const datos = useDatos();
  const { avisar } = usePanel();
  const [modoEmpresa, setModoEmpresa] = useState<"existente" | "nueva">("existente");
  const [empresaId, setEmpresaId] = useState(empresaInicial ?? "");
  const [nuevaEmpresa, setNuevaEmpresa] = useState({ nombre: "", sitioWeb: "" });
  const [nuevoContacto, setNuevoContacto] = useState({ nombre: "", puesto: "", correo: "" });
  const [o, setO] = useState(() => {
    const inicial = datos?.empresas.find((e) => e.id === empresaInicial);
    return {
      contactoId: (datos && contactoPorDefecto(datos, empresaInicial ?? "", null)) || CONTACTO_NUEVO,
      servicio: config.servicios[0] as Servicio,
      valor: "",
      etapa: config.etapas[0] as EtapaAbierta,
      fuente: inicial?.fuente ?? (config.fuentes[0] as Fuente),
      fechaCierreEstimada: "",
    };
  });
  const [paso, setPaso] = useState(() => borradorTarea(datos ? nombreEmpresa(datos, empresaId) : ""));
  const idDuplicada = useId();
  if (!datos) return null;
  const set = (parcial: Partial<typeof o>) => setO({ ...o, ...parcial });
  const esNueva = modoEmpresa === "nueva";
  const empresa = esNueva ? undefined : datos.empresas.find((e) => e.id === empresaId);
  const nombreNueva = nuevaEmpresa.nombre.trim();
  const duplicada = esNueva
    ? datos.empresas.find((x) => nombreNueva !== "" && x.nombre.trim().toLowerCase() === nombreNueva.toLowerCase())
    : undefined;
  const nombreParaTitulo = esNueva ? nombreNueva : (empresa?.nombre ?? "");
  const contactos = empresa ? datos.contactos.filter((c) => c.empresaId === empresa.id) : [];
  // Con empresa nueva, o sin contactos registrados, el contacto se captura aquí mismo.
  const capturaContacto = esNueva || (empresa !== undefined && (contactos.length === 0 || o.contactoId === CONTACTO_NUEVO));
  const valor = Number(o.valor);
  const empresaLista = esNueva ? nombreNueva !== "" && !duplicada : Boolean(empresa);
  const contactoListo = capturaContacto ? nuevoContacto.nombre.trim() !== "" : Boolean(o.contactoId);

  function renombrarPaso(nombre: string) {
    if (!paso.tituloEditado) setPaso({ ...paso, titulo: tituloSugerido(paso.tipo, nombre) });
  }

  return (
    <Formulario
      textoEnviar="Crear oportunidad"
      deshabilitado={!empresaLista || !contactoListo || !(valor > 0) || !borradorValido(paso)}
      onSubmit={() => {
        if (!empresaLista || !contactoListo) return;
        const antes = instantanea();
        const idEmpresa = esNueva
          ? crearEmpresa({
              nombre: nombreNueva,
              sitioWeb: dominio(nuevaEmpresa.sitioWeb),
              industria: "",
              tamano: "",
              fuente: o.fuente,
              porQueEncaja: "",
              senalDeCompra: null,
            })
          : empresaId;
        const idContacto = capturaContacto
          ? crearContacto({
              empresaId: idEmpresa,
              nombre: nuevoContacto.nombre.trim(),
              puesto: nuevoContacto.puesto.trim(),
              correo: nuevoContacto.correo.trim(),
              telefono: "",
              linkedin: "",
            })
          : o.contactoId;
        crearOportunidad(
          {
            empresaId: idEmpresa,
            contactoId: idContacto,
            servicio: o.servicio,
            valor,
            etapa: o.etapa,
            fuente: o.fuente,
            fechaCierreEstimada: o.fechaCierreEstimada || null,
          },
          {
            titulo: paso.titulo.trim(),
            tipo: paso.tipo,
            vencimiento: paso.vencimiento,
            hora: paso.hora || null,
            prioridad: paso.prioridad,
          },
        );
        avisar(`Oportunidad creada: ${o.servicio} · ${nombreParaTitulo} en ${o.etapa}`, antes);
        onListo();
      }}
    >
      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-medium text-zinc-700">Empresa</legend>
        <div className="flex gap-4 text-sm text-zinc-800">
          {(
            [
              ["existente", "Existente"],
              ["nueva", "Nueva"],
            ] as const
          ).map(([v, etiqueta]) => (
            <label key={v} className="flex items-center gap-2">
              <input
                type="radio"
                name="modo-empresa"
                checked={modoEmpresa === v}
                onChange={() => {
                  setModoEmpresa(v);
                  renombrarPaso(v === "nueva" ? nombreNueva : nombreEmpresa(datos, empresaId));
                }}
                className="size-4 accent-indigo-600"
              />
              {etiqueta}
            </label>
          ))}
        </div>
        {esNueva ? (
          <div className="grid grid-cols-2 gap-3">
            <Campo etiqueta="Nombre">
              <input
                required
                autoFocus
                aria-describedby={duplicada ? idDuplicada : undefined}
                className={claseCampo}
                value={nuevaEmpresa.nombre}
                onChange={(e) => {
                  setNuevaEmpresa({ ...nuevaEmpresa, nombre: e.target.value });
                  renombrarPaso(e.target.value.trim());
                }}
              />
              {duplicada && (
                <span id={idDuplicada} className="block text-xs text-red-700">
                  Ya existe. Elige “Existente”.
                </span>
              )}
            </Campo>
            <Campo etiqueta="Sitio web (opcional)">
              <input
                inputMode="url"
                placeholder="empresa.mx"
                className={claseCampo}
                value={nuevaEmpresa.sitioWeb}
                onChange={(e) => setNuevaEmpresa({ ...nuevaEmpresa, sitioWeb: e.target.value })}
              />
            </Campo>
          </div>
        ) : (
          <SelectorEmpresaSinEtiqueta
            datos={datos}
            valor={empresaId}
            onCambio={(id) => {
              setEmpresaId(id);
              const elegida = datos.empresas.find((e) => e.id === id);
              set({
                contactoId: contactoPorDefecto(datos, id, null) || CONTACTO_NUEVO,
                fuente: elegida?.fuente ?? o.fuente,
              });
              renombrarPaso(nombreEmpresa(datos, id));
            }}
          />
        )}
      </fieldset>

      {(esNueva || empresa) && (
        <>
          {!esNueva && contactos.length > 0 && (
            <Campo etiqueta="Contacto">
              <select
                required
                className={claseCampo}
                value={o.contactoId}
                onChange={(e) => set({ contactoId: e.target.value })}
              >
                {contactos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} · {c.puesto}
                  </option>
                ))}
                <option value={CONTACTO_NUEVO}>+ Nuevo contacto…</option>
              </select>
            </Campo>
          )}
          {capturaContacto && (
            <Seccion titulo="Contacto nuevo">
              {!esNueva && contactos.length === 0 && (
                <p className="text-sm text-zinc-500">
                  {empresa?.nombre} no tiene contactos. Agrega a la persona con quien vas a hablar.
                </p>
              )}
              <Campo etiqueta="Nombre">
                <input
                  required
                  className={claseCampo}
                  value={nuevoContacto.nombre}
                  onChange={(e) => setNuevoContacto({ ...nuevoContacto, nombre: e.target.value })}
                />
              </Campo>
              <div className="grid grid-cols-2 gap-3">
                <Campo etiqueta="Puesto (opcional)">
                  <input
                    className={claseCampo}
                    value={nuevoContacto.puesto}
                    onChange={(e) => setNuevoContacto({ ...nuevoContacto, puesto: e.target.value })}
                  />
                </Campo>
                <Campo etiqueta="Correo (opcional)">
                  <input
                    type="email"
                    className={claseCampo}
                    value={nuevoContacto.correo}
                    onChange={(e) => setNuevoContacto({ ...nuevoContacto, correo: e.target.value })}
                  />
                </Campo>
              </div>
            </Seccion>
          )}
        </>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Servicio">
          <select className={claseCampo} value={o.servicio} onChange={(e) => set({ servicio: e.target.value as Servicio })}>
            {config.servicios.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Valor (MXN)">
          <input
            required
            type="number"
            min={1}
            step={1000}
            inputMode="numeric"
            className={claseCampo}
            value={o.valor}
            onChange={(e) => set({ valor: e.target.value })}
          />
        </Campo>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Etapa" ayuda={`Probabilidad ${config.probabilidadPorEtapa[o.etapa]}%`}>
          <select className={claseCampo} value={o.etapa} onChange={(e) => set({ etapa: e.target.value as EtapaAbierta })}>
            {config.etapas.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta="Fuente">
          <select className={claseCampo} value={o.fuente} onChange={(e) => set({ fuente: e.target.value as Fuente })}>
            {config.fuentes.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </Campo>
      </div>
      <Campo etiqueta="Cierre estimado (opcional)">
        <input
          type="date"
          min={HOY}
          className={claseCampo}
          value={o.fechaCierreEstimada}
          onChange={(e) => set({ fechaCierreEstimada: e.target.value })}
        />
      </Campo>
      <Seccion titulo="Próximo paso (obligatorio)">
        <p className="text-sm text-zinc-500">Toda oportunidad abierta necesita una tarea pendiente.</p>
        <CamposTarea valor={paso} onCambio={setPaso} empresa={nombreParaTitulo} />
      </Seccion>
    </Formulario>
  );
}
