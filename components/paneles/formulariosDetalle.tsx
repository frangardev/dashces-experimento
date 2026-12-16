"use client";

// Formularios del detalle de una oportunidad: editar sus datos (incluida la
// propuesta y las notas) y registrar una actividad con su contacto.

import { useId, useState, type FormEvent } from "react";
import { Input, Select, Textarea, formatAmount, useToast } from "@dashces/ui";
import { useCrm, useDatos, type EdicionOportunidad } from "@/lib/crm";
import type { Fuente, Servicio, TipoActividad } from "@/lib/tipos";
import { opciones } from "./campos";
import type { PropsFormulario } from "./formularios";

const claseFormulario = "flex flex-col gap-4";

function etiquetaContacto(c: { nombre: string; puesto: string }): string {
  return c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre;
}

// ---------------------------------------------------------------------------
// Editar oportunidad

type ErroresEdicion = Partial<Record<"valor" | "probabilidad" | "responsable" | "enlace" | "envio" | "monto", string>>;

export function FormEditarOportunidad({
  idFormulario,
  onListo,
  oportunidadId,
}: PropsFormulario & { oportunidadId: string }) {
  const { config, hoy, editarOportunidad, restaurarOportunidad } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const idResponsables = useId();
  const o = datos?.oportunidades.find((x) => x.id === oportunidadId);

  const [valor, setValor] = useState(String(o?.valor ?? ""));
  const [probabilidad, setProbabilidad] = useState(String(o?.probabilidad ?? ""));
  const [cierre, setCierre] = useState(o?.fechaCierreEstimada ?? "");
  const [responsable, setResponsable] = useState(o?.responsable ?? "");
  const [servicio, setServicio] = useState<Servicio>(o?.servicio ?? config.servicios[0]);
  const [fuente, setFuente] = useState<Fuente>(o?.fuente ?? config.fuentes[0]);
  const [contactoId, setContactoId] = useState(o?.contactoId ?? "");
  const [enlace, setEnlace] = useState(o?.propuesta?.enlace ?? "");
  const [envio, setEnvio] = useState(o?.propuesta?.fechaEnvio ?? "");
  const [monto, setMonto] = useState(o?.propuesta ? String(o.propuesta.monto) : "");
  const [notas, setNotas] = useState(o?.notas ?? "");
  const [errores, setErrores] = useState<ErroresEdicion>({});

  if (!datos || !o || o.estado !== "Abierta") {
    return <p className="text-body text-text-muted">Esta oportunidad ya no está abierta.</p>;
  }
  const oportunidad = o;
  const contactos = datos.contactos.filter((c) => c.empresaId === oportunidad.empresaId);
  const responsables = [...new Set(datos.oportunidades.map((x) => x.responsable).filter(Boolean))].sort();
  const porDefecto = config.probabilidadPorEtapa[oportunidad.etapa as keyof typeof config.probabilidadPorEtapa];

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const nValor = Number(valor);
    const nProb = Number(probabilidad);
    const nMonto = Number(monto);
    const conPropuesta = Boolean(enlace.trim() || envio || monto);
    const nuevosErrores: ErroresEdicion = {
      valor: valor && nValor > 0 ? undefined : "Escribe el valor estimado en pesos.",
      probabilidad:
        probabilidad !== "" && Number.isInteger(nProb) && nProb >= 0 && nProb <= 100
          ? undefined
          : "Escribe un número entero de 0 a 100.",
      responsable: responsable.trim() ? undefined : "Escribe quién lleva la oportunidad.",
      enlace: !conPropuesta || enlace.trim() ? undefined : "Pega el enlace o el nombre del archivo de la propuesta.",
      envio: !conPropuesta || envio ? undefined : "Elige cuándo la enviaste.",
      monto: !conPropuesta || (monto && nMonto > 0) ? undefined : "Escribe el monto cotizado en pesos.",
    };
    setErrores(nuevosErrores);
    if (Object.values(nuevosErrores).some(Boolean)) return;

    const cambios: EdicionOportunidad = {
      valor: nValor,
      probabilidad: nProb,
      fechaCierreEstimada: cierre || null,
      responsable: responsable.trim(),
      servicio,
      fuente,
      contactoId: contactoId || oportunidad.contactoId,
      propuesta: conPropuesta ? { enlace: enlace.trim(), fechaEnvio: envio, monto: nMonto } : null,
      notas: notas.trim(),
    };
    const previa = editarOportunidad(oportunidad.id, cambios);
    if (previa) {
      toast({
        title: "Cambios guardados",
        description: oportunidad.nombre,
        tone: "success",
        action: { label: "Deshacer", onClick: () => restaurarOportunidad(previa) },
      });
    }
    onListo();
  }

  return (
    <form id={idFormulario} className="flex flex-col gap-6" onSubmit={enviar} noValidate>
      <div className={claseFormulario}>
        <div className="grid grid-cols-2 gap-4">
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
          <Input
            label="Probabilidad (%)"
            type="number"
            min={0}
            max={100}
            step={5}
            hint={`Por defecto en ${oportunidad.etapa}: ${porDefecto}%.`}
            value={probabilidad}
            error={errores.probabilidad}
            onChange={(e) => setProbabilidad(e.target.value)}
          />
          <Input label="Cierre estimado" type="date" min={hoy} value={cierre} onChange={(e) => setCierre(e.target.value)} />
          <Input
            label="Responsable"
            list={idResponsables}
            value={responsable}
            error={errores.responsable}
            onChange={(e) => setResponsable(e.target.value)}
          />
          <datalist id={idResponsables}>
            {responsables.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
          <Select
            label="Servicio"
            options={opciones(config.servicios)}
            value={servicio}
            onChange={(e) => setServicio(e.target.value as Servicio)}
          />
          <Select
            label="Fuente"
            options={opciones(config.fuentes)}
            value={fuente}
            onChange={(e) => setFuente(e.target.value as Fuente)}
          />
        </div>
        {contactos.length > 0 && (
          <Select
            label="Contacto principal"
            options={contactos.map((c) => ({ value: c.id, label: etiquetaContacto(c) }))}
            value={contactoId}
            onChange={(e) => setContactoId(e.target.value)}
          />
        )}
      </div>

      <fieldset className="flex flex-col gap-4 border-t border-border pt-6">
        <legend className="text-label-strong text-text">Propuesta</legend>
        <p className="-mt-2 text-caption text-text-muted">
          Déjala vacía si aún no la envías.
          {oportunidad.propuesta ? " Borra los tres campos para quitarla." : ""}
        </p>
        <Input
          label="Archivo o enlace"
          placeholder="https://… o propuesta-nova.pdf"
          value={enlace}
          error={errores.enlace}
          onChange={(e) => setEnlace(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Fecha de envío"
            type="date"
            max={hoy}
            value={envio}
            error={errores.envio}
            onChange={(e) => setEnvio(e.target.value)}
          />
          <Input
            label="Monto (MXN)"
            type="number"
            min={0}
            step={1000}
            hint={monto && Number(monto) !== Number(valor) && Number(valor) > 0 ? `El valor estimado es ${formatAmount(Number(valor))}.` : undefined}
            value={monto}
            error={errores.monto}
            onChange={(e) => setMonto(e.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 border-t border-border pt-6">
        <legend className="sr-only">Notas</legend>
        <Textarea
          label="Notas"
          hint="Contexto que te sirva para la siguiente conversación."
          value={notas}
          onChange={(e) => setNotas(e.target.value)}
        />
      </fieldset>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Registrar actividad de la oportunidad

export function FormActividadOportunidad({
  idFormulario,
  onListo,
  oportunidadId,
}: PropsFormulario & { oportunidadId: string }) {
  const { config, hoy, registrarActividad } = useCrm();
  const datos = useDatos();
  const { toast } = useToast();
  const o = datos?.oportunidades.find((x) => x.id === oportunidadId);
  const contactos = datos?.contactos.filter((c) => c.empresaId === o?.empresaId) ?? [];
  const [tipo, setTipo] = useState<TipoActividad>("llamada");
  const [fecha, setFecha] = useState(hoy);
  const [contactoId, setContactoId] = useState(
    contactos.some((c) => c.id === o?.contactoId) ? (o?.contactoId ?? "") : (contactos[0]?.id ?? ""),
  );
  const [resumen, setResumen] = useState("");
  const [errores, setErrores] = useState<{ fecha?: string; resumen?: string }>({});

  if (!o) return <p className="text-body text-text-muted">No se encontró la oportunidad.</p>;
  const oportunidad = o;

  function enviar(evento: FormEvent) {
    evento.preventDefault();
    const nuevosErrores = {
      fecha: fecha && fecha <= hoy ? undefined : "Elige una fecha de hoy o anterior.",
      resumen: resumen.trim() ? undefined : "Escribe qué pasó en una frase.",
    };
    setErrores(nuevosErrores);
    if (nuevosErrores.fecha || nuevosErrores.resumen) return;
    registrarActividad({
      tipo,
      fecha,
      resumen: resumen.trim(),
      empresaId: oportunidad.empresaId,
      oportunidadId: oportunidad.id,
      contactoId: contactoId || null,
    });
    toast({ title: "Actividad registrada", description: resumen.trim(), tone: "success" });
    onListo();
  }

  return (
    <form id={idFormulario} className={claseFormulario} onSubmit={enviar} noValidate>
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Tipo"
          options={opciones(config.tiposActividad)}
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoActividad)}
        />
        <Input
          label="Fecha"
          type="date"
          max={hoy}
          value={fecha}
          error={errores.fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
      </div>
      <Select
        label="Contacto"
        options={
          contactos.length > 0
            ? contactos.map((c) => ({ value: c.id, label: etiquetaContacto(c) }))
            : [{ value: "", label: "La empresa no tiene contactos" }]
        }
        value={contactoId}
        disabled={contactos.length === 0}
        onChange={(e) => setContactoId(e.target.value)}
      />
      <Textarea
        label="Qué pasó"
        hint="Lo que acordaron y lo que sigue."
        autoFocus
        value={resumen}
        error={errores.resumen}
        onChange={(e) => setResumen(e.target.value)}
      />
    </form>
  );
}
