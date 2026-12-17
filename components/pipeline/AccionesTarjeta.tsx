"use client";

import { ArrowRight, CircleX, Trophy } from "lucide-react";
import { Button, Drawer, Select } from "@dashces/ui";
import { config } from "@/lib/datos";
import { diasEnEtapa } from "@/lib/crm";
import { moneda, plural } from "@/lib/formato";
import type { EtapaAbierta, Oportunidad } from "@/lib/tipos";
import type { Resultado } from "@/components/pipeline/CerrarOportunidad";

interface Props {
  /** Oportunidad cuyo menú está abierto; null lo cierra. */
  oportunidad: Oportunidad | null;
  empresa: string;
  sinActividad: number;
  onCerrar: () => void;
  onAbrir: (id: string) => void;
  onResultado: (id: string, resultado: Resultado) => void;
  onMover: (id: string, etapa: EtapaAbierta) => void;
}

/** Menú de una tarjeta del pipeline: abrir, mover de etapa o cerrar como Ganada o Perdida. */
export function AccionesTarjeta({ oportunidad: o, empresa, sinActividad, onCerrar, onAbrir, onResultado, onMover }: Props) {
  return (
    <Drawer
      open={o !== null}
      onOpenChange={(abierto) => !abierto && onCerrar()}
      title={o ? `${empresa} · ${o.servicio}` : "Oportunidad"}
      description={
        o
          ? `${o.etapa} · ${moneda(o.valor)} · ${plural(diasEnEtapa(o), "día")} en la etapa · ${sinActividad === 0 ? "actividad hoy" : `${plural(sinActividad, "día")} sin actividad`}`
          : undefined
      }
      footer={
        <Button variant="secondary" onClick={onCerrar}>
          Cancelar
        </Button>
      }
    >
      {o && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Button variant="secondary" fullWidth icon={Trophy} onClick={() => onResultado(o.id, "Ganada")}>
              Marcar como ganada
            </Button>
            <Button variant="secondary" fullWidth icon={CircleX} onClick={() => onResultado(o.id, "Perdida")}>
              Marcar como perdida
            </Button>
            <Button variant="ghost" fullWidth icon={ArrowRight} iconPosition="end" onClick={() => onAbrir(o.id)}>
              Abrir detalle
            </Button>
          </div>
          <Select
            label="Mover a la etapa"
            hint="Toma la probabilidad por defecto de la etapa"
            options={config.etapas.map((et) => ({ value: et, label: `${et} · ${config.probabilidadPorEtapa[et]}%` }))}
            value={o.etapa}
            onChange={(ev) => onMover(o.id, ev.target.value as EtapaAbierta)}
          />
        </div>
      )}
    </Drawer>
  );
}
