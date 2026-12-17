"use client";

import { useState, type FormEvent } from "react";
import { Button, Drawer, Input, Select, Textarea, useToast } from "@dashces/ui";
import { config } from "@/lib/datos";
import { useCrm, useDatosCrm } from "@/lib/estado";
import { contactosDeEmpresa, editarOportunidad } from "@/lib/crm";
import type { Fuente, Oportunidad, Servicio } from "@/lib/tipos";

const ID_FORM = "editar-oportunidad";

interface Props {
  /** Oportunidad a editar; null cierra el panel. */
  oportunidad: Oportunidad | null;
  onCerrar: () => void;
}

export function EditarOportunidad({ oportunidad, onCerrar }: Props) {
  return (
    <Drawer
      open={oportunidad !== null}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title="Editar oportunidad"
      description={oportunidad?.nombre}
      footer={
        <>
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Guardar
          </Button>
        </>
      }
    >
      {oportunidad && <Formulario key={oportunidad.id} oportunidad={oportunidad} onListo={onCerrar} />}
    </Drawer>
  );
}

function Formulario({ oportunidad: o, onListo }: { oportunidad: Oportunidad; onListo: () => void }) {
  const datos = useDatosCrm();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();

  const [nombre, setNombre] = useState(o.nombre);
  const [contactoId, setContactoId] = useState(o.contactoId);
  const [servicio, setServicio] = useState<Servicio>(o.servicio);
  const [fuente, setFuente] = useState<Fuente>(o.fuente);
  const [valor, setValor] = useState(String(o.valor));
  const [probabilidad, setProbabilidad] = useState(String(o.probabilidad));
  const [cierre, setCierre] = useState(o.fechaCierreEstimada ?? "");
  const [responsable, setResponsable] = useState(o.responsable);
  const [enlace, setEnlace] = useState(o.propuesta?.enlace ?? "");
  const [fechaEnvio, setFechaEnvio] = useState(o.propuesta?.fechaEnvio ?? "");
  const [montoPropuesta, setMontoPropuesta] = useState(o.propuesta ? String(o.propuesta.monto) : "");
  const [notas, setNotas] = useState(o.notas ?? "");
  const [enviado, setEnviado] = useState(false);

  const contactos = contactosDeEmpresa(datos, o.empresaId).map((c) => ({
    value: c.id,
    label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre,
  }));
  const monto = Number(valor);
  const prob = Number(probabilidad);
  const montoProp = Number(montoPropuesta);
  const hayPropuesta = Boolean(enlace.trim() || fechaEnvio || montoPropuesta);

  const errores = {
    nombre: nombre.trim() ? undefined : "Escribe el nombre de la oportunidad",
    valor: valor && monto > 0 ? undefined : "Escribe un monto mayor a $0",
    probabilidad:
      probabilidad !== "" && Number.isInteger(prob) && prob >= 0 && prob <= 100
        ? undefined
        : "Escribe un número entero de 0 a 100",
    responsable: responsable.trim() ? undefined : "Escribe quién la lleva",
    enlace: !hayPropuesta || enlace.trim() ? undefined : "Escribe el enlace o el nombre del archivo",
    fechaEnvio: !hayPropuesta || fechaEnvio ? undefined : "Elige la fecha de envío",
    montoPropuesta: !hayPropuesta || (montoPropuesta && montoProp > 0) ? undefined : "Escribe un monto mayor a $0",
  };
  const e = (campo: keyof typeof errores) => (enviado ? errores[campo] : undefined);

  const guardar = (ev: FormEvent) => {
    ev.preventDefault();
    setEnviado(true);
    if (Object.values(errores).some(Boolean)) return;
    const previo = datos;
    actualizar((d) =>
      editarOportunidad(d, o.id, {
        nombre: nombre.trim(),
        contactoId,
        servicio,
        fuente,
        valor: monto,
        probabilidad: prob,
        fechaCierreEstimada: cierre || null,
        responsable: responsable.trim(),
        propuesta: hayPropuesta ? { enlace: enlace.trim(), fechaEnvio, monto: montoProp } : null,
        notas: notas.trim(),
      }),
    );
    toast({
      title: "Oportunidad actualizada",
      description: nombre.trim(),
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  const porDefecto = o.etapa in config.probabilidadPorEtapa
    ? config.probabilidadPorEtapa[o.etapa as keyof typeof config.probabilidadPorEtapa]
    : undefined;

  return (
    <form id={ID_FORM} noValidate onSubmit={guardar} className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-4">
        <legend className="sr-only">Datos de la oportunidad</legend>
        <Input label="Nombre" value={nombre} onChange={(ev) => setNombre(ev.target.value)} error={e("nombre")} />
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Valor"
            type="number"
            min={0}
            inputMode="numeric"
            hint="En MXN, sin IVA"
            value={valor}
            onChange={(ev) => setValor(ev.target.value)}
            error={e("valor")}
          />
          <Input
            label="Probabilidad (%)"
            type="number"
            min={0}
            max={100}
            inputMode="numeric"
            hint={porDefecto !== undefined ? `${porDefecto}% por defecto en ${o.etapa}` : undefined}
            value={probabilidad}
            onChange={(ev) => setProbabilidad(ev.target.value)}
            error={e("probabilidad")}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Cierre estimado" type="date" hint="Opcional" value={cierre} onChange={(ev) => setCierre(ev.target.value)} />
          <Input label="Responsable" value={responsable} onChange={(ev) => setResponsable(ev.target.value)} error={e("responsable")} />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Select
            label="Servicio"
            options={config.servicios.map((s) => ({ value: s, label: s }))}
            value={servicio}
            onChange={(ev) => setServicio(ev.target.value as Servicio)}
          />
          <Select
            label="Fuente"
            options={config.fuentes.map((f) => ({ value: f, label: f }))}
            value={fuente}
            onChange={(ev) => setFuente(ev.target.value as Fuente)}
          />
        </div>
        <Select
          label="Contacto principal"
          options={contactos}
          placeholder={contactos.length ? undefined : "La empresa no tiene contactos"}
          value={contactoId}
          onChange={(ev) => setContactoId(ev.target.value)}
          disabled={contactos.length === 0}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 text-label-strong text-text">Propuesta</legend>
        <Input
          label="Archivo o enlace"
          hint="Opcional · deja los tres campos vacíos si aún no hay propuesta"
          placeholder="https://… o propuesta-nova.pdf"
          value={enlace}
          onChange={(ev) => setEnlace(ev.target.value)}
          error={e("enlace")}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Input label="Fecha de envío" type="date" value={fechaEnvio} onChange={(ev) => setFechaEnvio(ev.target.value)} error={e("fechaEnvio")} />
          <Input
            label="Monto de la propuesta"
            type="number"
            min={0}
            inputMode="numeric"
            hint="En MXN, sin IVA"
            value={montoPropuesta}
            onChange={(ev) => setMontoPropuesta(ev.target.value)}
            error={e("montoPropuesta")}
          />
        </div>
      </fieldset>

      <Textarea label="Notas" hint="Opcional · contexto que no es una actividad" rows={5} value={notas} onChange={(ev) => setNotas(ev.target.value)} />
    </form>
  );
}
