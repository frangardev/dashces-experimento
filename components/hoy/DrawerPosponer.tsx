"use client";

import { useState } from "react";
import { Button, Drawer, Input, useToast } from "@dashces/ui";
import { CalendarDays, CalendarClock } from "lucide-react";
import { diaCorto, proximoLunes, sumarDias } from "@/lib/fechas";
import type { FilaTarea } from "@/lib/hoy";
import { useCrm } from "@/lib/store";

export function DrawerPosponer({ fila, alCerrar }: { fila: FilaTarea | null; alCerrar: () => void }) {
  return (
    <Drawer
      open={fila !== null}
      onOpenChange={(abierto) => !abierto && alCerrar()}
      title="Posponer tarea"
      description={fila?.titulo}
    >
      {fila && <Opciones key={fila.tarea.id} fila={fila} alCerrar={alCerrar} />}
    </Drawer>
  );
}

function Opciones({ fila, alCerrar }: { fila: FilaTarea; alCerrar: () => void }) {
  const { hoy, posponerTarea } = useCrm();
  const { toast } = useToast();
  const original = fila.tarea.vencimiento;
  const manana = sumarDias(hoy, 1);
  const lunes = proximoLunes(hoy);
  // Posponer nunca adelanta ni deja la tarea en el pasado (una vencida sí puede pasar a hoy).
  const despuesDeOriginal = sumarDias(original, 1);
  const minimo = despuesDeOriginal > hoy ? despuesDeOriginal : hoy;
  const [fecha, setFecha] = useState("");
  const [error, setError] = useState<string>();

  const posponer = (nueva: string) => {
    posponerTarea(fila.tarea.id, nueva);
    toast({
      title: "Tarea pospuesta",
      description: `${fila.titulo} · ${diaCorto(nueva)}`,
      action: { label: "Deshacer", onClick: () => posponerTarea(fila.tarea.id, original) },
    });
    alCerrar();
  };

  const opcion = (etiqueta: string, destino: string) => (
    <Button
      variant="secondary"
      fullWidth
      icon={CalendarClock}
      disabled={destino <= original}
      onClick={() => posponer(destino)}
    >
      {`${etiqueta} · ${diaCorto(destino)}`}
    </Button>
  );

  return (
    <div className="flex flex-col gap-3">
      {opcion("Mañana", manana)}
      {opcion("La próxima semana", lunes)}
      <form
        className="mt-3 flex flex-col gap-3 border-t border-border pt-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!fecha) return setError("Elige una fecha");
          if (fecha < minimo) return setError(`Elige del ${diaCorto(minimo)} en adelante`);
          posponer(fecha);
        }}
      >
        <Input
          label="Elegir fecha"
          type="date"
          min={minimo}
          value={fecha}
          error={error}
          onChange={(e) => {
            setFecha(e.target.value);
            setError(undefined);
          }}
        />
        <Button type="submit" variant="primary" icon={CalendarDays}>
          Posponer a esa fecha
        </Button>
      </form>
    </div>
  );
}
