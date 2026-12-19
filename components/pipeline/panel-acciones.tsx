"use client";

// Menú de una tarjeta del tablero: abrir, cambiar de etapa, agendar el próximo paso o cerrarla.
// El tablero del sistema no tiene menú por tarjeta: se abre con clic derecho o Mayús + F10.
import { useState } from "react";
import { Button, Drawer, Select, StageStepper } from "@dashces/ui";
import { ArrowUpRight, CalendarPlus, CircleX, Trophy } from "lucide-react";
import { config, HOY } from "@/lib/datos";
import { fechaRelativa } from "@/lib/fechas";
import { formatoMonto, plural } from "@/lib/formato";
import { diasEnEtapa, diasSinActividad, esEtapaAbierta, estaEstancada } from "@/lib/pipeline";
import { tituloTarea } from "@/lib/consultas";
import type { EtapaAbierta, Oportunidad, Tarea } from "@/lib/tipos";
import { opcionesEtapa } from "@/components/opciones";

interface Props {
  oportunidad: Oportunidad | null;
  empresa: string;
  proximoPaso: Tarea | undefined;
  alCerrar: () => void;
  alAbrir: (o: Oportunidad) => void;
  alMover: (o: Oportunidad, etapa: EtapaAbierta) => void;
  alAgendar: (o: Oportunidad) => void;
  alGanar: (o: Oportunidad) => void;
  alPerder: (o: Oportunidad) => void;
}

export function PanelAcciones(props: Props) {
  const { oportunidad, empresa, alCerrar } = props;
  return (
    <Drawer
      open={oportunidad !== null}
      onOpenChange={(a) => {
        if (!a) alCerrar();
      }}
      title={empresa || "Oportunidad"}
      description={oportunidad ? `${oportunidad.servicio} · ${formatoMonto(oportunidad.valor)}` : undefined}
    >
      {oportunidad && <Contenido key={oportunidad.id} {...props} oportunidad={oportunidad} />}
    </Drawer>
  );
}

function Contenido({
  oportunidad: o,
  proximoPaso,
  alAbrir,
  alMover,
  alAgendar,
  alGanar,
  alPerder,
}: Props & { oportunidad: Oportunidad }) {
  const etapaActual = esEtapaAbierta(o.etapa) ? o.etapa : config.etapas[0];
  const [etapa, setEtapa] = useState<EtapaAbierta>(etapaActual);
  const dias = diasEnEtapa(o, HOY);

  return (
    <div className="flex flex-col gap-6">
      <StageStepper
        stages={config.etapas.map((e) => ({ id: e, label: e }))}
        current={etapaActual}
        compact
      />

      <dl className="grid grid-cols-2 gap-4 text-label">
        <div>
          <dt className="text-text-muted">En la etapa</dt>
          <dd className="text-text">{dias === 0 ? "Desde hoy" : plural(dias, "día", "días")}</dd>
        </div>
        <div>
          <dt className="text-text-muted">Última actividad</dt>
          <dd className="text-text">
            {fechaRelativa(o.ultimaActividad, HOY)}
            {estaEstancada(o, HOY) && ` · Estancada (${diasSinActividad(o, HOY)} días)`}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-text-muted">Próximo paso</dt>
          <dd className="text-text">
            {proximoPaso ? (
              <>
                {tituloTarea(proximoPaso)} ·{" "}
                <span className={proximoPaso.vencimiento < HOY ? "text-danger" : undefined}>
                  {proximoPaso.vencimiento < HOY ? "Vencido: " : ""}
                  {fechaRelativa(proximoPaso.vencimiento, HOY)}
                </span>
              </>
            ) : (
              "Sin próximo paso"
            )}
          </dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2">
        <Button variant="secondary" icon={ArrowUpRight} onClick={() => alAbrir(o)}>
          Abrir detalle
        </Button>
        <Button variant="secondary" icon={CalendarPlus} onClick={() => alAgendar(o)}>
          {proximoPaso ? "Agendar otra tarea" : "Agendar próximo paso"}
        </Button>
      </div>

      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Select
            label="Mover a la etapa"
            options={opcionesEtapa}
            value={etapa}
            onChange={(e) => setEtapa(e.target.value as EtapaAbierta)}
          />
        </div>
        <Button variant="secondary" disabled={etapa === etapaActual} onClick={() => alMover(o, etapa)}>
          Mover
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-label text-text-muted">Cerrar la oportunidad</span>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" icon={Trophy} onClick={() => alGanar(o)}>
            Ganada
          </Button>
          <Button variant="secondary" icon={CircleX} onClick={() => alPerder(o)}>
            Perdida
          </Button>
        </div>
      </div>
    </div>
  );
}
