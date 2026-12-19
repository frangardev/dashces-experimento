"use client";

// Oportunidades cerradas (Ganadas o Perdidas): no son columnas del tablero, se consultan aquí.
import type { ReactNode } from "react";
import { RecordTable } from "@dashces/ui";
import { ArrowUpRight } from "lucide-react";
import { fechaRelativa } from "@/lib/fechas";
import { formatoMonto } from "@/lib/formato";
import type { Empresa, Oportunidad, Proyecto } from "@/lib/tipos";

interface Props {
  tipo: "ganadas" | "perdidas";
  filas: Oportunidad[];
  empresas: Map<string, Empresa>;
  proyectos: Proyecto[];
  hoy: string;
  vacio: ReactNode;
  alAbrir: (o: Oportunidad) => void;
}

export function TablaCerradas({ tipo, filas, empresas, proyectos, hoy, vacio, alAbrir }: Props) {
  const proyectoDe = new Map(
    proyectos.filter((p) => p.oportunidadId).map((p) => [p.oportunidadId as string, p]),
  );
  const nombre = (o: Oportunidad) => empresas.get(o.empresaId)?.nombre ?? "Empresa sin nombre";

  return (
    <RecordTable<Oportunidad>
      caption={tipo === "ganadas" ? "Oportunidades ganadas" : "Oportunidades perdidas"}
      rows={filas}
      getRowId={(o) => o.id}
      getRowLabel={nombre}
      empty={vacio}
      rowAction={{ icon: ArrowUpRight, label: (o) => `Abrir ${nombre(o)} · ${o.servicio}`, onAction: alAbrir }}
      columns={[
        {
          id: "empresa",
          header: "Empresa",
          rowHeader: true,
          cell: (o) => (
            <span>
              <span className="block">{nombre(o)}</span>
              <span className="block text-caption text-text-muted">{o.servicio}</span>
            </span>
          ),
        },
        { id: "fuente", header: "Fuente", cell: (o) => <span className="text-text-muted">{o.fuente}</span> },
        {
          id: "cierre",
          header: "Cierre",
          cell: (o) =>
            o.fechaCierre ? (
              <span className="text-text-muted">{fechaRelativa(o.fechaCierre, hoy)}</span>
            ) : (
              <span className="text-text-muted">—</span>
            ),
        },
        tipo === "ganadas"
          ? {
              id: "proyecto",
              header: "Proyecto",
              cell: (o) => {
                const p = proyectoDe.get(o.id);
                return p ? p.etapa : <span className="text-text-muted">Sin proyecto</span>;
              },
            }
          : {
              id: "motivo",
              header: "Motivo",
              cell: (o) => o.motivoPerdida ?? <span className="text-text-muted">—</span>,
            },
        {
          id: "valor",
          header: tipo === "ganadas" ? "Valor final" : "Valor",
          align: "end",
          cell: (o) => <span className="tabular-nums">{formatoMonto(o.valor)}</span>,
        },
      ]}
    />
  );
}
