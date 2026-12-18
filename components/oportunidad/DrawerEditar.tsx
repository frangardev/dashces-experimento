"use client";

import { useState } from "react";
import { Button, Drawer, Input, Select, formatAmount, useToast } from "@dashces/ui";
import { config } from "@/lib/datos";
import { ultimaEtapaAbierta } from "@/lib/oportunidad";
import { useCrm, type CambiosOportunidad } from "@/lib/store";
import type { Empresa, Fuente, Oportunidad, Servicio } from "@/lib/tipos";

const ID_FORM = "form-editar-oportunidad";

interface Props {
  abierto: boolean;
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  onCerrar: () => void;
}

export function DrawerEditar({ abierto, oportunidad, empresa, onCerrar }: Props) {
  return (
    <Drawer
      open={abierto}
      onOpenChange={(o) => !o && onCerrar()}
      title="Editar oportunidad"
      description={empresa ? `${oportunidad.nombre} · ${empresa.nombre}` : oportunidad.nombre}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Guardar cambios
          </Button>
        </div>
      }
    >
      {abierto && <Formulario oportunidad={oportunidad} onCerrar={onCerrar} />}
    </Drawer>
  );
}

const soloNumero = (texto: string) => Number(texto.replace(/[^\d.]/g, ""));

type Errores = Partial<Record<"nombre" | "valor" | "probabilidad" | "contactoId" | "propuesta" | "propuestaMonto" | "propuestaFecha", string>>;

function Formulario({ oportunidad: o, onCerrar }: { oportunidad: Oportunidad; onCerrar: () => void }) {
  const { datos, hoy, editarOportunidad, restaurarOportunidad } = useCrm();
  const { toast } = useToast();
  const contactos = datos.contactos.filter((c) => c.empresaId === o.empresaId);
  const responsables = [...new Set([...datos.oportunidades.map((x) => x.responsable), o.responsable])].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
  const etapa = ultimaEtapaAbierta(o);
  const probabilidadEtapa = etapa ? config.probabilidadPorEtapa[etapa] : null;

  const [v, setV] = useState({
    nombre: o.nombre,
    contactoId: o.contactoId,
    servicio: o.servicio,
    valor: String(o.valor),
    probabilidad: String(o.probabilidad),
    fuente: o.fuente,
    fechaCierreEstimada: o.fechaCierreEstimada ?? "",
    responsable: o.responsable,
    propuestaEnlace: o.propuesta?.enlace ?? "",
    propuestaFecha: o.propuesta?.fechaEnvio ?? "",
    propuestaMonto: o.propuesta ? String(o.propuesta.monto) : "",
  });
  const [errores, setErrores] = useState<Errores>({});

  const hayPropuesta = Boolean(v.propuestaEnlace.trim() || v.propuestaFecha || v.propuestaMonto.trim());

  const guardar = () => {
    const err: Errores = {};
    const valor = soloNumero(v.valor);
    const probabilidad = Number(v.probabilidad);
    const monto = soloNumero(v.propuestaMonto);
    if (!v.nombre.trim()) err.nombre = "Escribe el nombre de la oportunidad";
    if (!valor || valor <= 0) err.valor = "Escribe el monto estimado en pesos";
    if (v.probabilidad.trim() === "" || !Number.isInteger(probabilidad) || probabilidad < 0 || probabilidad > 100)
      err.probabilidad = "Escribe un número entero de 0 a 100";
    if (contactos.length && !v.contactoId) err.contactoId = "Elige el contacto principal";
    if (hayPropuesta) {
      if (!v.propuestaEnlace.trim()) err.propuesta = "Pega el enlace o el nombre del archivo de la propuesta";
      if (!v.propuestaFecha) err.propuestaFecha = "Elige cuándo se envió";
      else if (v.propuestaFecha > hoy) err.propuestaFecha = "La fecha de envío no puede ser posterior a hoy";
      if (!monto || monto <= 0) err.propuestaMonto = "Escribe el monto cotizado en pesos";
    }
    setErrores(err);
    if (Object.keys(err).length) return;

    const cambios: CambiosOportunidad = {
      nombre: v.nombre.trim(),
      contactoId: v.contactoId,
      servicio: v.servicio,
      valor,
      probabilidad,
      fuente: v.fuente,
      fechaCierreEstimada: v.fechaCierreEstimada || null,
      responsable: v.responsable,
      propuesta: hayPropuesta ? { enlace: v.propuestaEnlace.trim(), fechaEnvio: v.propuestaFecha, monto } : null,
    };
    const previo = { oportunidad: o, empresa: undefined };
    editarOportunidad(o.id, cambios);
    toast({
      title: "Oportunidad actualizada",
      description: `${cambios.nombre} · ${formatAmount(valor)} · ${probabilidad}%`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurarOportunidad(previo) },
    });
    onCerrar();
  };

  return (
    <form
      id={ID_FORM}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        guardar();
      }}
    >
      <Input
        label="Nombre"
        value={v.nombre}
        error={errores.nombre}
        onChange={(e) => setV({ ...v, nombre: e.target.value })}
        autoFocus
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Valor estimado"
          hint="En pesos, sin IVA"
          inputMode="numeric"
          value={v.valor}
          error={errores.valor}
          onChange={(e) => setV({ ...v, valor: e.target.value })}
        />
        <Input
          label="Probabilidad (%)"
          inputMode="numeric"
          hint={probabilidadEtapa !== null ? `Por defecto en ${etapa}: ${probabilidadEtapa}%` : undefined}
          value={v.probabilidad}
          error={errores.probabilidad}
          onChange={(e) => setV({ ...v, probabilidad: e.target.value })}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Cierre estimado"
          hint="Opcional"
          type="date"
          value={v.fechaCierreEstimada}
          onChange={(e) => setV({ ...v, fechaCierreEstimada: e.target.value })}
        />
        <Select
          label="Responsable"
          options={responsables.map((r) => ({ value: r, label: r }))}
          value={v.responsable}
          onChange={(e) => setV({ ...v, responsable: e.target.value })}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Servicio"
          options={config.servicios.map((s) => ({ value: s, label: s }))}
          value={v.servicio}
          onChange={(e) => setV({ ...v, servicio: e.target.value as Servicio })}
        />
        <Select
          label="Fuente"
          options={config.fuentes.map((f) => ({ value: f, label: f }))}
          value={v.fuente}
          onChange={(e) => setV({ ...v, fuente: e.target.value as Fuente })}
        />
      </div>
      <Select
        label="Contacto principal"
        placeholder={contactos.length ? "Elige un contacto" : "La empresa no tiene contactos"}
        disabled={!contactos.length}
        options={contactos.map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre }))}
        value={v.contactoId}
        error={errores.contactoId}
        onChange={(e) => setV({ ...v, contactoId: e.target.value })}
      />

      <fieldset className="flex flex-col gap-4 border-t border-border pt-4">
        <legend className="pb-2 text-label-strong text-text">Propuesta</legend>
        <p className="-mt-2 text-label text-text-muted">Déjala vacía si todavía no envías cotización.</p>
        <Input
          label="Archivo o enlace"
          placeholder="https://docs.ejemplo.com/propuesta o propuesta-nova.pdf"
          value={v.propuestaEnlace}
          error={errores.propuesta}
          onChange={(e) => setV({ ...v, propuestaEnlace: e.target.value })}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Fecha de envío"
            type="date"
            max={hoy}
            value={v.propuestaFecha}
            error={errores.propuestaFecha}
            onChange={(e) => setV({ ...v, propuestaFecha: e.target.value })}
          />
          <Input
            label="Monto cotizado"
            hint="En pesos, sin IVA"
            inputMode="numeric"
            value={v.propuestaMonto}
            error={errores.propuestaMonto}
            onChange={(e) => setV({ ...v, propuestaMonto: e.target.value })}
          />
        </div>
        {hayPropuesta && (
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => setV({ ...v, propuestaEnlace: "", propuestaFecha: "", propuestaMonto: "" })}
          >
            Quitar propuesta
          </Button>
        )}
      </fieldset>
    </form>
  );
}
