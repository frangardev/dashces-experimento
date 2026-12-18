"use client";

import { useState } from "react";
import { Button, Drawer, Input } from "@dashces/ui";
import { HOY, tituloConVerbo } from "@/lib/crm";
import { fechaCorta, proximoLunes, sumarDias } from "@/lib/formato";
import type { Tarea } from "@/lib/tipos";

interface Props {
  tarea: Tarea | null;
  onCerrar: () => void;
  onPosponer: (tarea: Tarea, fecha: string) => void;
}

/** Posponer una tarea: mañana, la próxima semana o una fecha elegida. */
export function PanelPosponer({ tarea, onCerrar, onPosponer }: Props) {
  return (
    <Drawer
      open={tarea !== null}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title="Posponer tarea"
      description={tarea ? tituloConVerbo(tarea.titulo) : undefined}
    >
      {tarea && <Opciones key={tarea.id} tarea={tarea} onPosponer={onPosponer} />}
    </Drawer>
  );
}

function Opciones({ tarea, onPosponer }: { tarea: Tarea; onPosponer: Props["onPosponer"] }) {
  const manana = sumarDias(HOY, 1);
  const lunes = proximoLunes(HOY);
  const [fecha, setFecha] = useState(sumarDias(HOY, 3));
  const [intentado, setIntentado] = useState(false);
  const error = !fecha ? "Elige una fecha" : fecha < HOY ? "Elige hoy o una fecha posterior" : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Button variant="secondary" fullWidth onClick={() => onPosponer(tarea, manana)}>
          {`Mañana · ${fechaCorta(manana)}`}
        </Button>
        <Button variant="secondary" fullWidth onClick={() => onPosponer(tarea, lunes)}>
          {`La próxima semana · ${fechaCorta(lunes)}`}
        </Button>
      </div>
      <form
        noValidate
        className="flex flex-col gap-4 border-t border-border pt-6"
        onSubmit={(evento) => {
          evento.preventDefault();
          setIntentado(true);
          if (!error) onPosponer(tarea, fecha);
        }}
      >
        <Input
          label="Elegir fecha"
          type="date"
          min={HOY}
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          error={intentado ? error : undefined}
        />
        <Button type="submit" fullWidth>
          {fecha && !error ? `Posponer al ${fechaCorta(fecha)}` : "Posponer"}
        </Button>
      </form>
    </div>
  );
}
