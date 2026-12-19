"use client";

// Tabla de empresas: una fila por empresa, con acciones por fila y selección para acciones en lote.
import type { ReactNode } from "react";
import { IconButton, RecordTable, StatusLabel } from "@dashces/ui";
import { ArrowUpRight, Ban, BriefcaseBusiness, ListPlus, Undo2, UserPlus } from "lucide-react";
import { tituloTarea } from "@/lib/consultas";
import {
  ESTADO_ETIQUETA,
  haceCuanto,
  nombrePais,
  recortar,
  type Resumen,
} from "@/lib/empresas";
import type { Empresa } from "@/lib/tipos";
import type { AccionesEmpresa } from "@/components/empresas/panel-detalle";
import { FechaPaso } from "@/components/empresas/fecha-paso";

interface Props extends AccionesEmpresa {
  filas: Empresa[];
  resumen: Map<string, Resumen>;
  hoy: string;
  seleccion: string[];
  alSeleccionar: (ids: string[]) => void;
  alAbrir: (e: Empresa) => void;
  vacio: ReactNode;
}

const SIN_RESUMEN: Resumen = { contactos: 0, proximoPaso: undefined };

function Vacio({ children = "—" }: { children?: ReactNode }) {
  return <span className="text-text-muted">{children}</span>;
}

export function TablaEmpresas({
  filas,
  resumen,
  hoy,
  seleccion,
  alSeleccionar,
  alAbrir,
  vacio,
  alAgregarContacto,
  alCrearTareaBuscar,
  alCrearOportunidad,
  alDescartar,
  alRecuperar,
}: Props) {
  const de = (e: Empresa) => resumen.get(e.id) ?? SIN_RESUMEN;

  return (
    <RecordTable
      caption="Empresas"
      rows={filas}
      getRowId={(e) => e.id}
      getRowLabel={(e) => e.nombre}
      selectable
      selectedIds={seleccion}
      onSelectionChange={alSeleccionar}
      rowAction={{ icon: ArrowUpRight, label: (e) => `Abrir ${e.nombre}`, onAction: alAbrir }}
      empty={vacio}
      columns={[
        {
          id: "empresa",
          header: "Empresa",
          rowHeader: true,
          cell: (e) => (
            <span className="flex flex-col">
              <span>{e.nombre}</span>
              <span className="text-caption text-text-muted">{e.sitioWeb || "Sin sitio web"}</span>
            </span>
          ),
        },
        { id: "industria", header: "Industria", cell: (e) => e.industria || <Vacio /> },
        { id: "tamano", header: "Tamaño", cell: (e) => e.tamano || <Vacio /> },
        { id: "pais", header: "País", cell: (e) => nombrePais(e.pais) || <Vacio /> },
        { id: "fuente", header: "Fuente", cell: (e) => e.fuente || <Vacio /> },
        {
          id: "estado",
          header: "Estado",
          cell: (e) => <StatusLabel status={ESTADO_ETIQUETA[e.estado]} />,
        },
        {
          id: "contactos",
          header: "Contactos",
          align: "end",
          cell: (e) => {
            const n = de(e).contactos;
            return <span className={n === 0 ? "tabular-nums text-text-muted" : "tabular-nums"}>{n}</span>;
          },
        },
        {
          id: "encaja",
          header: "Por qué encaja",
          cell: (e) =>
            e.porQueEncaja || e.senalDeCompra ? (
              <span className="flex flex-col" title={e.porQueEncaja || undefined}>
                <span>{e.porQueEncaja ? recortar(e.porQueEncaja) : <Vacio />}</span>
                {e.senalDeCompra && (
                  <span className="text-caption text-text-muted">Señal: {e.senalDeCompra}</span>
                )}
              </span>
            ) : (
              <Vacio />
            ),
        },
        {
          id: "actividad",
          header: "Última actividad",
          cell: (e) => <Vacio>{haceCuanto(e.ultimaActividad, hoy)}</Vacio>,
        },
        {
          id: "paso",
          header: "Próximo paso",
          cell: (e) => {
            const tarea = de(e).proximoPaso;
            if (!tarea) return <Vacio>Sin próximo paso</Vacio>;
            return (
              <>
                {tituloTarea(tarea)}
                <FechaPaso tarea={tarea} hoy={hoy} />
              </>
            );
          },
        },
        {
          id: "acciones-fila",
          header: "Acciones rápidas",
          hideHeader: true,
          align: "end",
          cell: (e) => {
            if (e.estado === "Descartada") {
              return (
                <span className="flex items-center justify-end gap-2">
                  <IconButton
                    size="sm"
                    icon={Undo2}
                    label={`Recuperar ${e.nombre}`}
                    onClick={() => alRecuperar(e)}
                  />
                </span>
              );
            }
            const sinContactos = de(e).contactos === 0;
            return (
              <span className="flex items-center justify-end gap-2">
                <IconButton
                  size="sm"
                  icon={UserPlus}
                  label={`Agregar contacto a ${e.nombre}`}
                  onClick={() => alAgregarContacto(e)}
                />
                <IconButton
                  size="sm"
                  icon={ListPlus}
                  label={`Crear tarea “Buscar contacto” para ${e.nombre}`}
                  onClick={() => alCrearTareaBuscar(e)}
                />
                <IconButton
                  size="sm"
                  icon={BriefcaseBusiness}
                  label={
                    sinContactos
                      ? `Crear oportunidad para ${e.nombre} (primero agrega un contacto)`
                      : `Crear oportunidad para ${e.nombre}`
                  }
                  onClick={() => alCrearOportunidad(e)}
                />
                <IconButton
                  size="sm"
                  variant="ghost"
                  icon={Ban}
                  label={`Descartar ${e.nombre}`}
                  onClick={() => alDescartar(e)}
                />
              </span>
            );
          },
        },
      ]}
    />
  );
}
