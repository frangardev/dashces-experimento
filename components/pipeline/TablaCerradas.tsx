"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card, CardFooter, RecordTable, type RecordTableColumn } from "@dashces/ui";
import { diasEntre, fechaCorta, monto, plural } from "@/lib/formato";
import { enlaceTexto } from "@/lib/estilos";
import type { FilaPipeline } from "@/lib/pipeline";

interface Props {
  vista: "Ganada" | "Perdida";
  filas: FilaPipeline[];
  /** Total sin filtros, para el pie. */
  total: number;
  /** Vacío cuando hay filtros aplicados. */
  vacio?: ReactNode;
  onAbrir: (id: string) => void;
}

/** Oportunidades ganadas o perdidas, de la más reciente a la más antigua. */
export function TablaCerradas({ vista, filas, total, vacio, onAbrir }: Props) {
  const ganadas = vista === "Ganada";
  const ordenadas = [...filas].sort((a, b) =>
    (b.oportunidad.fechaCierre ?? "").localeCompare(a.oportunidad.fechaCierre ?? ""),
  );
  const suma = ordenadas.reduce((s, f) => s + f.oportunidad.valor, 0);
  const etiqueta = ganadas ? ["oportunidad ganada", "oportunidades ganadas"] : ["oportunidad perdida", "oportunidades perdidas"];

  const columnas: RecordTableColumn<FilaPipeline>[] = [
    {
      id: "empresa",
      header: "Empresa",
      rowHeader: true,
      cell: (f) => (
        <span className="block">
          <Link href={`/oportunidades/${f.oportunidad.id}`} className={enlaceTexto}>
            {f.empresa?.nombre ?? f.oportunidad.nombre}
          </Link>
          <span className="block text-caption text-text-muted">{f.oportunidad.servicio}</span>
        </span>
      ),
    },
    { id: "valor", header: ganadas ? "Valor final" : "Valor", align: "end", cell: (f) => monto(f.oportunidad.valor) },
    {
      id: "cierre",
      header: "Cerrada",
      cell: (f) => (f.oportunidad.fechaCierre ? fechaCorta(f.oportunidad.fechaCierre) : "—"),
    },
    ganadas
      ? {
          id: "ciclo",
          header: "Ciclo de venta",
          cell: (f) =>
            f.oportunidad.fechaCierre ? (
              <span className="text-text-muted">
                {plural(Math.max(0, diasEntre(f.oportunidad.fechaCreacion, f.oportunidad.fechaCierre)), "día", "días")}
              </span>
            ) : (
              <span className="text-text-muted">—</span>
            ),
        }
      : {
          id: "motivo",
          header: "Motivo",
          cell: (f) => f.oportunidad.motivoPerdida ?? <span className="text-text-muted">—</span>,
        },
    { id: "fuente", header: "Fuente", cell: (f) => <span className="text-text-muted">{f.oportunidad.fuente}</span> },
  ];

  return (
    <Card aria-label={ganadas ? "Oportunidades ganadas" : "Oportunidades perdidas"}>
      <RecordTable
        caption={ganadas ? "Oportunidades ganadas" : "Oportunidades perdidas"}
        rows={ordenadas}
        getRowId={(f) => f.oportunidad.id}
        getRowLabel={(f) => f.empresa?.nombre ?? f.oportunidad.nombre}
        columns={columnas}
        rowAction={{
          icon: ArrowUpRight,
          label: (f) => `Abrir ${f.empresa?.nombre ?? f.oportunidad.nombre}`,
          onAction: (f) => onAbrir(f.oportunidad.id),
        }}
        empty={vacio ?? (ganadas ? "Todavía no has ganado oportunidades." : "No has perdido oportunidades.")}
      />
      <CardFooter>
        <span role="status">
          {ordenadas.length === total
            ? plural(total, etiqueta[0], etiqueta[1])
            : `Mostrando ${ordenadas.length.toLocaleString("es-MX")} de ${plural(total, etiqueta[0], etiqueta[1])}`}
          {ordenadas.length > 0 ? ` · ${monto(suma)}` : ""}
        </span>
      </CardFooter>
    </Card>
  );
}
