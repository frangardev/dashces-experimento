"use client";

import { ArrowRight } from "lucide-react";
import { Button, Drawer, Select } from "@dashces/ui";
import { config } from "@/lib/datos";
import { fechaCorta } from "@/lib/fechas";
import { moneda } from "@/lib/formato";
import type { EtapaProyecto, Proyecto } from "@/lib/tipos";

interface Props {
  /** Proyecto cuyo menú está abierto; null lo cierra. */
  proyecto: Proyecto | null;
  cliente: string;
  onCerrar: () => void;
  onMover: (id: string, etapa: EtapaProyecto) => void;
  onAbrirOportunidad: (oportunidadId: string) => void;
}

/** Acciones de un proyecto: mover de etapa o abrir la oportunidad de origen. */
export function AccionesProyecto({ proyecto: p, cliente, onCerrar, onMover, onAbrirOportunidad }: Props) {
  return (
    <Drawer
      open={p !== null}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title={p ? p.nombre : "Proyecto"}
      description={
        p ? `${cliente} · ${p.etapa} · ${moneda(p.valor)} · entrega ${fechaCorta(p.fechaEntrega)} · ${p.avance}% de avance` : undefined
      }
      footer={
        <Button variant="secondary" onClick={onCerrar}>
          Cerrar
        </Button>
      }
    >
      {p && (
        <div className="flex flex-col gap-6">
          <Select
            label="Mover a la etapa"
            hint="Al pasar a Entregado, el avance queda en 100%"
            options={config.etapasProyecto.map((et) => ({ value: et, label: et }))}
            value={p.etapa}
            onChange={(ev) => onMover(p.id, ev.target.value as EtapaProyecto)}
          />
          {p.oportunidadId ? (
            <Button
              variant="secondary"
              fullWidth
              icon={ArrowRight}
              iconPosition="end"
              onClick={() => onAbrirOportunidad(p.oportunidadId!)}
            >
              Abrir la oportunidad de origen
            </Button>
          ) : (
            <p className="text-caption text-text-muted">Este proyecto no tiene una oportunidad de origen registrada.</p>
          )}
        </div>
      )}
    </Drawer>
  );
}
