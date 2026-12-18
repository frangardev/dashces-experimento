"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { RecordTable, formatAmount } from "@dashces/ui";
import { diaMes } from "@/lib/fechas";
import type { TarjetaPipeline } from "@/lib/pipeline";
import { hrefOportunidad } from "@/lib/rutas";

interface Props {
  estado: "Ganada" | "Perdida";
  filas: TarjetaPipeline[];
  vacio: ReactNode;
}

export function TablaCerradas({ estado, filas, vacio }: Props) {
  const ordenadas = [...filas].sort(
    (a, b) => (b.oportunidad.fechaCierre ?? "").localeCompare(a.oportunidad.fechaCierre ?? "") || b.oportunidad.valor - a.oportunidad.valor,
  );

  return (
    <RecordTable
      caption={estado === "Ganada" ? "Oportunidades ganadas" : "Oportunidades perdidas"}
      rows={ordenadas}
      getRowId={(t) => t.oportunidad.id}
      getRowLabel={(t) => t.oportunidad.nombre}
      empty={vacio}
      columns={[
        {
          id: "empresa",
          header: "Empresa",
          rowHeader: true,
          cell: (t) => (
            <Link
              href={hrefOportunidad(t.oportunidad.id)}
              className="font-semibold text-text hover:underline focus-visible:outline-2 focus-visible:outline-focus-ring"
            >
              {t.nombreEmpresa}
            </Link>
          ),
        },
        { id: "servicio", header: "Servicio", cell: (t) => t.oportunidad.servicio },
        estado === "Perdida"
          ? { id: "motivo", header: "Motivo", cell: (t) => t.oportunidad.motivoPerdida ?? "Sin motivo" }
          : { id: "fuente", header: "Fuente", cell: (t) => t.oportunidad.fuente },
        {
          id: "cierre",
          header: "Cierre",
          cell: (t) => (
            <span className="whitespace-nowrap tabular-nums">
              {t.oportunidad.fechaCierre ? diaMes(t.oportunidad.fechaCierre) : "—"}
            </span>
          ),
        },
        {
          id: "valor",
          header: "Valor",
          align: "end",
          cell: (t) => <span className="tabular-nums">{formatAmount(t.oportunidad.valor)}</span>,
        },
      ]}
    />
  );
}
