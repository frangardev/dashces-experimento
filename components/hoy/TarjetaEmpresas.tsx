"use client";

import Link from "next/link";
import { ArrowRight, Building2, ListPlus, UserPlus } from "lucide-react";
import { Avatar, Button, Card, CardFooter, CardHeader, EmptyState, RecordTable } from "@dashces/ui";
import { HOY } from "@/lib/crm";
import { haceCuanto, plural, vencimientoRelativo } from "@/lib/formato";
import { enlaceAccion } from "@/lib/estilos";
import type { Empresa, Tarea } from "@/lib/tipos";

interface Props {
  empresas: Empresa[];
  totalSinContacto: number;
  tareas: Tarea[];
  onAgregarContacto: (empresa: Empresa) => void;
  onCrearTarea: (empresa: Empresa) => void;
}

/** Las empresas identificadas más recientes: hay que encontrar a quién escribirle. */
export function TarjetaEmpresas({ empresas, totalSinContacto, tareas, onAgregarContacto, onCrearTarea }: Props) {
  const tareaBuscar = (empresa: Empresa) =>
    tareas.find((t) => t.empresaId === empresa.id && t.tipo === "buscar contacto" && t.estado === "Pendiente");

  return (
    <Card>
      <CardHeader
        variant="title"
        title="Empresas por investigar"
        meta={totalSinContacto ? plural(totalSinContacto, "sin contacto", "sin contacto") : undefined}
      />
      <RecordTable
        caption="Empresas por investigar"
        rows={empresas}
        getRowId={(e) => e.id}
        getRowLabel={(e) => e.nombre}
        columns={[
          {
            id: "empresa",
            header: "Empresa",
            rowHeader: true,
            cell: (e) => (
              <span className="flex items-center gap-3">
                <Avatar name={e.nombre} decorative />
                <span>
                  <span className="block">{e.nombre}</span>
                  <span className="block text-caption text-text-muted">{e.sitioWeb || "—"}</span>
                </span>
              </span>
            ),
          },
          {
            id: "industria",
            header: "Industria",
            cell: (e) => (
              <>
                {e.industria || "—"}
                <span className="block text-caption text-text-muted">{e.pais}</span>
              </>
            ),
          },
          {
            id: "alta",
            header: "Identificada",
            cell: (e) => <span className="text-text-muted">{haceCuanto(e.fechaAlta, HOY)}</span>,
          },
          {
            id: "acciones",
            header: "Acciones",
            hideHeader: true,
            align: "end",
            cell: (e) => {
              const tarea = tareaBuscar(e);
              return (
                <span className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={UserPlus}
                    aria-label={`Agregar contacto a ${e.nombre}`}
                    onClick={() => onAgregarContacto(e)}
                  >
                    Agregar contacto
                  </Button>
                  {tarea ? (
                    <span className="px-control-padding-x-sm text-caption text-text-muted">
                      {`Buscar contacto · ${vencimientoRelativo(tarea.vencimiento, HOY, tarea.hora)}`}
                    </span>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={ListPlus}
                      aria-label={`Crear tarea “Buscar contacto” para ${e.nombre}`}
                      onClick={() => onCrearTarea(e)}
                    >
                      Crear tarea “Buscar contacto”
                    </Button>
                  )}
                </span>
              );
            },
          },
        ]}
        empty={
          <EmptyState
            size="compact"
            icon={Building2}
            title="Sin empresas por investigar"
            description="Todas las empresas identificadas ya tienen un contacto."
          />
        }
      />
      <CardFooter>
        <span>
          {empresas.length
            ? `Las ${empresas.length === 1 ? "más reciente" : `${empresas.length} más recientes`} de ${totalSinContacto}`
            : "Agrega empresas desde Nuevo"}
        </span>
        <Link href="/empresas?estado=sin-contacto" className={enlaceAccion}>
          Ver empresas sin contacto
          <ArrowRight aria-hidden className="size-icon" strokeWidth={1.5} />
        </Link>
      </CardFooter>
    </Card>
  );
}
