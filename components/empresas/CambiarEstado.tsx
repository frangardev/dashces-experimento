"use client";

import { useState, type FormEvent } from "react";
import { Button, Drawer, Select, Textarea, useToast } from "@dashces/ui";
import { config } from "@/lib/datos";
import { useCrm, useDatosCrm } from "@/lib/estado";
import { cambiarEstadoEmpresas, descartarEmpresas, impedimentoCambioEstado } from "@/lib/crm";
import { plural } from "@/lib/formato";
import type { Empresa, EstadoEmpresa, MotivoPerdida } from "@/lib/tipos";
import { NOMBRE_ESTADO } from "@/components/empresas/comun";

const ID_FORM = "cambiar-estado";

interface Props {
  /** Empresas seleccionadas; null cierra el panel. */
  empresas: Empresa[] | null;
  onCerrar: () => void;
  onListo: () => void;
}

export function CambiarEstado({ empresas, onCerrar, onListo }: Props) {
  return (
    <Drawer
      open={empresas !== null && empresas.length > 0}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title="Cambiar estado"
      description={empresas ? `${plural(empresas.length, "empresa seleccionada", "empresas seleccionadas")}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Cambiar estado
          </Button>
        </>
      }
    >
      {empresas && empresas.length > 0 && (
        <Formulario
          key={empresas.map((e) => e.id).join()}
          empresas={empresas}
          onListo={() => {
            onCerrar();
            onListo();
          }}
        />
      )}
    </Drawer>
  );
}

function Formulario({ empresas, onListo }: { empresas: Empresa[]; onListo: () => void }) {
  const datos = useDatosCrm();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const [estado, setEstado] = useState<EstadoEmpresa | "">("");
  const [motivo, setMotivo] = useState<MotivoPerdida | "">("");
  const [detalle, setDetalle] = useState("");
  const [enviado, setEnviado] = useState(false);

  const revision = estado
    ? empresas.map((e) => ({ empresa: e, impedimento: impedimentoCambioEstado(datos, e, estado) }))
    : [];
  const aplican = revision.filter((r) => r.impedimento === null).map((r) => r.empresa);
  const omitidas = revision.filter((r) => r.impedimento !== null);

  const errores = {
    estado: !estado ? "Elige el nuevo estado" : aplican.length === 0 ? "Ninguna de las empresas puede pasar a este estado" : undefined,
    motivo: estado === "Descartada" && !motivo ? "Elige el motivo" : undefined,
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setEnviado(true);
    if (!estado || errores.estado || errores.motivo) return;
    const previo = datos;
    const ids = aplican.map((x) => x.id);
    actualizar((d) =>
      estado === "Descartada" ? descartarEmpresas(d, ids, motivo as MotivoPerdida, detalle) : cambiarEstadoEmpresas(d, ids, estado),
    );
    toast({
      title: `${plural(ids.length, "empresa")} a ${NOMBRE_ESTADO[estado]}`,
      description: omitidas.length > 0 ? `${plural(omitidas.length, "empresa")} sin cambio` : undefined,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  return (
    <form id={ID_FORM} noValidate onSubmit={guardar} className="flex flex-col gap-4">
      <Select
        label="Nuevo estado"
        placeholder="Elige un estado"
        options={config.estadosEmpresa.map((s) => ({ value: s, label: NOMBRE_ESTADO[s] }))}
        value={estado}
        onChange={(e) => setEstado(e.target.value as EstadoEmpresa)}
        error={enviado ? errores.estado : undefined}
        hint="Sin contacto, Con contacto y En proceso dependen de sus contactos y oportunidades"
      />
      {estado === "Descartada" && (
        <>
          <Select
            label="Motivo"
            placeholder="Elige un motivo"
            options={config.motivosPerdida.map((m) => ({ value: m, label: m }))}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value as MotivoPerdida)}
            error={enviado ? errores.motivo : undefined}
          />
          <Textarea label="Detalle" hint="Opcional · queda como nota en su historial" value={detalle} onChange={(e) => setDetalle(e.target.value)} />
          <p className="text-label text-text-muted">
            Sus oportunidades abiertas pasan a Perdida con este motivo y se quitan sus tareas pendientes.
          </p>
        </>
      )}
      {estado && (
        <div className="flex flex-col gap-2" role="status">
          <p className="text-body-strong">
            {aplican.length === empresas.length
              ? `Cambiarán las ${plural(aplican.length, "empresa")}`
              : `Cambiarán ${aplican.length} de ${empresas.length}`}
          </p>
          {omitidas.length > 0 && (
            <ul className="flex flex-col gap-1 text-label text-text-muted">
              {omitidas.map(({ empresa, impedimento }) => (
                <li key={empresa.id}>
                  {empresa.nombre}: {impedimento}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
