"use client";

// Marcar una oportunidad como Perdida: el motivo es obligatorio.
import { useState, type FormEvent } from "react";
import { Button, Drawer, Select, Textarea } from "@dashces/ui";
import { config } from "@/lib/datos";
import { formatoMonto } from "@/lib/formato";
import type { MotivoPerdida, Oportunidad } from "@/lib/tipos";

interface Props {
  oportunidad: Oportunidad | null;
  empresa: string;
  alCerrar: () => void;
  alGuardar: (o: Oportunidad, motivo: MotivoPerdida, nota: string) => void;
}

const ID_FORM = "form-oportunidad-perdida";

export function PanelPerdida({ oportunidad, empresa, alCerrar, alGuardar }: Props) {
  return (
    <Drawer
      open={oportunidad !== null}
      onOpenChange={(a) => {
        if (!a) alCerrar();
      }}
      title="Marcar como perdida"
      description={oportunidad ? `${empresa} · ${oportunidad.servicio} · ${formatoMonto(oportunidad.valor)}` : undefined}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={alCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Marcar como perdida
          </Button>
        </div>
      }
    >
      {oportunidad && <Formulario key={oportunidad.id} oportunidad={oportunidad} alGuardar={alGuardar} />}
    </Drawer>
  );
}

function Formulario({ oportunidad, alGuardar }: { oportunidad: Oportunidad; alGuardar: Props["alGuardar"] }) {
  const [error, setError] = useState<string>();

  function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const f = new FormData(evento.currentTarget);
    const motivo = String(f.get("motivo") ?? "");
    if (!(config.motivosPerdida as string[]).includes(motivo)) {
      setError("Elige por qué se perdió");
      return;
    }
    alGuardar(oportunidad, motivo as MotivoPerdida, String(f.get("nota") ?? "").trim());
  }

  return (
    <form id={ID_FORM} onSubmit={guardar} className="flex flex-col gap-4" noValidate>
      <p className="text-label text-text-muted">
        Sale del tablero y queda en el filtro Perdidas. El motivo sirve para ver en Métricas por qué
        se caen las ventas.
      </p>
      <Select
        label="Motivo"
        name="motivo"
        placeholder="Elige un motivo"
        defaultValue=""
        options={config.motivosPerdida.map((m) => ({ value: m, label: m }))}
        error={error}
      />
      <Textarea label="Nota" name="nota" hint="Opcional. Queda en el historial de la oportunidad." />
    </form>
  );
}
