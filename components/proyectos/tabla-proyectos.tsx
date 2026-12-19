"use client";

// Vista de tabla de los proyectos: se comparan por columnas y se cambian de etapa desde la fila.
import type { ReactNode } from "react";
import { RecordTable, Select } from "@dashces/ui";
import { config } from "@/lib/datos";
import { rutaOportunidad } from "@/lib/consultas";
import { formatoMonto } from "@/lib/formato";
import { alertaDe, esEtapaProyecto, fechaEntrega, textoAlerta } from "@/lib/proyectos";
import type { EtapaProyecto, Proyecto } from "@/lib/tipos";
import { EnlaceAccion } from "@/components/enlace";

const OPCIONES_ETAPA = config.etapasProyecto.map((e) => ({ value: e, label: e }));

interface Props {
  filas: Proyecto[];
  cliente: (p: Proyecto) => string;
  hoy: string;
  vacio: ReactNode;
  alMover: (id: string, etapa: EtapaProyecto) => void;
}

export function TablaProyectos({ filas, cliente, hoy, vacio, alMover }: Props) {
  return (
    <RecordTable<Proyecto>
      caption="Proyectos"
      rows={filas}
      getRowId={(p) => p.id}
      getRowLabel={(p) => p.nombre}
      empty={vacio}
      columns={[
        {
          id: "proyecto",
          header: "Proyecto",
          rowHeader: true,
          cell: (p) => (
            <span>
              <span className="block">{p.nombre}</span>
              <span className="block text-caption text-text-muted">{cliente(p)}</span>
            </span>
          ),
        },
        {
          id: "etapa",
          header: "Etapa",
          cell: (p) => (
            <Select
              label={`Etapa de ${p.nombre}`}
              hideLabel
              value={p.etapa}
              options={OPCIONES_ETAPA}
              onChange={(e) => {
                if (esEtapaProyecto(e.target.value)) alMover(p.id, e.target.value);
              }}
            />
          ),
        },
        {
          id: "entrega",
          header: "Entrega",
          cell: (p) => {
            const alerta = alertaDe(p, hoy);
            return (
              <>
                {fechaEntrega(p.fechaEntrega, hoy)}
                {alerta && (
                  <span
                    className={`block text-caption ${
                      alerta.tipo === "vencida" ? "text-danger" : "text-text"
                    }`}
                  >
                    {textoAlerta(alerta)}
                  </span>
                )}
              </>
            );
          },
        },
        {
          id: "avance",
          header: "Avance",
          align: "end",
          cell: (p) => <span className="tabular-nums">{p.avance}%</span>,
        },
        {
          id: "responsable",
          header: "Responsable",
          cell: (p) => p.responsable || <span className="text-text-muted">Sin asignar</span>,
        },
        {
          id: "valor",
          header: "Valor",
          align: "end",
          cell: (p) => <span className="tabular-nums">{formatoMonto(p.valor)}</span>,
        },
        {
          id: "origen",
          header: "Oportunidad de origen",
          hideHeader: true,
          cell: (p) =>
            p.oportunidadId ? (
              <EnlaceAccion
                href={rutaOportunidad(p.oportunidadId)}
                aria-label={`Abrir la oportunidad de ${p.nombre}`}
              >
                Oportunidad
              </EnlaceAccion>
            ) : (
              <span className="text-caption text-text-muted">Sin oportunidad</span>
            ),
        },
      ]}
    />
  );
}
