"use client";

import { useState } from "react";
import { Button, Drawer, Input, Select, Textarea, useToast } from "@dashces/ui";
import { config } from "@/lib/datos";
import { ETIQUETA_ACTIVIDAD } from "@/lib/oportunidad";
import { useCrm } from "@/lib/store";
import type { Empresa, Oportunidad, TipoActividad } from "@/lib/tipos";

const ID_FORM = "form-registrar-actividad";

interface Props {
  abierto: boolean;
  oportunidad: Oportunidad;
  empresa: Empresa | undefined;
  onCerrar: () => void;
}

/** Registrar actividad desde el detalle: la oportunidad y la empresa ya vienen dadas. */
export function DrawerActividad({ abierto, oportunidad, empresa, onCerrar }: Props) {
  return (
    <Drawer
      open={abierto}
      onOpenChange={(o) => !o && onCerrar()}
      title="Registrar actividad"
      description={`${oportunidad.nombre}. Lo que ya pasó: una llamada, un correo, una reunión.`}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Registrar actividad
          </Button>
        </div>
      }
    >
      {/* Se desmonta al cerrar: cada apertura empieza con el formulario limpio. */}
      {abierto && <Formulario oportunidad={oportunidad} empresa={empresa} onCerrar={onCerrar} />}
    </Drawer>
  );
}

function Formulario({ oportunidad, empresa, onCerrar }: Omit<Props, "abierto">) {
  const { datos, hoy, registrarActividad, eliminarActividad } = useCrm();
  const { toast } = useToast();
  const contactos = datos.contactos.filter((c) => c.empresaId === oportunidad.empresaId);
  const [v, setV] = useState({
    tipo: "llamada" as TipoActividad,
    fecha: hoy,
    resumen: "",
    contactoId: contactos.some((c) => c.id === oportunidad.contactoId) ? oportunidad.contactoId : (contactos[0]?.id ?? ""),
  });
  const [errores, setErrores] = useState<{ fecha?: string; resumen?: string }>({});

  return (
    <form
      id={ID_FORM}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const err: typeof errores = {};
        if (!v.fecha) err.fecha = "Elige la fecha";
        else if (v.fecha > hoy) err.fecha = "La actividad ya debe haber pasado";
        if (!v.resumen.trim()) err.resumen = "Resume qué pasó";
        setErrores(err);
        if (Object.keys(err).length) return;
        const previo = { oportunidad: oportunidad.ultimaActividad, empresa: empresa?.ultimaActividad ?? oportunidad.ultimaActividad };
        const nueva = registrarActividad({
          tipo: v.tipo,
          fecha: v.fecha,
          resumen: v.resumen.trim(),
          contactoId: v.contactoId,
          oportunidadId: oportunidad.id,
          empresaId: oportunidad.empresaId,
        });
        toast({
          title: "Actividad registrada",
          description: `${ETIQUETA_ACTIVIDAD[nueva.tipo]} · ${nueva.resumen}`,
          tone: "success",
          action: { label: "Deshacer", onClick: () => eliminarActividad(nueva.id, previo) },
        });
        onCerrar();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Tipo"
          options={config.tiposActividad.map((t) => ({ value: t, label: ETIQUETA_ACTIVIDAD[t] }))}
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
      <Textarea
        label="Resumen"
        hint="Qué se habló y qué se acordó"
        value={v.resumen}
        error={errores.resumen}
        onChange={(e) => setV({ ...v, resumen: e.target.value })}
        autoFocus
      />
      <Select
        label="Contacto"
        placeholder={contactos.length ? "Sin contacto" : "La empresa no tiene contactos"}
        disabled={!contactos.length}
        options={contactos.map((c) => ({ value: c.id, label: c.puesto ? `${c.nombre} · ${c.puesto}` : c.nombre }))}
        value={v.contactoId}
        onChange={(e) => setV({ ...v, contactoId: e.target.value })}
      />
    </form>
  );
}
