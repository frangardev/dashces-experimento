"use client";

// Editar una oportunidad abierta: datos generales y propuesta.
import { useState, type FormEvent } from "react";
import { Button, Drawer, Input, Select } from "@dashces/ui";
import type { DatosCrm } from "@/lib/estado";
import type { CambiosOportunidad } from "@/lib/oportunidad";
import type { Fuente, Oportunidad, Servicio } from "@/lib/tipos";
import { opcionesContacto, opcionesFuente, opcionesServicio } from "@/components/opciones";

interface Props {
  oportunidad: Oportunidad | null;
  datos: DatosCrm;
  /** Al abrir, enfoca la sección de propuesta. */
  enfocarPropuesta?: boolean;
  alCerrar: () => void;
  alGuardar: (o: Oportunidad, cambios: CambiosOportunidad) => void;
}

const ID_FORM = "form-editar-oportunidad";

function monto(valor: FormDataEntryValue | null): number {
  return Number(String(valor ?? "").replace(/[^\d.]/g, ""));
}

export function PanelEditar({ oportunidad, datos, enfocarPropuesta, alCerrar, alGuardar }: Props) {
  return (
    <Drawer
      open={oportunidad !== null}
      onOpenChange={(a) => {
        if (!a) alCerrar();
      }}
      title="Editar oportunidad"
      description="Los cambios se guardan en este navegador."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Guardar cambios
          </Button>
        </div>
      }
    >
      {oportunidad && (
        <Formulario
          key={oportunidad.id}
          oportunidad={oportunidad}
          datos={datos}
          enfocarPropuesta={enfocarPropuesta}
          alGuardar={alGuardar}
        />
      )}
    </Drawer>
  );
}

function Formulario({
  oportunidad: o,
  datos,
  enfocarPropuesta,
  alGuardar,
}: Omit<Props, "oportunidad" | "alCerrar"> & { oportunidad: Oportunidad }) {
  const [errores, setErrores] = useState<Record<string, string>>({});
  const contactos = opcionesContacto(datos, o.empresaId);

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const leer = (campo: string) => String(f.get(campo) ?? "").trim();

    const nombre = leer("nombre");
    const valor = monto(f.get("valor"));
    const probabilidad = Number(leer("probabilidad"));
    const enlace = leer("enlace");
    const fechaEnvio = leer("fechaEnvio");
    const montoTexto = leer("monto");
    const montoPropuesta = monto(montoTexto);
    const hayPropuesta = Boolean(enlace || fechaEnvio || montoTexto);

    const nuevos: Record<string, string> = {};
    if (!nombre) nuevos.nombre = "Escribe un nombre";
    if (!valor || valor <= 0) nuevos.valor = "Escribe el valor, mayor a $0";
    if (!Number.isInteger(probabilidad) || probabilidad < 0 || probabilidad > 100) {
      nuevos.probabilidad = "Escribe un número entre 0 y 100";
    }
    if (hayPropuesta && !fechaEnvio) nuevos.fechaEnvio = "Elige cuándo la enviaste";
    if (hayPropuesta && (!montoPropuesta || montoPropuesta <= 0)) nuevos.monto = "Escribe el monto cotizado";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;

    alGuardar(o, {
      nombre,
      valor,
      probabilidad,
      fechaCierreEstimada: leer("cierre") || null,
      servicio: leer("servicio") as Servicio,
      fuente: leer("fuente") as Fuente,
      contactoId: leer("contactoId") || o.contactoId,
      responsable: leer("responsable") || o.responsable,
      propuesta: hayPropuesta ? { enlace, fechaEnvio, monto: montoPropuesta } : null,
    });
  }

  return (
    <form id={ID_FORM} onSubmit={guardar} className="flex flex-col gap-6" noValidate>
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 text-label-strong text-text">Oportunidad</legend>
        <Input label="Nombre" name="nombre" defaultValue={o.nombre} error={errores.nombre} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Valor"
            name="valor"
            inputMode="decimal"
            defaultValue={String(o.valor)}
            hint="Sin IVA, en pesos"
            error={errores.valor}
          />
          <Input
            label="Probabilidad (%)"
            name="probabilidad"
            inputMode="numeric"
            defaultValue={String(o.probabilidad)}
            hint="Cambia sola al mover de etapa"
            error={errores.probabilidad}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Cierre estimado" name="cierre" type="date" defaultValue={o.fechaCierreEstimada ?? ""} />
          <Input label="Responsable" name="responsable" defaultValue={o.responsable} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Servicio" name="servicio" options={opcionesServicio} defaultValue={o.servicio} />
          <Select label="Fuente" name="fuente" options={opcionesFuente} defaultValue={o.fuente} />
        </div>
        {contactos.length > 0 && (
          <Select
            label="Contacto principal"
            name="contactoId"
            options={contactos}
            defaultValue={contactos.some((c) => c.value === o.contactoId) ? o.contactoId : contactos[0].value}
          />
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 text-label-strong text-text">Propuesta</legend>
        <Input
          label="Archivo o enlace"
          name="enlace"
          type="url"
          autoFocus={enfocarPropuesta}
          defaultValue={o.propuesta?.enlace ?? ""}
          placeholder="https://"
          hint="Déjalo todo vacío si aún no la envías."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Fecha de envío"
            name="fechaEnvio"
            type="date"
            defaultValue={o.propuesta?.fechaEnvio ?? ""}
            error={errores.fechaEnvio}
          />
          <Input
            label="Monto"
            name="monto"
            inputMode="decimal"
            defaultValue={o.propuesta ? String(o.propuesta.monto) : ""}
            error={errores.monto}
          />
        </div>
      </fieldset>
    </form>
  );
}
