"use client";

import { useState, type FormEvent } from "react";
import { Button, Drawer, Select, Textarea, useToast } from "@dashces/ui";
import { config } from "@/lib/datos";
import { useCrm, useDatosCrm } from "@/lib/estado";
import { descartarEmpresas, oportunidadesAbiertasDeEmpresa } from "@/lib/crm";
import { plural } from "@/lib/formato";
import type { Empresa, MotivoPerdida } from "@/lib/tipos";

const ID_FORM = "descartar-empresas";

interface Props {
  /** Empresas a descartar; null cierra el panel. */
  empresas: Empresa[] | null;
  onCerrar: () => void;
  onListo?: () => void;
}

export function DescartarEmpresas({ empresas, onCerrar, onListo }: Props) {
  const una = empresas?.length === 1 ? empresas[0] : null;
  return (
    <Drawer
      open={empresas !== null && empresas.length > 0}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title={una ? `Descartar ${una.nombre}` : `Descartar ${plural(empresas?.length ?? 0, "empresa")}`}
      description="Deja de ser prospecto. Puedes reactivarla después cambiando su estado."
      footer={
        <>
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Descartar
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
            onListo?.();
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
  const [motivo, setMotivo] = useState<MotivoPerdida | "">("");
  const [detalle, setDetalle] = useState("");
  const [enviado, setEnviado] = useState(false);

  const ids = empresas.map((e) => e.id);
  const abiertas = empresas.flatMap((e) => oportunidadesAbiertasDeEmpresa(datos, e.id)).length;
  const tareas = datos.tareas.filter((t) => ids.includes(t.empresaId) && t.estado === "Pendiente").length;
  const error = motivo ? undefined : "Elige el motivo";

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setEnviado(true);
    if (!motivo) return;
    const previo = datos;
    actualizar((d) => descartarEmpresas(d, ids, motivo, detalle));
    toast({
      title: empresas.length === 1 ? "Empresa descartada" : `${plural(empresas.length, "empresa")} descartadas`,
      description: empresas.length === 1 ? `${empresas[0].nombre} · ${motivo}` : motivo,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  const consecuencias = [
    abiertas > 0 ? `${plural(abiertas, "oportunidad abierta", "oportunidades abiertas")} pasa${abiertas === 1 ? "" : "n"} a Perdida con este motivo` : null,
    tareas > 0 ? `${plural(tareas, "tarea pendiente", "tareas pendientes")} se quita${tareas === 1 ? "" : "n"}` : null,
  ].filter(Boolean);

  return (
    <form id={ID_FORM} noValidate onSubmit={guardar} className="flex flex-col gap-4">
      {empresas.length > 1 && (
        <p className="text-body text-text-muted">{empresas.map((e) => e.nombre).join(", ")}</p>
      )}
      <Select
        label="Motivo"
        placeholder="Elige un motivo"
        options={config.motivosPerdida.map((m) => ({ value: m, label: m }))}
        value={motivo}
        onChange={(e) => setMotivo(e.target.value as MotivoPerdida)}
        error={enviado ? error : undefined}
      />
      <Textarea label="Detalle" hint="Opcional · queda como nota en su historial" value={detalle} onChange={(e) => setDetalle(e.target.value)} />
      {consecuencias.length > 0 && (
        <p className="text-label text-text-muted">Al descartar: {consecuencias.join(" y ")}.</p>
      )}
    </form>
  );
}
