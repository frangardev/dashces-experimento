"use client";

import { useState, type FormEvent } from "react";
import { Button, Checkbox, Drawer, Input, SegmentedControl, Select, Textarea, useToast } from "@dashces/ui";
import { HOY, config } from "@/lib/datos";
import { useCrm, useDatosCrm } from "@/lib/estado";
import { empresaPorId, ganarOportunidad, perderOportunidad, tareasPendientesDe } from "@/lib/crm";
import { sumarDias } from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import type { MotivoPerdida, Oportunidad } from "@/lib/tipos";

export type Resultado = "Ganada" | "Perdida";

export interface Cierre {
  oportunidad: Oportunidad;
  resultado: Resultado;
}

const ID_FORM = "cerrar-oportunidad";

const RESULTADOS: { value: Resultado; label: string }[] = [
  { value: "Ganada", label: "Ganada" },
  { value: "Perdida", label: "Perdida" },
];

interface Props {
  /** Oportunidad a cerrar y resultado propuesto; null cierra el panel. */
  cierre: Cierre | null;
  onCerrar: () => void;
}

export function CerrarOportunidad({ cierre, onCerrar }: Props) {
  const [resultado, setResultado] = useState<Resultado>("Ganada");
  const [abiertaPara, setAbiertaPara] = useState<Cierre | null>(null);

  // Cada apertura arranca con el resultado propuesto (zona Ganada, zona Perdida o menú de la tarjeta).
  if (cierre !== abiertaPara) {
    setAbiertaPara(cierre);
    if (cierre) setResultado(cierre.resultado);
  }

  return (
    <Drawer
      open={cierre !== null}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title={resultado === "Ganada" ? "Marcar como ganada" : "Marcar como perdida"}
      description={cierre ? cierre.oportunidad.nombre : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            {resultado === "Ganada" ? "Marcar como ganada" : "Marcar como perdida"}
          </Button>
        </>
      }
    >
      {cierre && (
        <div className="flex flex-col gap-6">
          <SegmentedControl<Resultado> aria-label="Resultado" options={RESULTADOS} value={resultado} onValueChange={setResultado} />
          {resultado === "Ganada" ? (
            <FormGanada key={`g-${cierre.oportunidad.id}`} oportunidad={cierre.oportunidad} onListo={onCerrar} />
          ) : (
            <FormPerdida key={`p-${cierre.oportunidad.id}`} oportunidad={cierre.oportunidad} onListo={onCerrar} />
          )}
        </div>
      )}
    </Drawer>
  );
}

interface PropsForm {
  oportunidad: Oportunidad;
  onListo: () => void;
}

function Consecuencias({ partes }: { partes: (string | null)[] }) {
  const visibles = partes.filter(Boolean);
  if (visibles.length === 0) return null;
  return <p className="text-label text-text-muted">Al guardar: {visibles.join("; ")}.</p>;
}

function textoTareas(n: number): string | null {
  if (n === 0) return null;
  return `${plural(n, "tarea pendiente", "tareas pendientes")} de esta oportunidad se quita${n === 1 ? "" : "n"}`;
}

function FormGanada({ oportunidad, onListo }: PropsForm) {
  const datos = useDatosCrm();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const [valor, setValor] = useState(String(oportunidad.valor));
  const [crearProyecto, setCrearProyecto] = useState(true);
  const [nombre, setNombre] = useState(oportunidad.nombre);
  const [entrega, setEntrega] = useState(sumarDias(HOY, 60));
  const [enviado, setEnviado] = useState(false);

  const empresa = empresaPorId(datos, oportunidad.empresaId);
  const monto = Number(valor);
  const errores = {
    valor: valor && monto > 0 ? undefined : "Escribe el valor final, mayor a $0",
    nombre: !crearProyecto || nombre.trim() ? undefined : "Escribe el nombre del proyecto",
    entrega: !crearProyecto || (entrega && entrega >= HOY) ? undefined : "Elige una fecha a partir de hoy",
  };
  const e = (campo: keyof typeof errores) => (enviado ? errores[campo] : undefined);

  const guardar = (ev: FormEvent) => {
    ev.preventDefault();
    setEnviado(true);
    if (Object.values(errores).some(Boolean)) return;
    const previo = datos;
    actualizar((d) =>
      ganarOportunidad(d, oportunidad.id, monto, crearProyecto ? { nombre: nombre.trim(), fechaEntrega: entrega } : null),
    );
    toast({
      title: "Oportunidad ganada",
      description: `${oportunidad.nombre} · ${moneda(monto)}${crearProyecto ? " · Proyecto en Arranque" : ""}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  const diferencia = monto > 0 && monto !== oportunidad.valor;

  return (
    <form id={ID_FORM} noValidate onSubmit={guardar} className="flex flex-col gap-4">
      <Input
        label="Valor final"
        type="number"
        min={0}
        inputMode="numeric"
        hint={diferencia ? `En MXN, sin IVA · el estimado era ${moneda(oportunidad.valor)}` : "En MXN, sin IVA · confírmalo o ajústalo"}
        value={valor}
        onChange={(ev) => setValor(ev.target.value)}
        error={e("valor")}
      />
      <Checkbox label="Crear el proyecto" checked={crearProyecto} onCheckedChange={setCrearProyecto} />
      {crearProyecto && (
        <>
          <Input label="Nombre del proyecto" value={nombre} onChange={(ev) => setNombre(ev.target.value)} error={e("nombre")} />
          <Input
            label="Fecha de entrega"
            type="date"
            min={HOY}
            hint="El proyecto arranca hoy en la etapa Arranque"
            value={entrega}
            onChange={(ev) => setEntrega(ev.target.value)}
            error={e("entrega")}
          />
        </>
      )}
      <Consecuencias
        partes={[
          empresa && empresa.estado !== "Cliente" ? `${empresa.nombre} pasa a Cliente` : null,
          textoTareas(tareasPendientesDe(datos, oportunidad.id).length),
        ]}
      />
    </form>
  );
}

function FormPerdida({ oportunidad, onListo }: PropsForm) {
  const datos = useDatosCrm();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const [motivo, setMotivo] = useState<MotivoPerdida | "">("");
  const [detalle, setDetalle] = useState("");
  const [enviado, setEnviado] = useState(false);

  const guardar = (ev: FormEvent) => {
    ev.preventDefault();
    setEnviado(true);
    if (!motivo) return;
    const previo = datos;
    actualizar((d) => perderOportunidad(d, oportunidad.id, motivo, detalle));
    toast({
      title: "Oportunidad perdida",
      description: `${oportunidad.nombre} · ${motivo}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  return (
    <form id={ID_FORM} noValidate onSubmit={guardar} className="flex flex-col gap-4">
      <Select
        label="Motivo"
        placeholder="Elige un motivo"
        options={config.motivosPerdida.map((m) => ({ value: m, label: m }))}
        value={motivo}
        onChange={(ev) => setMotivo(ev.target.value as MotivoPerdida)}
        error={enviado && !motivo ? "Elige el motivo: es obligatorio" : undefined}
      />
      <Textarea label="Detalle" hint="Opcional · queda como nota en su historial" value={detalle} onChange={(ev) => setDetalle(ev.target.value)} />
      <Consecuencias partes={[textoTareas(tareasPendientesDe(datos, oportunidad.id).length)]} />
    </form>
  );
}
