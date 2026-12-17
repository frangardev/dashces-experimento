"use client";

import { CalendarPlus, Handshake } from "lucide-react";
import { Button, Card, CardFooter, CardHeader, EmptyState, RecordTable, type RecordTableColumn } from "@dashces/ui";
import { HOY, config } from "@/lib/datos";
import type { DatosCrm } from "@/lib/estado";
import { pasoSugerido } from "@/lib/crm";
import { diasEntre } from "@/lib/fechas";
import { moneda, plural } from "@/lib/formato";
import type { EtapaAbierta, Oportunidad } from "@/lib/tipos";
import { Enlace, EnlaceAccion } from "@/components/Enlace";
import { usePanelNuevo } from "@/components/PanelNuevo";

interface Props {
  datos: DatosCrm;
  oportunidades: Oportunidad[];
}

export function OportunidadesSinPaso({ datos, oportunidades }: Props) {
  const { abrir } = usePanelNuevo();
  const nombreEmpresa = new Map(datos.empresas.map((e) => [e.id, e.nombre]));
  const total = oportunidades.reduce((suma, o) => suma + o.valor, 0);

  const agendar = (o: Oportunidad) => {
    const empresa = nombreEmpresa.get(o.empresaId) ?? "la empresa";
    const paso = pasoSugerido(o.etapa as EtapaAbierta, empresa);
    abrir("tarea", { empresaId: o.empresaId, oportunidadId: o.id, titulo: paso.titulo, tipoTarea: paso.tipo });
  };

  const columnas: RecordTableColumn<Oportunidad>[] = [
    {
      id: "oportunidad",
      header: "Oportunidad",
      rowHeader: true,
      cell: (o) => (
        <span className="flex flex-col">
          <Enlace href={`/oportunidades/${o.id}`} className="text-body-strong">
            {o.nombre}
          </Enlace>
          <span className="text-caption text-text-muted">{nombreEmpresa.get(o.empresaId)}</span>
        </span>
      ),
    },
    {
      id: "etapa",
      header: "Etapa",
      cell: (o) => (
        <span className="flex flex-col">
          {o.etapa}
          <span className="text-caption text-text-muted">{o.probabilidad}% de probabilidad</span>
        </span>
      ),
    },
    { id: "valor", header: "Valor", align: "end", cell: (o) => <span className="tabular-nums">{moneda(o.valor)}</span> },
    {
      id: "inactividad",
      header: "Sin actividad",
      align: "end",
      cell: (o) => {
        const dias = diasEntre(o.ultimaActividad, HOY);
        const estancada = dias >= config.diasParaEstancada;
        return (
          <span className="flex flex-col items-end">
            <span className={`tabular-nums ${estancada ? "text-text" : "text-text-muted"}`}>
              {dias <= 0 ? "Hoy" : plural(dias, "día")}
            </span>
            {estancada && <span className="text-caption text-text-muted">Estancada</span>}
          </span>
        );
      },
    },
    {
      id: "accion",
      header: "Acción",
      hideHeader: true,
      align: "end",
      cell: (o) => (
        <Button
          variant="secondary"
          size="sm"
          icon={CalendarPlus}
          onClick={() => agendar(o)}
          aria-label={`Agendar próximo paso para ${o.nombre}`}
        >
          Agendar próximo paso
        </Button>
      ),
    },
  ];

  return (
    <Card id="sin-proximo-paso" className="scroll-mt-6">
      <CardHeader
        variant="title"
        title="Oportunidades sin próximo paso"
        meta={oportunidades.length > 0 ? plural(oportunidades.length, "abierta") : undefined}
      />
      <RecordTable
        caption="Oportunidades abiertas sin tarea pendiente"
        columns={columnas}
        rows={oportunidades}
        getRowId={(o) => o.id}
        getRowLabel={(o) => o.nombre}
        empty={
          <EmptyState
            size="compact"
            icon={Handshake}
            title="Todas tus oportunidades tienen próximo paso"
            description="Cada oportunidad abierta tiene al menos una tarea pendiente."
          />
        }
      />
      {oportunidades.length > 0 && (
        <CardFooter>
          <p>
            <strong className="text-text">{moneda(total)}</strong> en oportunidades que nadie está moviendo.
          </p>
          <EnlaceAccion href="/pipeline">Ver pipeline</EnlaceAccion>
        </CardFooter>
      )}
    </Card>
  );
}
