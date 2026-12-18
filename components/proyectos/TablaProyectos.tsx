"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ProgressBar, RecordTable, Select, formatAmount } from "@dashces/ui";
import { ArrowUpRight } from "lucide-react";
import { AlertaEntrega } from "@/components/proyectos/AlertaEntrega";
import { config } from "@/lib/datos";
import { diaMes } from "@/lib/fechas";
import { esEtapaProyecto, ordenProyectos, type FilaProyecto } from "@/lib/proyectos";
import { hrefOportunidad } from "@/lib/rutas";
import type { EtapaProyecto } from "@/lib/tipos";

interface Props {
  filas: FilaProyecto[];
  vacio: ReactNode;
  onMover: (f: FilaProyecto, etapa: EtapaProyecto) => void;
}

const OPCIONES_ETAPA = config.etapasProyecto.map((e) => ({ value: e, label: e }));

export function TablaProyectos({ filas, vacio, onMover }: Props) {
  const ordenadas = [...filas].sort(ordenProyectos);

  return (
    <RecordTable
      caption="Proyectos"
      rows={ordenadas}
      getRowId={(f) => f.proyecto.id}
      getRowLabel={(f) => f.proyecto.nombre}
      empty={vacio}
      columns={[
        {
          id: "proyecto",
          header: "Proyecto",
          rowHeader: true,
          cell: (f) => <span className="font-semibold text-text">{f.proyecto.nombre}</span>,
        },
        { id: "cliente", header: "Cliente", cell: (f) => f.nombreCliente },
        {
          id: "etapa",
          header: "Etapa",
          cell: (f) => (
            <Select
              label={`Etapa de ${f.proyecto.nombre}`}
              hideLabel
              options={OPCIONES_ETAPA}
              value={f.proyecto.etapa}
              onChange={(e) => {
                if (esEtapaProyecto(e.target.value)) onMover(f, e.target.value);
              }}
              className="min-w-36"
            />
          ),
        },
        {
          id: "entrega",
          header: "Entrega",
          cell: (f) => (
            <span className="flex flex-col gap-1">
              <span className="whitespace-nowrap tabular-nums">{diaMes(f.proyecto.fechaEntrega)}</span>
              <AlertaEntrega fila={f} />
            </span>
          ),
        },
        {
          id: "avance",
          header: "Avance",
          cell: (f) => (
            <ProgressBar
              label={`Avance de ${f.proyecto.nombre}`}
              value={f.proyecto.avance}
              valueText={`${f.proyecto.avance}%`}
              className="min-w-32"
            />
          ),
        },
        { id: "responsable", header: "Responsable", cell: (f) => f.proyecto.responsable },
        {
          id: "valor",
          header: "Valor",
          align: "end",
          cell: (f) => <span className="tabular-nums">{formatAmount(f.proyecto.valor)}</span>,
        },
        {
          id: "origen",
          header: "Oportunidad de origen",
          hideHeader: true,
          cell: (f) =>
            f.proyecto.oportunidadId ? (
              <Link
                href={hrefOportunidad(f.proyecto.oportunidadId)}
                aria-label={`Abrir la oportunidad de origen de ${f.proyecto.nombre}`}
                title="Abrir oportunidad de origen"
                className="inline-flex size-8 items-center justify-center rounded-pill text-text-muted hover:bg-surface-hover hover:text-text focus-visible:outline-2 focus-visible:outline-focus-ring"
              >
                <ArrowUpRight aria-hidden className="size-4" />
              </Link>
            ) : (
              <span className="text-label-sm text-text-faint" title="Proyecto creado sin oportunidad">
                Sin oportunidad
              </span>
            ),
        },
      ]}
    />
  );
}
