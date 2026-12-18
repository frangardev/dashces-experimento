"use client";

import { useState, type FormEvent } from "react";
import { Button, Checkbox, Drawer, Input, SegmentedControl, Select, type SelectOption } from "@dashces/ui";
import { config } from "@/lib/datos";
import { HOY } from "@/lib/crm";
import { monto, sumarDias } from "@/lib/formato";
import type { Ganancia, FilaPipeline } from "@/lib/pipeline";
import type { MotivoPerdida } from "@/lib/tipos";

const ID_FORMULARIO = "formulario-cerrar-oportunidad";

export type Resultado = "Ganada" | "Perdida";

export interface Cierre {
  /** Oportunidad elegida al abrir (desde una zona de cierre). Vacío: se elige en el panel. */
  oportunidadId: string;
  resultado: Resultado;
}

export type CierreGuardado =
  | { resultado: "Ganada"; oportunidadId: string; ganancia: Ganancia }
  | { resultado: "Perdida"; oportunidadId: string; motivo: MotivoPerdida };

interface Props {
  cierre: Cierre | null;
  /** Oportunidades abiertas, para elegir cuál cerrar. */
  abiertas: FilaPipeline[];
  onCerrar: () => void;
  onGuardar: (guardado: CierreGuardado) => void;
}

const opcionesResultado: { value: Resultado; label: string }[] = [
  { value: "Ganada", label: "Ganada" },
  { value: "Perdida", label: "Perdida" },
];
const opcionesMotivo: SelectOption[] = config.motivosPerdida.map((m) => ({ value: m, label: m }));

/** Panel para cerrar una oportunidad: Ganada (valor final y proyecto) o Perdida (motivo obligatorio). */
export function PanelCerrar({ cierre, abiertas, onCerrar, onGuardar }: Props) {
  const [resultado, setResultado] = useState<Resultado>("Ganada");
  const [clave, setClave] = useState<Cierre | null>(null);
  // Al abrir con otro cierre, el resultado vuelve al que se pidió.
  if (cierre !== clave) {
    setClave(cierre);
    if (cierre) setResultado(cierre.resultado);
  }

  const fija = cierre?.oportunidadId ? abiertas.find((f) => f.oportunidad.id === cierre.oportunidadId) : undefined;
  const titulo = fija
    ? `Marcar como ${resultado.toLowerCase()}`
    : "Cerrar oportunidad";
  const descripcion = fija ? `${fija.empresa?.nombre ?? ""} · ${fija.oportunidad.servicio}` : undefined;

  return (
    <Drawer
      open={cierre !== null}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title={titulo}
      description={descripcion}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form={ID_FORMULARIO}>
            {resultado === "Ganada" ? "Marcar como ganada" : "Marcar como perdida"}
          </Button>
        </div>
      }
    >
      {cierre && (
        <Formulario
          key={`${cierre.oportunidadId}-${cierre.resultado}`}
          oportunidadInicial={cierre.oportunidadId}
          fija={Boolean(fija)}
          resultado={resultado}
          onResultado={setResultado}
          abiertas={abiertas}
          onGuardar={onGuardar}
        />
      )}
    </Drawer>
  );
}

interface PropsFormulario {
  oportunidadInicial: string;
  fija: boolean;
  resultado: Resultado;
  onResultado: (resultado: Resultado) => void;
  abiertas: FilaPipeline[];
  onGuardar: (guardado: CierreGuardado) => void;
}

function Formulario({ oportunidadInicial, fija, resultado, onResultado, abiertas, onGuardar }: PropsFormulario) {
  const [oportunidadId, setOportunidadId] = useState(oportunidadInicial);
  const elegida = abiertas.find((f) => f.oportunidad.id === oportunidadId);
  const [valor, setValor] = useState(elegida ? String(elegida.oportunidad.valor) : "");
  const [crearProyecto, setCrearProyecto] = useState(true);
  const [entrega, setEntrega] = useState(sumarDias(HOY, 56));
  const [motivo, setMotivo] = useState("");
  const [intentado, setIntentado] = useState(false);

  const valorNumero = Number(valor.replace(/[$,\s]/g, ""));
  const errores =
    resultado === "Ganada"
      ? {
          oportunidad: elegida ? undefined : "Elige qué oportunidad ganaste",
          valor: valor && Number.isFinite(valorNumero) && valorNumero > 0 ? undefined : "Escribe el valor final, mayor a $0",
          entrega:
            !crearProyecto || (entrega && entrega >= HOY) ? undefined : "Elige una fecha de entrega a partir de hoy",
        }
      : {
          oportunidad: elegida ? undefined : "Elige qué oportunidad perdiste",
          motivo: motivo ? undefined : "Elige por qué se perdió",
        };

  const opcionesOportunidad: SelectOption[] = abiertas
    .slice()
    .sort((a, b) => (a.empresa?.nombre ?? "").localeCompare(b.empresa?.nombre ?? "", "es"))
    .map((f) => ({
      value: f.oportunidad.id,
      label: `${f.empresa?.nombre ?? "—"} · ${f.oportunidad.servicio} · ${monto(f.oportunidad.valor)}`,
    }));

  function guardar(evento: FormEvent) {
    evento.preventDefault();
    setIntentado(true);
    if (Object.values(errores).some(Boolean)) return;
    if (resultado === "Ganada") {
      onGuardar({
        resultado,
        oportunidadId,
        ganancia: { valorFinal: valorNumero, proyecto: crearProyecto ? { fechaEntrega: entrega } : null },
      });
    } else {
      onGuardar({ resultado, oportunidadId, motivo: motivo as MotivoPerdida });
    }
  }

  return (
    <form id={ID_FORMULARIO} noValidate className="flex flex-col gap-4" onSubmit={guardar}>
      {!fija && (
        <>
          <Select
            label="Oportunidad"
            placeholder="Elige una oportunidad abierta"
            options={opcionesOportunidad}
            value={oportunidadId}
            onChange={(e) => {
              setOportunidadId(e.target.value);
              const nueva = abiertas.find((f) => f.oportunidad.id === e.target.value);
              setValor(nueva ? String(nueva.oportunidad.valor) : "");
            }}
            error={intentado ? errores.oportunidad : undefined}
          />
          <SegmentedControl<Resultado>
            aria-label="Resultado"
            options={opcionesResultado}
            value={resultado}
            onValueChange={onResultado}
          />
        </>
      )}
      {resultado === "Ganada" ? (
        <>
          <Input
            label="Valor final"
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            hint={
              elegida
                ? `En pesos, sin IVA. El valor estimado era ${monto(elegida.oportunidad.valor)}.`
                : "En pesos, sin IVA"
            }
            error={intentado && "valor" in errores ? errores.valor : undefined}
          />
          <Checkbox label="Crear el proyecto en Arranque" checked={crearProyecto} onCheckedChange={setCrearProyecto} />
          {crearProyecto && (
            <Input
              label="Entrega estimada"
              type="date"
              min={HOY}
              value={entrega}
              onChange={(e) => setEntrega(e.target.value)}
              hint="El proyecto empieza hoy. Puedes ajustar las fechas en Proyectos."
              error={intentado && "entrega" in errores ? errores.entrega : undefined}
            />
          )}
          <p className="text-label text-text-muted">La empresa pasará a Cliente.</p>
        </>
      ) : (
        <>
          <Select
            label="Motivo"
            placeholder="Elige un motivo"
            options={opcionesMotivo}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            error={intentado && "motivo" in errores ? errores.motivo : undefined}
          />
          <p className="text-label text-text-muted">
            Saldrá del tablero. La consultas en Perdidas y puedes deshacerlo justo después.
          </p>
        </>
      )}
    </form>
  );
}
