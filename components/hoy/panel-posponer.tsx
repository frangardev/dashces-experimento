"use client";

import { useState } from "react";
import { Button, Drawer, Input } from "@dashces/ui";
import { tituloTarea } from "@/lib/consultas";
import { fechaCorta, proximoLunes, sumarDias } from "@/lib/fechas";
import type { Tarea } from "@/lib/tipos";

interface Props {
  tarea: Tarea | null;
  hoy: string;
  alCerrar: () => void;
  alPosponer: (tarea: Tarea, fecha: string) => void;
}

export function PanelPosponer({ tarea, hoy, alCerrar, alPosponer }: Props) {
  return (
    <Drawer
      open={tarea !== null}
      onOpenChange={(abierto) => {
        if (!abierto) alCerrar();
      }}
      title="Posponer tarea"
      description={tarea ? tituloTarea(tarea) : undefined}
    >
      {tarea && <Opciones key={tarea.id} tarea={tarea} hoy={hoy} alPosponer={alPosponer} />}
    </Drawer>
  );
}

function Opciones({ tarea, hoy, alPosponer }: { tarea: Tarea; hoy: string; alPosponer: Props["alPosponer"] }) {
  const manana = sumarDias(hoy, 1);
  const lunes = proximoLunes(hoy);
  const [fecha, setFecha] = useState("");
  const [error, setError] = useState<string>();

  function elegirFecha() {
    if (!fecha) {
      setError("Elige una fecha");
      return;
    }
    if (fecha <= hoy) {
      setError("Elige una fecha posterior a hoy");
      return;
    }
    alPosponer(tarea, fecha);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Button variant="secondary" fullWidth onClick={() => alPosponer(tarea, manana)}>
          {`Mañana · ${fechaCorta(manana)}`}
        </Button>
        <Button variant="secondary" fullWidth onClick={() => alPosponer(tarea, lunes)}>
          {`La próxima semana · ${fechaCorta(lunes)}`}
        </Button>
      </div>
      <div className="flex flex-col gap-3">
        <Input
          label="Elegir fecha"
          type="date"
          min={manana}
          value={fecha}
          onChange={(e) => {
            setFecha(e.target.value);
            setError(undefined);
          }}
          error={error}
        />
        <Button onClick={elegirFecha}>Posponer a esta fecha</Button>
      </div>
    </div>
  );
}
