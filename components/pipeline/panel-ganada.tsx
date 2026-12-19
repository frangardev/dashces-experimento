"use client";

// Marcar una oportunidad como Ganada: confirma el valor final y ofrece crear el proyecto.
import { useState, type FormEvent } from "react";
import { Button, Checkbox, Drawer, Input } from "@dashces/ui";
import { HOY } from "@/lib/datos";
import { sumarDias } from "@/lib/fechas";
import { formatoMonto } from "@/lib/formato";
import type { Oportunidad } from "@/lib/tipos";

export interface ResultadoGanada {
  valorFinal: number;
  /** Fecha de entrega del proyecto, o null si no se crea. */
  entregaProyecto: string | null;
}

interface Props {
  oportunidad: Oportunidad | null;
  empresa: string;
  alCerrar: () => void;
  alGuardar: (o: Oportunidad, r: ResultadoGanada) => void;
}

const ID_FORM = "form-oportunidad-ganada";

export function PanelGanada({ oportunidad, empresa, alCerrar, alGuardar }: Props) {
  return (
    <Drawer
      open={oportunidad !== null}
      onOpenChange={(a) => {
        if (!a) alCerrar();
      }}
      title="Marcar como ganada"
      description={oportunidad ? `${empresa} · ${oportunidad.servicio}` : undefined}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Marcar como ganada
          </Button>
        </div>
      }
    >
      {oportunidad && <Formulario key={oportunidad.id} oportunidad={oportunidad} alGuardar={alGuardar} />}
    </Drawer>
  );
}

function Formulario({ oportunidad, alGuardar }: { oportunidad: Oportunidad; alGuardar: Props["alGuardar"] }) {
  const [crearProyecto, setCrearProyecto] = useState(true);
  const [errores, setErrores] = useState<Record<string, string>>({});

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const valor = Number(String(f.get("valor") ?? "").replace(/[^\d.]/g, ""));
    const entrega = String(f.get("entrega") ?? "");
    const nuevos: Record<string, string> = {};
    if (!valor || valor <= 0) nuevos.valor = "Escribe el valor final, mayor a $0";
    if (crearProyecto && !entrega) nuevos.entrega = "Elige la fecha de entrega";
    else if (crearProyecto && entrega < HOY) nuevos.entrega = "La entrega no puede ser antes de hoy";
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;
    alGuardar(oportunidad, { valorFinal: valor, entregaProyecto: crearProyecto ? entrega : null });
  }

  return (
    <form id={ID_FORM} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <Input
        label="Valor final"
        name="valor"
        inputMode="decimal"
        defaultValue={String(oportunidad.valor)}
        hint={`Monto sin IVA, en pesos. Estimado: ${formatoMonto(oportunidad.valor)}`}
        error={errores.valor}
      />
      <Checkbox
        label="Crear el proyecto en Arranque"
        checked={crearProyecto}
        onCheckedChange={setCrearProyecto}
      />
      {crearProyecto && (
        <Input
          label="Fecha de entrega del proyecto"
          name="entrega"
          type="date"
          min={HOY}
          defaultValue={sumarDias(HOY, 42)}
          error={errores.entrega}
        />
      )}
      <p className="text-label text-text-muted">
        La empresa pasa a Cliente. La oportunidad sale del tablero y queda en el filtro Ganadas.
      </p>
    </form>
  );
}
