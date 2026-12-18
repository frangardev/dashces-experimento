"use client";

import { useState, type FormEvent } from "react";
import { Button, Drawer, Input, Select, type SelectOption } from "@dashces/ui";
import { config } from "@/lib/datos";
import type { DatosCRM } from "@/lib/estado";
import { HOY } from "@/lib/crm";
import { monto } from "@/lib/formato";
import type { CambiosOportunidad } from "@/lib/oportunidad";
import type { EtapaAbierta, Fuente, Oportunidad, Servicio } from "@/lib/tipos";

const ID_FORMULARIO = "formulario-editar-oportunidad";

const opcionesServicio: SelectOption[] = config.servicios.map((s) => ({ value: s, label: s }));
const opcionesFuente: SelectOption[] = config.fuentes.map((f) => ({ value: f, label: f }));

interface Props {
  abierto: boolean;
  datos: DatosCRM;
  oportunidad: Oportunidad;
  onCerrar: () => void;
  onGuardar: (cambios: CambiosOportunidad) => void;
}

/** Editar los datos de una oportunidad abierta: nombre, valor, probabilidad, fechas, responsable y propuesta. */
export function PanelEditar({ abierto, datos, oportunidad, onCerrar, onGuardar }: Props) {
  // Cambia en cada apertura para que el formulario arranque con los datos actuales.
  const [apertura, setApertura] = useState(0);
  const [estabaAbierto, setEstabaAbierto] = useState(abierto);
  if (abierto !== estabaAbierto) {
    setEstabaAbierto(abierto);
    if (abierto) setApertura((n) => n + 1);
  }

  return (
    <Drawer
      open={abierto}
      onOpenChange={(valor) => !valor && onCerrar()}
      title="Editar oportunidad"
      description={datos.empresas.find((e) => e.id === oportunidad.empresaId)?.nombre}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORMULARIO}>
            Guardar cambios
          </Button>
        </div>
      }
    >
      {abierto && <Formulario key={apertura} datos={datos} oportunidad={oportunidad} onGuardar={onGuardar} />}
    </Drawer>
  );
}

function aNumero(texto: string): number {
  return Number(texto.replace(/[$,%\s]/g, ""));
}

interface PropsFormulario {
  datos: DatosCRM;
  oportunidad: Oportunidad;
  onGuardar: (cambios: CambiosOportunidad) => void;
}

function Formulario({ datos, oportunidad: o, onGuardar }: PropsFormulario) {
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
  const [intentado, setIntentado] = useState(false);

  const defecto = config.probabilidadPorEtapa[o.etapa as EtapaAbierta];
  const valorNumero = aNumero(valor);
  const probabilidadNumero = aNumero(probabilidad);
  const montoNumero = aNumero(montoPropuesta);
  const hayPropuesta = Boolean(enlace.trim() || fechaEnvio || montoPropuesta.trim());

  const errores = {
    nombre: nombre.trim() ? undefined : "Escribe el nombre de la oportunidad",
    valor: valor.trim() && Number.isFinite(valorNumero) && valorNumero > 0 ? undefined : "Escribe un valor mayor a $0",
    probabilidad:
      probabilidad.trim() && Number.isInteger(probabilidadNumero) && probabilidadNumero >= 0 && probabilidadNumero <= 100
        ? undefined
        : "Escribe un número entero de 0 a 100",
    responsable: responsable.trim() ? undefined : "Escribe quién lleva la oportunidad",
    fechaEnvio: !hayPropuesta || fechaEnvio ? undefined : "Elige cuándo enviaste la propuesta",
    monto:
      !hayPropuesta || (montoPropuesta.trim() && Number.isFinite(montoNumero) && montoNumero > 0)
        ? undefined
        : "Escribe el monto de la propuesta, mayor a $0",
  };

  const opcionesContacto: SelectOption[] = [
    { value: "", label: "Sin contacto" },
    ...datos.contactos
      .filter((c) => c.empresaId === o.empresaId)
      .map((c) => ({ value: c.id, label: `${c.nombre} · ${c.puesto}` })),
  ];

  function guardar(evento: FormEvent) {
    evento.preventDefault();
    setIntentado(true);
    if (Object.values(errores).some(Boolean)) return;
    onGuardar({
      nombre: nombre.trim(),
      contactoId,
      servicio,
      fuente,
      valor: valorNumero,
      probabilidad: probabilidadNumero,
      fechaCierreEstimada: cierre || null,
      responsable: responsable.trim(),
      propuesta: hayPropuesta ? { enlace: enlace.trim(), fechaEnvio, monto: montoNumero } : null,
    });
  }

  return (
    <form id={ID_FORMULARIO} noValidate className="flex flex-col gap-6" onSubmit={guardar}>
      <section aria-labelledby="editar-datos" className="flex flex-col gap-4">
        <h3 id="editar-datos" className="text-body-strong text-text">
          Datos
        </h3>
        <Input
          label="Nombre"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          error={intentado ? errores.nombre : undefined}
        />
        <Select
          label="Contacto principal"
          options={opcionesContacto}
          value={contactoId}
          onChange={(e) => setContactoId(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Servicio"
            options={opcionesServicio}
            value={servicio}
            onChange={(e) => setServicio(e.target.value as Servicio)}
          />
          <Select
            label="Fuente"
            options={opcionesFuente}
            value={fuente}
            onChange={(e) => setFuente(e.target.value as Fuente)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Valor"
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            hint="En pesos, sin IVA"
            error={intentado ? errores.valor : undefined}
          />
          <Input
            label="Probabilidad (%)"
            inputMode="numeric"
            value={probabilidad}
            onChange={(e) => setProbabilidad(e.target.value)}
            hint={`En ${o.etapa} es ${defecto}% por defecto`}
            error={intentado ? errores.probabilidad : undefined}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Cierre estimado"
            type="date"
            min={HOY}
            value={cierre}
            onChange={(e) => setCierre(e.target.value)}
            hint="Opcional"
          />
          <Input
            label="Responsable"
            value={responsable}
            onChange={(e) => setResponsable(e.target.value)}
            error={intentado ? errores.responsable : undefined}
          />
        </div>
      </section>

      <section aria-labelledby="editar-propuesta" className="flex flex-col gap-4 border-t border-border pt-6">
        <div className="flex flex-col gap-1">
          <h3 id="editar-propuesta" className="text-body-strong text-text">
            Propuesta
          </h3>
          <p className="text-label text-text-muted">Déjala vacía si todavía no la envías.</p>
        </div>
        <Input
          label="Archivo o enlace"
          type="url"
          placeholder="https://docs.ejemplo.com/propuesta"
          value={enlace}
          onChange={(e) => setEnlace(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Fecha de envío"
            type="date"
            max={HOY}
            value={fechaEnvio}
            onChange={(e) => setFechaEnvio(e.target.value)}
            error={intentado ? errores.fechaEnvio : undefined}
          />
          <Input
            label="Monto"
            inputMode="decimal"
            value={montoPropuesta}
            onChange={(e) => setMontoPropuesta(e.target.value)}
            hint={`Valor de la oportunidad: ${monto(Number.isFinite(valorNumero) ? valorNumero : o.valor)}`}
            error={intentado ? errores.monto : undefined}
          />
        </div>
      </section>
    </form>
  );
}
