"use client";

import { useState, type FormEvent } from "react";
import { Button, Drawer, Input, SegmentedControl, useToast } from "@dashces/ui";
import { HOY } from "@/lib/datos";
import { useCrm, useDatosCrm } from "@/lib/estado";
import { posponerTarea, tituloConVerbo } from "@/lib/crm";
import { diaCorto, fechaLarga, lunesSiguiente, sumarDias } from "@/lib/fechas";
import type { Tarea } from "@/lib/tipos";

type Opcion = "manana" | "semana" | "fecha";

const ID_FORM = "posponer-tarea";
const MANANA = sumarDias(HOY, 1);
const PROXIMA_SEMANA = lunesSiguiente(HOY);

const OPCIONES: { value: Opcion; label: string }[] = [
  { value: "manana", label: "Mañana" },
  { value: "semana", label: "Próxima semana" },
  { value: "fecha", label: "Elegir fecha" },
];

interface Props {
  tarea: Tarea | null;
  onCerrar: () => void;
}

export function PosponerTarea({ tarea, onCerrar }: Props) {
  return (
    <Drawer
      open={tarea !== null}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title="Posponer tarea"
      description={tarea ? tituloConVerbo(tarea.titulo) : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORM}>
            Posponer
          </Button>
        </>
      }
    >
      {tarea && <Formulario key={tarea.id} tarea={tarea} onListo={onCerrar} />}
    </Drawer>
  );
}

function Formulario({ tarea, onListo }: { tarea: Tarea; onListo: () => void }) {
  const datos = useDatosCrm();
  const { actualizar, restaurar } = useCrm();
  const { toast } = useToast();
  const [opcion, setOpcion] = useState<Opcion>("manana");
  const [fecha, setFecha] = useState(sumarDias(HOY, 2));
  const [enviado, setEnviado] = useState(false);

  const nueva = opcion === "manana" ? MANANA : opcion === "semana" ? PROXIMA_SEMANA : fecha;
  const error = !nueva || nueva <= HOY ? "Elige una fecha posterior a hoy" : undefined;

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    setEnviado(true);
    if (error) return;
    const previo = datos;
    actualizar((d) => posponerTarea(d, tarea.id, nueva));
    toast({
      title: "Tarea pospuesta",
      description: `${tituloConVerbo(tarea.titulo)} · ${diaCorto(nueva)}`,
      tone: "success",
      action: { label: "Deshacer", onClick: () => restaurar(previo) },
    });
    onListo();
  };

  return (
    <form id={ID_FORM} noValidate onSubmit={guardar} className="flex flex-col gap-4">
      <SegmentedControl<Opcion> aria-label="Posponer para" options={OPCIONES} value={opcion} onValueChange={setOpcion} />
      {opcion === "fecha" ? (
        <Input
          label="Nueva fecha"
          type="date"
          min={MANANA}
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          error={enviado ? error : undefined}
        />
      ) : (
        <p className="text-body text-text-muted">
          Vencerá el <strong className="text-text">{fechaLarga(nueva).toLowerCase()}</strong>.
        </p>
      )}
    </form>
  );
}
